"""
The Great One's hair and the lobes of its ears (docs/creature_models/great_ones.md, Phase 16d). The head was generated with its hair falling
straight behind it like a curtain; great_ones_body.py cuts that off at the nape, and here it is laid again in seven long tapering locks,
each a strip of the same curtain on a chain of four bones: five down the back over the mantle, one before each shoulder.

    lock(name)               a great_ones_cloth.Sheet: `u` across it, `v` from its root to its tip
    LOCKS
"""

from __future__ import annotations

import numpy as np
from scipy.interpolate import PchipInterpolator

import great_ones_body as made
import great_ones_cloth as cloth

smooth = made.smooth
AXIS = (0.0, 0.02)  # the skull's middle over the ground (x, z)
CURTAIN = (3.52, 3.785)  # how low Tripo's fall of hair is taken from, and how high
WIDTH = PchipInterpolator((0.0, 0.10, 0.30, 0.60, 0.86, 1.0), (0.030, 0.048, 0.050, 0.040, 0.022, 0.006))
LOCKS = {  # the bearing on the head each springs from, and the way it hangs from under the nape's cut edge to its tip, metres
    'lockA': (106.0, ((0.164, 3.660, 0.012), (0.194, 3.550, 0.066), (0.186, 3.400, 0.176), (0.170, 3.200, 0.278), (0.176, 2.940, 0.296))),
    'lockB': (132.0, ((0.146, 3.660, -0.146), (0.170, 3.540, -0.232), (0.200, 3.380, -0.318), (0.222, 3.120, -0.330), (0.216, 2.840, -0.322))),
    'lockC': (157.0, ((0.070, 3.650, -0.176), (0.084, 3.530, -0.250), (0.106, 3.360, -0.330), (0.112, 3.060, -0.352), (0.092, 2.700, -0.352))),
    'lockD': (180.0, ((0.002, 3.650, -0.186), (-0.006, 3.530, -0.262), (0.004, 3.350, -0.346), (-0.008, 3.000, -0.368), (0.010, 2.560, -0.376))),
    'lockE': (203.0, ((-0.072, 3.650, -0.178), (-0.090, 3.530, -0.252), (-0.104, 3.360, -0.334), (-0.120, 3.040, -0.354), (-0.108, 2.640, -0.356))),
    'lockF': (228.0, ((-0.148, 3.660, -0.148), (-0.174, 3.540, -0.234), (-0.206, 3.380, -0.318), (-0.216, 3.100, -0.332), (-0.224, 2.780, -0.326))),
    'lockG': (254.0, ((-0.166, 3.660, 0.010), (-0.196, 3.550, 0.064), (-0.190, 3.400, 0.176), (-0.180, 3.190, 0.280), (-0.170, 2.860, 0.298))),
}
CAP = (3.785, 3.965)  # the heights over which each lies on the hair that the head keeps, so that the cut is not seen
_KEPT = {}


def way(name):
    """The line a lock hangs along: a place for each share of it (0 its root, 1 its tip)."""
    if name not in _KEPT:
        bearing, hangs = LOCKS[name]
        P = made.head().P
        near = P[(np.abs(P[:, 1] - np.mean(CAP)) < 0.12)]
        a = np.degrees(np.arctan2(near[:, 0] - AXIS[0], near[:, 2] - AXIS[1])) % 360.0
        near = near[np.abs(a - bearing) < 7.0]
        root = []
        for y in (CAP[1], np.mean(CAP), CAP[0]):
            far = np.hypot(near[:, 0], near[:, 2] - AXIS[1])[np.abs(near[:, 1] - y) < 0.012].max() + (0.004 if y < CAP[1] else -0.012)
            root.append((AXIS[0] + far * np.sin(np.radians(bearing)), y, AXIS[1] + far * np.cos(np.radians(bearing))))
        at = np.array([*root, *hangs])
        far = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(at, axis=0), axis=1))])
        _KEPT[name] = PchipInterpolator(far / far[-1], at)
    return _KEPT[name]


def _curtain():
    if 'curtain' not in _KEPT:
        P = made.head().P
        _KEPT['curtain'] = cloth._outside(P, *CURTAIN, 60, 720, AXIS)[1]
    return _KEPT['curtain']


def lock(name):
    bearing, _ = LOCKS[name]
    line, drawn = way(name), _curtain()
    t = np.radians(bearing)

    def at(u, v):
        s = 2.0 * u - 1.0
        p = line(v)
        along = line(np.minimum(v + 0.02, 1.0)) - line(np.maximum(v - 0.02, 0.0))
        along /= np.linalg.norm(along, axis=1, keepdims=True)
        out = np.stack([np.sin(t) + 0 * v, 0 * v, np.cos(t) + 0 * v], -1)  # (off the head at its root; off the breast or the back below)
        off = np.where(p[:, 2:] > 0.03, [[0.35 * np.sign(np.sin(t)), 0.0, 0.94]], [[0.5 * np.sin(t), 0.0, -0.87]])
        out += (off - out) * smooth(0.22, 0.50, v)[:, None]
        side = np.cross(along, out)
        side /= np.linalg.norm(side, axis=1, keepdims=True)
        out = np.cross(side, along)
        ripple = 0.010 * np.sin(9.0 * v + bearing) * smooth(0.25, 0.5, v)
        return p + side * (s * WIDTH(v) + ripple)[:, None] + out * (0.013 * (1.0 - s * s) * smooth(1.05, 0.6, v))[:, None]

    def of(u, v):
        return cloth._cell(drawn, CURTAIN[1] - (CURTAIN[1] - CURTAIN[0]) * np.clip(v, 0.01, 0.99), (bearing + 9.0 * (2.0 * u - 1.0)) % 360.0, *CURTAIN)
    return cloth.Sheet(4, 11, False, at, of, made.head, turned=True)
