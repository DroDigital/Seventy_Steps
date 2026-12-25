"""
The K'n-yan Dweller's short sword (docs/creature_models/kn_yan_dweller.md): "a short sword or kindred weapon at his side" ("The Mound").
The tale gives it no shape; so (invented, fitting: the sheet) a straight short blade with a narrow gilt guard and a plain grip, made by
hand on the finished body and rigid on a bone of its own (`sword`) in the right fist: it goes with the hand when a cut takes the hand.
The bone runs from the grip in the palm out along the blade to its point, the way the closed fist's thumb side faces at rest. Its left
is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

PALM = np.array([-0.598, 1.142, 0.102])  # the right fist's middle, at rest (kn_yan_dweller.py `_PALM`, mirrored)
WAY = np.array([0.241, 0.366, 0.899])  # out of the fist on its thumb side: across the hand's length and its palm
ACROSS = np.array([-0.756, -0.51, 0.41])  # the hand's length, wrist to knuckles: the guard's bar lies along it
GUARD = PALM + WAY * 0.06
TIP = PALM + WAY * 0.6
BONE = (tuple(PALM), tuple(TIP))
TRIS = 64


def _frame():
    d = WAY / np.linalg.norm(WAY)
    u = ACROSS - d * (ACROSS @ d)
    u /= np.linalg.norm(u)
    return d, u, np.cross(d, u)


def _box(c, d, u, v, ld, lu, lv):
    """A box about `c`, its half lengths `ld`, `lu`, `lv` along `d`, `u`, `v`: 8 points, 12 triangles."""
    pts = np.array([c + d * sd * ld + u * su * lu + v * sv * lv for sd in (-1, 1) for su in (-1, 1) for sv in (-1, 1)])
    quads = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return pts, np.array([t for a, b, cc, e in quads for t in ((a, b, cc), (a, cc, e))])


def _blade(d, u, v):
    """The blade from the guard to its point: a flat diamond in section, narrowing to the point."""
    rows = [(GUARD + d * 0.012, 0.024, 0.006), (GUARD + d * 0.3, 0.021, 0.005), (TIP - d * 0.07, 0.016, 0.004)]
    pts = []
    for c, w, t in rows:
        pts += [c + u * w, c + v * t, c - u * w, c - v * t]
    pts += [TIP, GUARD + d * 0.012]
    tris = []
    for i in range(len(rows) - 1):
        a, b = 4 * i, 4 * (i + 1)
        for k in range(4):
            k1 = (k + 1) % 4
            tris += [(a + k, b + k, b + k1), (a + k, b + k1, a + k1)]
    last, tip, base = 4 * (len(rows) - 1), len(pts) - 2, len(pts) - 1
    for k in range(4):
        tris.append((last + k, tip, last + (k + 1) % 4))
        tris.append((k, (k + 1) % 4, base))
    return np.array(pts), np.array(tris)


def made():
    """The grip, the guard and the blade, all on the sword's bone."""
    d, u, v = _frame()
    grip = _box(PALM - d * 0.01, d, u, v, 0.06, 0.013, 0.013)
    guard = _box(GUARD, d, u, v, 0.008, 0.06, 0.012)
    pommel = _box(PALM - d * 0.075, d, u, v, 0.009, 0.02, 0.02)
    blade = _blade(d, u, v)
    return [{'points': p, 'tris': t, 'bones': ['sword'] * len(p)} for p, t in (grip, guard, pommel, blade)]


def part(points):
    """What of the sword each point is (for its paint): 0 the grip, 1 the gilt guard and the pommel, 2 the blade."""
    d, u, v = _frame()
    t = (np.asarray(points, float) - PALM) @ d
    out = np.where(t > 0.068, 2, 0)
    return np.where((np.abs(t - 0.06) < 0.012) | (t < -0.064), 1, out)
