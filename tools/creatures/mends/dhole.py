"""
The bhole's picture (tools/creatures/wear_retouch.py): the ring it lies in on the ground, as the generator made it, and the column that stands up out of it.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

from wear_retouch import ramp

HIGH = 3.9375  # dhole_body.py, `SOURCE`: the measures of the ring are of a body so high
RING, THICK = (1.94, 0.5), 0.62  # its middle line's radius and height, and no farther from that line is any of it
ROUND = np.arange(-165.0, 166.0, 30.0)  # degrees about its middle line: 0 its outer side, 90 its back, -90 what lies on the ground
LIES = np.array([0.56, 0.37, 0.27, 0.25, 0.33, 0.53, 0.75, 0.85, 0.86, 0.84, 0.81, 0.69])  # how light the generator painted it there, about its end
STANDS = np.array([0.46, 0.42, 0.44, 0.58, 0.70, 0.78, 0.76, 0.75, 0.76, 0.72, 0.65, 0.57])  # and how light the column is that goes on from it
LINE = np.array([(0.218, 0.053), (0.311, 0.079), (0.406, 0.092), (0.502, 0.099), (0.596, 0.122), (0.681, 0.167), (0.755, 0.230), (0.807, 0.310), (0.845, 0.399),
                 (0.888, 0.486), (0.937, 0.577)])  # the middle of the column from its foot to its mouth: up and ahead, the body one high
HEM = (0.283, 0.022)  # the height of the torn edge about the column's foot, where it came out of the ring, and how far from it there is any of it
STREAKS = (-37.0, 34.0)  # where the wet lies on it: degrees round from the middle of its back
GLEAM = 0.965


def _dhole(p):
    """“a bleached, viscous end” (Through the Gates of the Silver Key). The end of the ring, which rises here off the ground and goes over into the column,
    came with the shadow and the blue of what lies on the ground: it is as light round about as the column is, and as cream. The rest lies, and keeps its
    shade. Where the column came up out of the ring its skin ended in a torn hem: it is grown smooth, and the two are of one light and one cream where they meet."""
    x, y, z = np.moveaxis(p.at[0] * HIGH, -1, 0)
    out, up = np.hypot(x, z) - RING[0], y - RING[1]
    degrees = np.degrees(np.arctan2(x, z)) % 360.0
    rises = ramp(THICK + 0.06, THICK, np.hypot(out, up)) * ramp(62.0, 122.0, degrees) * ramp(205.0, 185.0, degrees)
    about = np.degrees(np.arctan2(up, out))
    wrapped = np.concatenate([[ROUND[-1] - 360.0], ROUND, [ROUND[0] + 360.0]])
    lies, stands = (np.interp(about, wrapped, np.concatenate([v[-1:], v, v[:1]])) for v in (LIES, STANDS))
    p.light(stands / lies, rises)
    p.dye((214, 203, 184), 0.8, rises)
    column = np.hypot(out, up) > THICK + 0.06
    _mended_foot(p, column)
    _joined(p, column, rises * ramp(108.0, 146.0, degrees))
    _wet(p, column, degrees)


def _mended_foot(p, column):
    q = p.at[0]
    back = column * ramp(0.060, -0.020, q[..., 2])
    hem = back * ramp(HEM[1], HEM[1] * 0.55, np.abs(q[..., 1] - HEM[0]))
    p.healed(hem, lambda at, way: (at + np.array([0.0, 0.085, 0.0], np.float32), way), fine=0.010, broad=0.008)


def _joined(p, column, ring):
    """Where the ring is cut and the column set on it both are of one light and one cream, all round: 160 degrees about the ring, and a quarter of its height up the column."""
    there = np.maximum(ring, column * ramp(0.40, 0.25, p.at[0][..., 1]))
    p.evened(0.70, 0.85, there, wide=0.05, most=1.8)
    p.dye((214, 203, 184), 0.8, there)


def _wet(p, column, degrees):
    """“a great slippery length”, “the slimy touch they have when they wriggle past” (The Dream-Quest of Unknown Kadath), “bleached, viscous”: the generator gave
    the front of the ring the gleam of a wet thing and left the back of all of it as dry as plaster. Along the back lie two long wet lights, and one along the
    coil's; they are what a smooth skin would throw back of two pale strips of sky, and each fold breaks them as it turns away."""
    q, n = p.at
    fine = np.linspace(0.0, len(LINE) - 1.0, 400)
    line = np.stack([np.interp(fine, np.arange(len(LINE)), LINE[:, k]) for k in (0, 1)], -1)
    along = np.gradient(line, axis=0)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    k = cKDTree(line).query(q[..., 1:], workers=-1)[1]
    ty, tz = along[k, 0], along[k, 1]
    lean = n[..., 1] * ty + n[..., 2] * tz  # how far a place looks along the length: the folds
    round_ = np.degrees(np.arctan2(n[..., 0], n[..., 1] * tz - n[..., 2] * ty))
    wind = 8.0 * np.sin(fine[k] * 1.9) + 5.0 * np.sin(fine[k] * 4.3 + 1.0)
    broken = np.exp(-((lean - 0.06) / 0.30) ** 2)
    wet = np.zeros(p.L.shape, np.float32)
    for at, breathes in zip(STREAKS, (1.0, -0.8)):
        wet = np.maximum(wet, np.exp(-((round_ - at - breathes * wind) / 8.5) ** 2) * broken * column)
    far = np.maximum(np.hypot(q[..., 0], q[..., 2]), 1e-6)
    lies = np.degrees(np.arctan2(n[..., 1], (n[..., 0] * q[..., 0] + n[..., 2] * q[..., 2]) / far))
    folds = np.exp(-(np.abs(n[..., 0] * q[..., 2] - n[..., 2] * q[..., 0]) / far / 0.30) ** 2) * ~column
    dry = 1.0 - ramp(80.0, 55.0, np.minimum(degrees, 360.0 - degrees))  # (all round but before it, where the generator's own gleams are)
    wet = np.maximum(wet, np.exp(-((lies - 58.0 - 7.0 * np.sin(np.radians(degrees) * 5.0)) / 9.0) ** 2) * folds * dry)
    back = np.maximum(ramp(100.0, 60.0, np.abs(round_)) * column, ramp(10.0, 35.0, lies) * dry * ~column)
    joined = np.where(column, ramp(0.27, 0.42, q[..., 1]), 1.0 - ramp(108.0, 140.0, degrees) * ramp(205.0, 185.0, degrees))  # (to nothing where one goes over into the other)
    wet, back = wet * joined, back * joined
    p.light(0.88, back)
    p.over(GLEAM, np.array([0.0, 0.004], np.float32), 0.88 * wet)


MENDED = {'dhole': _dhole}
