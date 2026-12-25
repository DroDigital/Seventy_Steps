"""
Shub-Niggurath's bones, and where each of her pieces stands on them (docs/creature_models/shub_niggurath.md). A mass of a dozen lobes on three
masses one over another (low, mid, top), eight cloven legs of five bones round under it, four ropes of twelve, seven mouths of four, two horns of
five, a dozen hanging roots of three. She has no front: what the simulation calls her front, +z, is only where her first leg and first mouth
happen to be. A bearing is degrees from +z toward +x, her left. Metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

BIG = np.array([20.4, 17.0, 18.2])  # metres to one of the mass as generated: she stands seventeen high without her horns, and is as wide as her capsule
LOW, MID, TOP = np.array([0.0, 6.2, 0.0]), np.array([0.0, 9.0, 0.0]), np.array([0.0, 12.6, 0.0])

# The lobes of the mass, in the piece as generated: the middle of each, and its half breadth.
LOBES = [((0.060, 0.835, -0.030), 0.155), ((-0.125, 0.715, 0.205), 0.145), ((-0.215, 0.685, -0.110), 0.145), ((-0.020, 0.675, -0.275), 0.150),
         ((0.190, 0.645, 0.130), 0.145), ((0.195, 0.590, -0.155), 0.150), ((-0.250, 0.565, 0.155), 0.140), ((-0.025, 0.565, 0.330), 0.150),
         ((-0.190, 0.515, -0.205), 0.145), ((0.010, 0.490, -0.340), 0.145), ((0.270, 0.450, -0.020), 0.150), ((0.180, 0.440, 0.215), 0.150)]
YOUNG = [((-0.10, 0.36, 0.13), 0.085), ((0.13, 0.34, 0.06), 0.080), ((0.04, 0.33, -0.17), 0.085), ((-0.15, 0.36, -0.06), 0.075), ((0.02, 0.35, 0.21), 0.075)]

LEGS = 8
LEG_BIG, LEG_WIDE = 9.0, 13.0  # metres to one of the leg as generated, along it and across
LEG_AT = (9.0, 53.0, 97.0, 141.0, 184.0, 229.0, 271.0, 316.0)  # each hip's bearing
HIP_R = (5.7, 5.9, 5.8, 5.6, 5.7, 5.7, 5.9, 5.6)
LEG_SIZE = (1.0, 0.97, 1.02, 0.96, 1.0, 1.03, 0.98, 1.0)
SPLAY = 2.3  # how far out from under its hip a hoof stands in the skin as made
CUTS = {'a': (0.012, 0.955, 0.010), 'b': (-0.004, 0.735, 0.006), 'c': (0.020, 0.505, -0.006), 'd': (0.032, 0.165, -0.026), 'hoof': (0.040, 0.085, 0.004)}
SOLE = np.array([0.040, 0.0, 0.020])

ROPES, LINKS = 4, 12
NEAR = (-4.0, -2.0, 0.0, 2.0, 4.0)  # the frames a rope's line is taken between, and how much of each
NEAR_SHARE = (1 / 9, 2 / 9, 3 / 9, 2 / 9, 1 / 9)
ROPE_LONG = 15.0
ROPE_AT = (31.0, -18.0, 75.0, -66.0)  # each root's bearing
ROPE_ROOT = (8.9, 8.7, 9.2, 8.9)  # and its height
ROPE_GIRTH = (0.86, 0.80, 0.74, 0.78)  # half its thickness at the root (metres)

MOUTHS = (  # bearing, height (metres), how big, how it is rolled; the lobe each goes with
    (-9.0, 9.0, 4.2, 6.0, 7), (48.0, 11.0, 3.5, -11.0, 4), (95.0, 7.8, 3.9, 8.0, 10), (137.0, 10.4, 3.6, -7.0, 5),
    (183.0, 8.6, 4.1, 5.0, 9), (243.0, 11.7, 3.5, 12.0, 2), (299.0, 9.8, 3.9, -9.0, 6))
MOUTH_CUT = np.array([-0.075, 0.50, 0.055])  # the middle of where it was cut off, as generated
MOUTH_JOINTS = {'base': (-0.075, 0.55, 0.05), 'jaw': (-0.075, 0.52, 0.06), 'lip': (-0.075, 0.70, 0.12), 'chin': (-0.075, 0.38, 0.24)}

HORNS = {'L': 118.0, 'R': -114.0}  # which way each curls
HORN_BIG, HORN_FOOT = {'L': 7.4, 'R': 6.8}, 12.2
HORN_LINE = np.array([(0.02, 0.05, -0.05), (0.04, 0.30, -0.17), (0.04, 0.55, -0.29), (0.02, 0.78, -0.22), (0.0, 0.85, 0.02), (0.0, 0.36, 0.42)])

ROOTS = 12
ROOT_AT = tuple(30.0 * k + (-7, 9, 3, -9, 6, 11, -4, 8, -10, 2, 10, -5)[k] + 15.0 for k in range(ROOTS))
ROOT_TOP = 8.6
ROOT_END = (0.9, 1.5, 0.7, 1.9, 1.1, 0.8, 1.6, 0.9, 1.3, 0.7, 1.8, 1.0)
ROOT_GIRTH = 0.40


def way(deg):
    a = np.radians(deg)
    return np.array([np.sin(a), 0.0, np.cos(a)])


def about(deg):
    """The turn that takes +z to a bearing, as a matrix (rows for points: p @ m)."""
    a = np.radians(deg)
    return np.array([[np.cos(a), 0.0, -np.sin(a)], [0.0, 1.0, 0.0], [np.sin(a), 0.0, np.cos(a)]])


def rolled(deg):
    a = np.radians(deg)
    return np.array([[np.cos(a), np.sin(a), 0.0], [-np.sin(a), np.cos(a), 0.0], [0.0, 0.0, 1.0]])


# -- where a point of a piece as generated stands ----------------------------------------------------------------------------------------------


def mass_place(p):
    return np.asarray(p, float) * BIG


def leg_place(k, p):
    """Leg `k`: every other one is the other hand's. It is sheared outward from its hip, so that its hoof stays flat."""
    p = np.asarray(p, float)
    s = LEG_SIZE[k]
    side = 1.0 if k % 2 else -1.0
    hip = np.array(CUTS['a'])
    q = np.stack([side * (p[..., 0] - hip[0]) * LEG_WIDE, p[..., 1] * LEG_BIG, (p[..., 2] - hip[2]) * LEG_WIDE], -1) * s
    t = np.clip((hip[1] - p[..., 1]) / (hip[1] - CUTS['d'][1]), 0.0, 1.0)
    q[..., 2] += HIP_R[k] + SPLAY * t
    return q @ about(LEG_AT[k])


def rope_line(k):
    """The joints of a rope as the skin is made: straight out and down from its root."""
    y = ROPE_ROOT[k]
    r = rim(ROPE_AT[k], y, 1.9)
    a = way(ROPE_AT[k]) * r + [0.0, y, 0.0]
    d = way(ROPE_AT[k]) * np.cos(np.radians(26.0)) + [0.0, -np.sin(np.radians(26.0)), 0.0]
    return a + np.linspace(0.0, ROPE_LONG, LINKS + 1)[:, None] * d


def _tube(p, line, girth):
    """A rope as generated laid on a straight line: `girth(t)` how thick it is, to the half of its own."""
    import shub_niggurath_pieces as pieces
    p = np.asarray(p, float)
    t = np.clip((pieces.ROPE_TOP - p[..., 1]) / (pieces.ROPE_TOP - 0.022), 0.0, 1.0)
    off = (p[..., [0, 2]] - pieces.rope_axis(p[..., 1])) / 0.052
    d = (line[-1] - line[0]) / np.linalg.norm(line[-1] - line[0])
    side = np.cross(d, [0.0, 1.0, 0.0]) if abs(d[1]) < 0.95 else np.array([1.0, 0.0, 0.0])
    side /= np.linalg.norm(side)
    up = np.cross(side, d)
    return line[0] + t[..., None] * (line[-1] - line[0]) + girth(t)[..., None] * (off[..., :1] * side + off[..., 1:] * up)


def rope_place(k, p):
    return _tube(p, rope_line(k), lambda t: ROPE_GIRTH[k] * (1.12 - 0.72 * t ** 1.15))


@lru_cache(maxsize=None)
def rim(bearing, y, inner):
    """How far out something that comes out of her hair begins: `inner` metres inside her skin, there and at that height."""
    import shub_niggurath_pieces as pieces
    P = pieces.whole('mass')[0] * BIG
    d = way(bearing)
    near = (np.abs(P @ np.cross(d, [0.0, 1.0, 0.0])) < 0.7) & (np.abs(P[:, 1] - y) < 0.7) & (P @ d > 0)
    return float(np.percentile(P[near] @ d, 90)) - inner


def root_line(k):
    a = way(ROOT_AT[k]) * rim(ROOT_AT[k], ROOT_TOP, 0.75)
    return np.stack([a + [0.0, y, 0.0] for y in np.linspace(ROOT_TOP, ROOT_END[k], 4)])


def root_place(k, p):
    line = root_line(k)
    return _tube(np.asarray(p, float), line, lambda t: ROOT_GIRTH * (1.2 - 0.75 * t)) @ np.eye(3)


def mouth_frame(k):
    """Where a mouth is cut on to her: the place, and the turn of what faces +z there. It lies on her lobe's skin, looking a little down."""
    import shub_niggurath_pieces as pieces
    bearing, y, big, roll, _ = MOUTHS[k]
    P = pieces.whole('mass')[0] * BIG
    d = way(bearing)
    across = np.abs(P @ np.cross(d, [0.0, 1.0, 0.0]))
    near = (across < 1.0) & (np.abs(P[:, 1] - y) < 1.0) & (P @ d > 0)
    r = float(np.percentile(P[near] @ d, 85))
    return d * (r - 0.25) + [0.0, y, 0.0], rolled(roll) @ about(bearing), big


def mouth_place(k, p):
    at, m, big = _FRAMES.setdefault(k, None) or _FRAMES.__setitem__(k, mouth_frame(k)) or _FRAMES[k]
    return (np.asarray(p, float) - MOUTH_CUT) * big @ m + at


_FRAMES = {}


def horn_place(s, p):
    p = np.asarray(p, float) * [1.0 if s == 'L' else -1.0, 1.0, 1.0]
    return (p + [0.0, 0.0, 0.05]) * HORN_BIG[s] @ about(HORNS[s]) + way(HORNS[s]) * 2.5 + [0.4, HORN_FOOT, 0.0]


# -- the bones ---------------------------------------------------------------------------------------------------------------------------------

LOBE = [f'lobe{i}' for i in range(len(LOBES))]
KNOT = [f'young{i}' for i in range(len(YOUNG))]


def leg_bones(k):
    return [f'leg_{k + 1}{c}' for c in 'abcd'] + [f'hoof_{k + 1}']


def rope_bones(k):
    return [f'rope{k}_{i}' for i in range(LINKS)]


def mouth_bones(k):
    return [f'mouth{k + 1}', f'jaw{k + 1}', f'lip{k + 1}', f'chin{k + 1}']


def horn_bones(s):
    return [f'horn{s}{i}' for i in range(len(HORN_LINE) - 1)]


def root_bones(k):
    return [f'hang{k}{c}' for c in 'abc']


def on_mass(p):
    """Which of the three masses a height is on."""
    return 'low' if p[1] < 7.6 else 'mid' if p[1] < 11.2 else 'top'


def bones(sk):
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('low', 'root', LOW, MID)
    sk.bone('mid', 'low', MID, TOP)
    sk.bone('top', 'mid', TOP, TOP + [0.0, 2.5, 0.0])
    sk.bone('belly', 'low', (0.0, 5.9, 0.0), (0.0, 4.2, 0.0))
    sk.bone('womb', 'belly', (0.2, 4.4, 0.0), (0.3, 1.2, 0.0))
    for n, (c, r) in zip(KNOT, YOUNG):
        c = np.array(c) * BIG
        sk.bone(n, 'belly', c + [0.0, 0.5, 0.0], c - [0.0, r * BIG[1], 0.0])
    for n, (c, r) in zip(LOBE, LOBES):
        c = np.array(c) * BIG
        d = c - [0.0, 0.58 * BIG[1], 0.0]
        sk.bone(n, on_mass(c), c, c + d / np.linalg.norm(d) * r * 18.0)
    for k in range(LEGS):
        at = [leg_place(k, np.array(CUTS[c])) for c in ('a', 'b', 'c', 'd', 'hoof')] + [leg_place(k, SOLE)]
        up = 'low'
        for i, n in enumerate(leg_bones(k)):
            sk.bone(n, up, at[i], at[i + 1])
            up = n
    for k in range(ROPES):
        j, up = rope_line(k), 'mid'
        for i, n in enumerate(rope_bones(k)):
            sk.bone(n, up, j[i], j[i + 1])
            up = n
    for k in range(len(MOUTHS)):
        base, jaw, lip, chin = mouth_bones(k)
        at = {b: mouth_place(k, np.array(p)) for b, p in MOUTH_JOINTS.items()}
        sk.bone(base, LOBE[MOUTHS[k][4]], at['base'], mouth_place(k, np.array([-0.075, 0.80, 0.30])))
        sk.bone(jaw, base, at['jaw'], at['chin'])
        sk.bone(lip, base, at['lip'], mouth_place(k, np.array([-0.075, 0.78, 0.38])))
        sk.bone(chin, jaw, at['chin'], mouth_place(k, np.array([-0.075, 0.10, 0.12])))
    for s in 'LR':
        at, up = horn_place(s, HORN_LINE), 'top'
        for i, n in enumerate(horn_bones(s)):
            sk.bone(n, up, at[i], at[i + 1])
            up = n
    for k in range(ROOTS):
        j, up = root_line(k), 'low'
        for i, n in enumerate(root_bones(k)):
            sk.bone(n, up, j[i], j[i + 1])
            up = n
    return sk
