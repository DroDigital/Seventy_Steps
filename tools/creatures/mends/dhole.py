"""
The bhole's picture (tools/creatures/wear_retouch.py): the ring it lies in on the ground, as the generator made it, and the column that stands up out of it.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

HIGH = 3.9375  # dhole_body.py, `SOURCE`: the measures of the ring are of a body so high
RING, THICK = (1.94, 0.5), 0.62  # its middle line's radius and height, and no farther from that line is any of it
ROUND = np.arange(-165.0, 166.0, 30.0)  # degrees about its middle line: 0 its outer side, 90 its back, -90 what lies on the ground
LIES = np.array([0.56, 0.37, 0.27, 0.25, 0.33, 0.53, 0.75, 0.85, 0.86, 0.84, 0.81, 0.69])  # how light the generator painted it there, about its end
STANDS = np.array([0.46, 0.42, 0.44, 0.58, 0.70, 0.78, 0.76, 0.75, 0.76, 0.72, 0.65, 0.57])  # and how light the column is that goes on from it


def _dhole(p):
    """“a bleached, viscous end” (Through the Gates of the Silver Key). The end of the ring, which rises here off the ground and goes over into the column,
    came with the shadow and the blue of what lies on the ground: it is as light round about as the column is, and as cream. The rest lies, and keeps its
    shade."""
    x, y, z = np.moveaxis(p.at[0] * HIGH, -1, 0)
    out, up = np.hypot(x, z) - RING[0], y - RING[1]
    degrees = np.degrees(np.arctan2(x, z)) % 360.0
    rises = ramp(THICK + 0.06, THICK, np.hypot(out, up)) * ramp(62.0, 122.0, degrees) * ramp(205.0, 185.0, degrees)
    about = np.degrees(np.arctan2(up, out))
    wrapped = np.concatenate([[ROUND[-1] - 360.0], ROUND, [ROUND[0] + 360.0]])
    lies, stands = (np.interp(about, wrapped, np.concatenate([v[-1:], v, v[:1]])) for v in (LIES, STANDS))
    p.light(stands / lies, rises)
    p.dye((214, 203, 184), 0.8, rises)


MENDED = {'dhole': _dhole}
