"""
Joseph Curwen's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

PIT = np.array([0.0253, 0.9386, 0.054], np.float32)  # where the generator set it, over his left eye
SPOTS = ((PIT, 0.0052), ((0.0242, 0.9468, 0.054), 0.0042), ((0.0298, 0.9440, 0.052), 0.0038), ((0.0233, 0.9330, 0.054), 0.0040))  # it, and the marks about it


def _joseph_curwen(p):
    """“that lean, pallid visage”, his hands with it: they came a living pink. And “a slight scar or pit in the smooth brow above the right eye” (The Case of
    Charles Dexter Ward): it came above the left; it is moved across, and the left brow grown smooth."""
    q, _ = p.at
    over = np.array([-1.0, 1.0, 1.0], np.float32)
    came = p.L.copy(), p.ab.copy()
    left = np.maximum.reduce([p.ball(at, wide, 0.45) for at, wide in SPOTS])
    p.healed(left, lambda at, way: (at * over, way * over))
    smooth, (p.L, p.ab) = (p.L, p.ab), came
    p.taken(p.ball(PIT * over, 0.0075, 0.4), lambda at, way: (at * over, way * over), fine=0.012)
    there = left > 0.0
    p.L[there], p.ab[there] = smooth[0][there], smooth[1][there]
    bare = np.maximum(ramp(0.80, 0.82, q[..., 1]), ramp(0.35, 0.37, np.abs(q[..., 0])))
    skin = bare * p.hue(38, 62) * ramp(0.020, 0.045, p.strength) * ramp(0.30, 0.45, p.L)
    p.dye((206, 193, 180), 0.74, skin).light(1.13, skin, about=0.80)
    p.light(1.07, ramp(0.86, 0.88, q[..., 1]) * ramp(0.035, 0.015, p.strength) * ramp(0.35, 0.5, p.L), about=0.84)  # (the wig)


MENDED = {'joseph_curwen': _joseph_curwen}
