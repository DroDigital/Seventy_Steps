"""
Where the Dunwich Horror's parts lie at rest, and its bones (docs/creature_models/dunwich_horror.md, the remodel of 2026-12-24): the egg "bigger'n
a barn, all made o' squirmin' ropes", the half face sunk in its top, "dozens o' legs like hogsheads that haff shut up when they step", "ten or twenty
maouths or trunks a-stickin' aout all along the sides, big as stovepipes", and the ropes that have worked loose of the rest. No two legs, trunks or
ropes are of one size or carried alike, for the tale's thing is no wheel. Its left is +x; it faces +z; metres.

Legs: twelve great ones splayed round the egg's rim, their feet now nearer and now farther, and eight lesser under its middle; each four bones: the
thigh from inside the egg to the knee, the shin to the ankle, the foot down to the sole, and the sole, the fan that lies on the ground.
Trunks: six along each flank, each six bones from the egg's side and a seventh, the maw, at its mouth. Ropes: twelve, three bones each.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from laying import Line
from pieces import smooth, unit  # noqa: F401 (dunwich_horror_whole.py lays by them)

EGG, EGG_TALL, EGG_AT = 6.75, 6.15, 1.78  # metres across to the egg's own height, and up; how high its lowest point hangs
HEAD, HEAD_AT = 3.95, np.array([0.0, 7.02, 1.12])  # the same of the half face, and where the middle of it lies
HEAD_MID = np.array([0.0, 0.50, 0.0])  # that middle, in the piece as generated
HEAD_LEAN = (9.0, 0.0, 3.5)  # degrees: bowed toward whoever stands before it, and a little askew

CORE_AT = {'hips': ((0.0, 2.35, 0.0), (0.0, 3.7, 0.0)), 'belly': ((0.0, 3.7, 0.0), (0.0, 5.0, 0.0)), 'waist': ((0.0, 5.0, 0.0), (0.0, 6.3, 0.0)),
           'chest': ((0.0, 6.3, 0.0), (0.0, 7.5, 0.0)), 'crown': ((0.0, 7.5, 0.0), (0.0, 9.0, 0.0))}


def about(rx, ry, rz):
    """A turn by degrees: about its side (bowing forward), then the upright, then ahead (its left side down)."""
    a, b, c = np.radians([rx, ry, rz])
    x = np.array([[1, 0, 0], [0, cos(a), -sin(a)], [0, sin(a), cos(a)]])
    y = np.array([[cos(b), 0, sin(b)], [0, 1, 0], [-sin(b), 0, cos(b)]])
    z = np.array([[cos(c), -sin(c), 0], [sin(c), cos(c), 0], [0, 0, 1]])
    return z @ y @ x


HEAD_TURN = about(*HEAD_LEAN)


def egg_place(q):
    return np.asarray(q, float) * [EGG, EGG_TALL, EGG] + [0.0, EGG_AT, 0.0]


def head_place(q):
    return HEAD_AT + (np.asarray(q, float) - HEAD_MID) * HEAD @ HEAD_TURN.T


def _on_head(x, y, z):
    return tuple(float(round(v, 4)) for v in head_place([[x, y, z]])[0])


MOUTH, EYE_L, EYE_R = _on_head(0.0, 0.385, 0.33), _on_head(0.115, 0.620, 0.285), _on_head(-0.115, 0.620, 0.285)
FACE_AT = {'face': ('chest', _on_head(0.0, 0.42, -0.05), _on_head(0.0, 0.55, 0.38)), 'brow': ('face', _on_head(0.0, 0.72, 0.18), _on_head(0.0, 0.73, 0.33)),
           'jaw': ('face', _on_head(0.0, 0.45, 0.02), _on_head(0.0, 0.26, 0.33))}

# --- legs ---
PAD = 0.17  # the sole's joint: so high above the ground
SHUT = 0.52  # what a shut sole keeps of its breadth
DRAW = 0.38  # what a shut foot draws up of its length
REACH = 1.3  # metres a leg may draw out past its length, as a telescope: the hogshead that half shuts as it lifts draws out as it reaches

# each: degrees round from ahead (toward its left), the hip's height, how far out the knee is and how high, how far out it stands, its girth (half
# through), its foot's (half across)
OUTER_LEGS = (
    (3.0, 3.05, 2.72, 2.52, 3.16, 0.46, 0.67), (31.0, 2.92, 2.36, 1.95, 2.42, 0.35, 0.52), (57.0, 3.25, 3.02, 2.84, 3.52, 0.49, 0.70),
    (88.0, 2.96, 2.44, 2.10, 2.56, 0.39, 0.56), (115.0, 3.15, 2.90, 2.60, 3.42, 0.45, 0.67), (144.5, 2.94, 2.34, 1.98, 2.45, 0.35, 0.52),
    (172.5, 3.20, 2.92, 2.74, 3.40, 0.48, 0.70), (206.0, 2.95, 2.40, 2.05, 2.52, 0.37, 0.54), (235.0, 3.12, 2.84, 2.50, 3.30, 0.44, 0.65),
    (267.0, 2.98, 2.46, 2.18, 2.58, 0.40, 0.58), (296.0, 3.28, 3.06, 2.90, 3.60, 0.50, 0.72), (327.5, 2.90, 2.36, 1.92, 2.49, 0.34, 0.50),
)
INNER_LEGS = tuple((a, 2.42, r + 0.02, 1.62, r + 0.06, g, f) for a, r, g, f in (
    (14.0, 1.34, 0.27, 0.40), (61.0, 1.52, 0.31, 0.45), (104.0, 1.28, 0.25, 0.38), (153.5, 1.47, 0.29, 0.42),
    (196.5, 1.30, 0.27, 0.40), (250.0, 1.50, 0.31, 0.45), (286.0, 1.26, 0.25, 0.38), (340.5, 1.43, 0.28, 0.41)))
OUTER, INNER = len(OUTER_LEGS), len(INNER_LEGS)


def _legs():
    out = []
    for i, (deg, hip, knee, knee_y, sole, girth, foot) in enumerate(OUTER_LEGS + INNER_LEGS):
        a = radians(deg)
        d = np.array([sin(a), 0.0, cos(a)])
        ring = 'outer' if i < OUTER else 'inner'
        ankle = 0.66 if ring == 'outer' else 0.52
        hip_r = 1.62 if ring == 'outer' else 0.86
        leg = {'name': f'leg{i}', 'ring': ring, 'angle': a, 'out': d, 'girth': girth, 'fan': foot, 'hip': d * hip_r + [0.0, hip, 0.0], 'knee': d * knee + [0.0, knee_y, 0.0],
               'ankle': d * sole + [0.0, ankle, 0.0], 'sole': d * sole + [0.0, PAD, 0.0], 'ground': d * sole}
        root = leg['hip'] + unit(leg['hip'] - leg['knee']) * (0.55 if ring == 'outer' else 0.3)
        leg['line'] = Line([root, leg['hip'], leg['knee'], leg['ankle'], leg['sole'], leg['ground']], ['root'], np.cross(d, [0.0, 1.0, 0.0]))
        leg['joints'] = leg['line'].along(np.array([leg['hip'], leg['knee'], leg['ankle'], leg['sole']]))[0]  # how far down it each joint lies
        leg['side'] = 'L' if leg['ground'][0] > 0 else 'R'
        leg['roll'] = 137.5 * i  # degrees it is turned about itself, so no two show one side
        out.append(leg)
    return out


LEGS = _legs()
NLEGS = len(LEGS)
FORE = (0, 1, OUTER - 1)  # the three foremost: what treads


def leg_bones(i):
    return [f'thigh{i}', f'shin{i}', f'foot{i}', f'sole{i}']


ALL_LEGS = [b for i in range(NLEGS) for b in leg_bones(i)]
SOLES = [f'sole{i}' for i in range(NLEGS)]
FEET = [f'foot{i}' for i in range(NLEGS)]


def leg_part(i):
    """Each leg its own part, named by its side and its place along that side from ahead (legL0 the foremost on the left)."""
    side = LEGS[i]['side']
    mine = sorted([j for j in range(NLEGS) if LEGS[j]['side'] == side], key=lambda j: -LEGS[j]['ground'][2])
    return f'leg{side}{mine.index(i)}'


# --- trunks and ropes: each led out of the egg by how steeply it goes along its length (degrees above level) and how it bears round (degrees, forward) ---
TRUNK_BONES, ROPE_BONES = 6, 3
_TRUNKS = {  # degrees round from ahead, the root's height, its length, its girth at the root, the steepness along it, its bearing along it
    'L': ((36.0, 5.05, 4.3, 0.40, (8, 26, 30, 6, -28, -52), (0, 6, 10, 10, 6, 0)), (71.0, 4.30, 3.7, 0.33, (4, -4, -6, 12, 36, 52), (0, 4, 8, 6, 0, -6)),
          (82.0, 6.05, 4.6, 0.42, (24, 44, 52, 38, 4, -28), (0, -4, -8, -6, 4, 10)), (107.0, 4.55, 3.5, 0.29, (4, -8, -28, -34, -10, 22), (0, -6, -6, 4, 12, 14)),
          (128.0, 5.90, 3.9, 0.35, (18, 34, 26, 0, -22, -24), (0, 8, 14, 12, 4, -4)), (152.0, 4.35, 4.2, 0.38, (0, 8, 28, 44, 30, 4), (0, -8, -12, -6, 6, 12))),
    'R': ((40.0, 4.30, 4.4, 0.38, (0, -6, 8, 34, 46, 22), (0, 8, 12, 8, 2, -4)), (58.0, 5.85, 3.8, 0.31, (22, 42, 50, 38, 8, -20), (0, -8, -10, -4, 6, 10)),
          (87.0, 4.70, 4.7, 0.43, (8, 14, 2, -20, -36, -20), (0, 6, 12, 14, 10, 2)), (103.0, 6.25, 3.6, 0.30, (32, 52, 58, 44, 16, -10), (0, 4, 0, -8, -10, -6)),
          (130.0, 4.45, 4.0, 0.36, (2, -8, -22, -14, 14, 40), (0, 6, 10, 8, 2, -4)), (153.0, 5.75, 4.3, 0.35, (18, 36, 44, 30, 2, -26), (0, -6, -8, -2, 8, 14))),
}
TAPER = 0.80  # a trunk's girth before its mouth, a share of what it is at its root
_ROPES = (  # degrees round, the root's height, length, girth at the root, steepness, bearing: loose ropes that hang from the egg, each in a gap the trunks leave
    (11.4, 4.72, 2.33, 0.19, (34, -29, -80, -47, -37), (0, 8, 17, 19, 29)), (-4.0, 4.87, 2.88, 0.22, (-15, -35, -71, -72, -70), (0, 30, -21, -6, 4)),
    (48.4, 6.90, 2.20, 0.20, (51, 62, 62, -66, -80), (0, -4, -2, -17, 10)), (-50.0, 7.00, 2.28, 0.23, (-3, 54, 21, -67, -50), (0, 34, 34, 25, 0)),
    (56.0, 3.10, 2.76, 0.18, (-14, 3, -44, -5, 48), (0, 23, 22, 13, 14)), (-72.0, 3.65, 2.80, 0.20, (12, -10, -40, -34, 6), (0, 14, 26, 20, 6)),
    (104.8, 6.30, 3.19, 0.19, (-74, -17, 6, 27, -36), (0, 1, 27, -4, 0)), (-123.4, 6.12, 2.56, 0.24, (-9, -2, 48, -23, -71), (0, 4, -3, 0, 19)),
    (159.0, 7.05, 2.20, 0.21, (47, 11, -75, -59, -68), (0, -34, -28, -22, -19)), (-135.5, 7.25, 2.20, 0.19, (53, 45, 62, -72, -61), (0, -34, 34, 34, 27)),
    (-176.0, 4.75, 2.50, 0.23, (18, -1, -40, -75, -56), (0, 9, 27, 34, -7)), (-148.0, 3.95, 2.20, 0.18, (-3, -34, -48, -40, -10), (0, -10, -30, -26, -9)),
)

_PROFILE = ((0.0, 0.02, 0.09, 0.16, 0.23, 0.30, 0.37, 0.44, 0.51, 0.58, 0.65, 0.72, 0.79, 0.86, 0.93, 1.0),
            (0.0, 0.186, 0.276, 0.335, 0.384, 0.404, 0.408, 0.420, 0.402, 0.387, 0.373, 0.337, 0.308, 0.255, 0.201, 0.0))


def egg_r(y):
    """The egg's radius at height y (nine in ten of its points at that height lie within it)."""
    return np.interp((np.asarray(y, float) - EGG_AT) / EGG_TALL, *_PROFILE) * EGG


def _led(deg, side, y, length, steep, bear, sink):
    """A curve out of the egg's side: from `sink` metres inside it, going as steeply and bearing round as told along its length."""
    n = 60
    t = (np.arange(n) + 0.5) / n
    knots = np.linspace(0.0, 1.0, len(steep))
    up, on = np.radians(np.interp(t, knots, steep)), np.radians(np.interp(t, knots, bear))
    a = radians(deg) - on  # (forward is toward nought degrees)
    step = np.stack([side * np.sin(a) * np.cos(up), np.sin(up), np.cos(a) * np.cos(up)], 1) * length / n
    d = np.array([side * sin(radians(deg)), 0.0, cos(radians(deg))])
    root = d * (float(egg_r(y)) - sink) + [0.0, y, 0.0]
    p = np.concatenate([[root], root + np.cumsum(step, 0)])
    return d, p[:: n // 12]


def _trunks():
    out = []
    for side, m in (('L', 1.0), ('R', -1.0)):
        for k, (deg, y, length, girth, steep, bear) in enumerate(_TRUNKS[side]):
            d, p = _led(deg, m, y, length, steep, bear, 0.45)
            name = f'trunk{side}{k}'
            bones = [f'{name}_{i}' for i in range(1, TRUNK_BONES + 1)] + [f'maw{side}{k}']
            line = Line(p, bones, np.cross(d, [0.0, 1.0, 0.0]))
            out.append({'name': name, 'side': side, 'k': k, 'out': d, 'line': line, 'girth': girth, 'joints': line.at(line.u), 'length': line.length, 'roll': 97.0 * len(out)})
    return out


def _ropes():
    out = []
    for k, (deg, y, length, girth, steep, bear) in enumerate(_ROPES):
        side = 1.0 if deg >= 0 else -1.0
        d, p = _led(abs(deg), side, y, length, steep, bear, 0.30)
        bones = [f'rope{k}_{i}' for i in range(1, ROPE_BONES + 1)]
        line = Line(p, [*bones, 'end'], np.cross(d, [0.0, 1.0, 0.0]))
        out.append({'name': f'rope{k}', 'out': d, 'line': line, 'girth': girth, 'joints': line.at(line.u), 'bones': bones, 'roll': 61.0 * k})
    return out


TRUNKS, ROPES = _trunks(), _ropes()
NTRUNKS, NROPES = len(TRUNKS), len(ROPES)


def trunk_bones(j):
    return list(TRUNKS[j]['line'].bones)


def trunk_joints(j):
    """A trunk's joints at rest: its root, each bone's end; the last is the maw's joint, the mouth's middle."""
    return TRUNKS[j]['joints']


ALL_TRUNKS = [b for j in range(NTRUNKS) for b in trunk_bones(j)]
MAWS = [trunk_bones(j)[-1] for j in range(NTRUNKS)]
ALL_ROPES = [b for r in ROPES for b in r['bones']]


def carrier(y):
    """The egg's bone a trunk or a rope hangs from, by the height of its root."""
    return next((n for n, (a, b) in CORE_AT.items() if y < b[1]), 'crown')


def bones(sk):
    """The skeleton: the egg's core, the half face on its chest, the legs from its base, the trunks and the ropes from where they leave it."""
    core = tuple(CORE_AT)
    sk.bone('root', None, (0.0, 0.0, 0.0))
    parent = 'root'
    for name, (a, b) in CORE_AT.items():
        sk.bone(name, parent, a, b)
        parent = name
    for name, (up, a, b) in FACE_AT.items():
        sk.bone(name, up, a, b, kin=core)
    for i, leg in enumerate(LEGS):
        names = leg_bones(i)
        sk.bone(names[0], 'hips', leg['hip'], leg['knee'], kin=('hips', 'belly'))
        sk.bone(names[1], names[0], leg['knee'], leg['ankle'], kin=('hips',))
        sk.bone(names[2], names[1], leg['ankle'], leg['sole'])
        sk.bone(names[3], names[2], leg['sole'], leg['ground'], kin=(names[1],))
    for j in range(NTRUNKS):
        pts, names = trunk_joints(j), trunk_bones(j)
        parent = carrier(pts[0][1])
        for k in range(TRUNK_BONES):
            sk.bone(names[k], parent, pts[k], pts[k + 1], kin=core if k == 0 else ())
            parent = names[k]
        sk.bone(names[-1], parent, pts[-1], pts[-1] + unit(pts[-1] - pts[-2]) * 0.2)
    for r in ROPES:
        parent = carrier(r['joints'][0][1])
        for k, name in enumerate(r['bones']):
            sk.bone(name, parent, r['joints'][k], r['joints'][k + 1], kin=core)
            parent = name
    return sk
