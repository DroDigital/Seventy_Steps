"""
The forelimbs of the High Priest's second body (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): a bull seal's, thick at the
root and one mass with the flank there, with no shoulder and no corner at the elbow, tapering to a paw that is broader than it. "The
greyish-white paws"; "the stealthy padding of shapeless paws": the paw is Tripo's own (its left one), broad and lumpen, the gaps between
its swollen lobes filled till none of them is a finger. The limb before it is drawn round Tripo's line of it, carried onto a longer one
(MADE -> LINE) so that the thing can stand on it, with Tripo's own wrinkles in its hide. As fields (high_priest_eldritch_tripo.py); the
left is made, the right is its mirror.

A paw lies flat at rest, its lobes ahead: across it (outward), up its back and out toward its lobes are the model's own axes there. Tripo
held its paw up, half closed; TURNED lays it down.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from high_priest_eldritch_tripo import cut, sample, union  # noqa: E402
from region_skin import smooth  # noqa: E402
from rig import euler, qmat  # noqa: E402

# the limb's middle line, shoulder, elbow, wrist and the middle of the palm: as Tripo made it, and as it is built
MADE = np.array([(0.50, 1.22, -0.06), (0.61, 1.08, 0.17), (0.61, 0.96, 0.35), (0.58, 0.83, 0.55)])
LINE = np.array([(0.44, 1.23, -0.05), (0.69, 1.00, 0.17), (0.72, 0.80, 0.45), (0.71, 0.67, 0.61)])
PAW_SIZE = 1.0  # the paw's size to Tripo's
GIRTH = ((-0.8, 0.235), (0.0, 0.212), (0.6, 0.182), (1.0, 0.165), (1.5, 0.150), (1.95, 0.142), (2.3, 0.125), (2.8, 0.05))  # half as thick as the limb is, at each place down it
OVAL = 0.10  # how much deeper than wide it is
WRINKLES = 1.5  # how much deeper than Tripo's are the folds of its hide
BEHIND = 0.135  # how far from its middle toward the limb the paw is Tripo's: past that it is the limb as it is drawn
SOLE = -0.098  # the height its sole is pressed flat at, from its middle
PAD = -0.080  # and where the paw's underside bears, as it lies on the floor: the pads give a little
MIDDLE = (-0.115, 0.0, 0.0)  # what of Tripo's paw, laid down, comes to lie at the end of the limb's line
ROUND = (0.200, 0.255)  # and how far out to its sides, and ahead, it is let stand: no lobe is a thumb
FILL, SOFT = 0.022, 0.011  # metres: the gaps between the lobes filled up to twice the first, all of it softened over the second
INNER = (  # two planes at the paw's inner side, where Tripo's flank lies against it: a point, the way out, how far
    ((0.58, 0.94, 0.425), (0.99, -0.09, 0.05), -0.200), ((0.58, 0.94, 0.425), (0.881, 0.155, 0.440), -0.150),
)
JOINED = 0.20  # over this much the root runs into the flank
_PAW = {}


def _curve(joints, n=60):
    """A smooth line through the joints: its points, its ways, its speed, and how far along it each lies (0 at the shoulder, 3 in the palm)."""
    j = np.vstack([2 * joints[0] - joints[1], joints, 2 * joints[-1] - joints[-2]])
    out = []
    for i in range(1, len(j) - 2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        a, b, c, d = j[i - 1], j[i], j[i + 1], j[i + 2]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    p = np.vstack(out + [joints[-1][None]])
    way = np.gradient(p, axis=0)
    speed = np.linalg.norm(way, axis=1, keepdims=True)
    return p, way / speed, speed[:, 0], np.linspace(0.0, 3.0, len(p))


def _across(way):
    """Two directions across a limb's line at each of its points: outward to its left, and up its back."""
    x = np.array([1.0, 0.0, 0.0])
    side = x - (way @ x)[:, None] * way
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    return side, np.cross(way, side)


_FROM, _TO = _curve(MADE), _curve(LINE)
_FROM_AXES, _TO_AXES = _across(_FROM[1]), _across(_TO[1])
_HELD = np.stack([np.array([1.0, 0.0, 0.0]), np.array([0.0, 0.638, -0.77]), np.array([0.0, 0.77, 0.638])], 1)  # Tripo's palm: across, up its back, out
TURNED = (-32.0, 43.0, -8.0)  # how that is turned to lie flat: tipped back, rolled, swung
TO_MADE = _HELD @ (qmat(euler(0.0, TURNED[2], 0.0)) @ qmat(euler(TURNED[0], 0.0, TURNED[1]))).T  # the built paw's axes, as they lie on Tripo's body


def shape():
    """What the field below is made from, for the name of the file it is kept in."""
    return repr((MADE.tolist(), LINE.tolist(), PAW_SIZE, GIRTH, OVAL, WRINKLES, BEHIND, SOLE, MIDDLE, ROUND, FILL, SOFT, INNER, JOINED, TURNED))


def along(p):
    """Where the points lie on the built left limb: (how far down it, 0 the shoulder .. 3 the palm; how far off its line)."""
    from scipy.spatial import cKDTree
    d, i = cKDTree(_TO[0]).query(p)
    ahead = ((p - _TO[0][i]) * _TO[1][i]).sum(1)
    return _TO[3][i] + np.where((i == 0) | (i == len(_TO[0]) - 1), ahead / 0.35, 0.0), d


def off(p):
    """How far each point lies from the line of Tripo's own left limb."""
    from scipy.spatial import cKDTree
    return cKDTree(_FROM[0]).query(p)[0]


def _table(rows, at):
    r = np.asarray(rows)
    return np.interp(at, r[:, 0], r[:, 1])


def _on_line(p):
    """Points about the built limb carried to Tripo's, its hide onto the other's hide."""
    from scipy.spatial import cKDTree
    i = cKDTree(_TO[0]).query(p)[1]
    r = p - _TO[0][i]
    a = (r * _TO[1][i]).sum(1) * np.where((i == 0) | (i == len(_TO[0]) - 1), 1.0, _FROM[2][i] / _TO[2][i])
    grown = 0.165 / _table(GIRTH, _TO[3][i])
    b = (r * _TO_AXES[0][i]).sum(1) * grown
    c = (r * _TO_AXES[1][i]).sum(1) * grown
    return _FROM[0][i] + a[:, None] * _FROM[1][i] + b[:, None] * _FROM_AXES[0][i] + c[:, None] * _FROM_AXES[1][i]


def _in_paw(p):
    """Points about the built paw carried to Tripo's."""
    return MADE[3] + ((p - LINE[3]) / PAW_SIZE + np.asarray(MIDDLE)) @ TO_MADE.T


def back(p):
    """Points about the built left limb carried back to where Tripo made that part of it."""
    t = along(p)[0]
    paw = smooth(1.75, 2.1, t)[:, None]
    return _on_line(p) * (1.0 - paw) + _in_paw(p) * paw


def _paw_grid():
    """Tripo's paw as a field on a grid of its own, the gaps between its lobes filled."""
    if not _PAW:
        import tripo_field
        from scipy import ndimage
        step = 0.008
        lo, hi = np.array([0.30, 0.50, 0.10]), np.array([0.92, 1.32, 0.82])
        n = tuple(np.ceil((hi - lo) / step).astype(int) + 1)
        g = tripo_field.grid(lo, n, step)
        f = sample('sharp', g)
        for at, way, far in INNER:
            f = np.maximum(f, far - (g - np.asarray(at)) @ np.asarray(way))
        f = np.maximum(f, np.linalg.norm(g - MADE[3], axis=1) - 0.42).reshape(n)
        grown = f < FILL
        deep = (ndimage.distance_transform_edt(grown) - ndimage.distance_transform_edt(~grown)) * step
        filled = np.minimum(f, FILL - deep)
        _PAW.update(lo=lo, step=step, f=ndimage.gaussian_filter(filled, SOFT / step))
    return _PAW


def _paw(p):
    """The paw as built: Tripo's, laid flat, open to the limb behind it."""
    from scipy import ndimage
    k = _paw_grid()
    f = PAW_SIZE * ndimage.map_coordinates(k['f'], ((_in_paw(p) - k['lo']) / k['step']).T, order=1, mode='nearest')
    q, way = p - LINE[3], LINE[2] - LINE[3]
    f = cut(f, q @ (way / np.linalg.norm(way)) - BEHIND, 0.07)
    about = (np.abs(q[:, 0] / ROUND[0]) ** 3 + np.abs(q[:, 2] / ROUND[1]) ** 3) ** (1 / 3)
    f = cut(f, (about - 1.0) * ROUND[0], 0.05)
    return cut(f, SOLE - q[:, 1], 0.03)


def field(g):
    """The left limb and its paw: a distance at each point, 1 where it is far from both."""
    t, d = along(g)
    near = (d < 0.46) & (t > -1.2)
    f = np.full(len(g), 1.0)
    p, t, d = g[near], t[near], d[near]
    r = p - _TO[0][np.clip((t / 3.0 * (len(_TO[0]) - 1)).round().astype(int), 0, len(_TO[0]) - 1)]
    i = np.clip((t / 3.0 * (len(_TO[0]) - 1)).round().astype(int), 0, len(_TO[0]) - 1)
    high = (r * _TO_AXES[1][i]).sum(1) / np.maximum(d, 1e-6)
    tube = d - _table(GIRTH, t) * (1.0 + OVAL * (2 * high * high - 1.0))
    q = _on_line(p)
    fold = np.clip(sample('sharp', q) - sample('softer', q), -0.03, 0.03) * smooth(0.30, 0.46, q[:, 0])
    tube = tube + WRINKLES * fold * smooth(2.1, 1.8, t)
    f[near] = union(tube, _paw(p), 0.09)
    return f
