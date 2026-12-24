"""
The Yithian's bones and where they lie at rest (docs/creature_models/yithian.md, the remodel of 2026-12-24; "The Shadow out of Time"): a cone
that bends and stretches on a fringed foot, and out of its top "four flexible, cylindrical members, each a foot thick", two with nippers, one with
four red trumpets, one with the yellowish globe and its three eyes. Each member is a `Line`: a curve at rest, with a joint every so often along
it, which carry what is round it by how far along it lies (`shares`), so that it can be drawn out or in and stays one even tube
(yithian_limbs.py poses it).
"""

from __future__ import annotations

import numpy as np

from laying import Line, carried_along  # noqa: F401 (yithian_limbs.py carries its frames so)
from pieces import smooth, unit

SIDES = {'L': 1.0, 'R': -1.0}
CONE_H = 1.80  # metres: the cone's own height, its top sunk among the members' roots


def sided(s, p):
    return np.asarray(p, float) * [SIDES[s], 1.0, 1.0]


ARM = ((0.07, 1.40, 0.03), (0.22, 1.63, 0.07), (0.43, 1.80, 0.13), (0.66, 1.86, 0.25), (0.83, 1.79, 0.41), (0.90, 1.68, 0.60))
NECK = ((-0.02, 1.42, 0.07), (-0.06, 1.70, 0.17), (-0.12, 1.95, 0.23), (-0.16, 2.14, 0.25), (-0.17, 2.31, 0.26))
HORN = ((0.02, 1.42, -0.07), (0.10, 1.72, -0.21), (0.22, 1.98, -0.30), (0.34, 2.22, -0.31), (0.43, 2.42, -0.26))
CONE = ((0.0, 0.0, 0.0), (0.0, 0.5, 0.0), (0.0, 1.0, 0.0), (0.0, 1.42, 0.0))

LINES = {
    'cone': Line(CONE, ['base', 'coneLo', 'coneMid', 'coneHi', 'apex']),
    **{'arm' + s: Line([sided(s, p) for p in ARM], [f'arm{s}{k}' for k in range(5)] + ['wrist' + s], (SIDES[s], 0.0, 0.0)) for s in 'LR'},
    'neck': Line(NECK, ['neck0', 'neck1', 'neck2', 'neck3', 'headGlobe']),
    'horn': Line(HORN, ['horn0', 'horn1', 'horn2', 'horn3', 'hornHub']),
}
THICK = {'armL': (0.148, 0.112), 'armR': (0.148, 0.112), 'neck': (0.142, 0.108), 'horn': (0.145, 0.108)}  # half through, at the root and at the end

SKIRTS = tuple(f'skirt{k}' for k in range(8))  # round the foot, from straight ahead round by its left
HEAD_SIZE, CHIN = 0.665, 0.20  # metres to the globe's own height; how much of the chin's point the neck's end is sunk to
HEAD = LINES['neck'].P[-1]
GLOBE = HEAD + [0.0, (0.60 - CHIN) * HEAD_SIZE, 0.01]  # the middle of it
CLAW, HOLD = 0.74, np.array([-0.40, 0.735, 0.0])  # metres to the claw's own height; where in it, as generated, the wrist is
HINGE = {'A': np.array([-0.10, 0.80, 0.0]), 'B': np.array([-0.24, 0.60, 0.05])}  # and its two jaws' joints
WEAPON, SADDLE = 0.42, -0.05  # metres to the weapon's own height; how low in it the limb's middle runs (the bars of its frame bite into the limb)

FLOWERS = tuple((az, tilt, size, roll) for az, tilt, size, roll in ((38.0, 40.0, 0.215, 0.0), (128.0, 47.0, 0.195, 70.0), (222.0, 38.0, 0.225, 150.0), (318.0, 46.0, 0.205, 250.0)))
TRUMPETS = tuple((az, tilt, size, roll) for az, tilt, size, roll in ((20.0, 56.0, 0.350, 0.0), (112.0, 60.0, 0.325, 120.0), (200.0, 52.0, 0.360, 200.0), (292.0, 62.0, 0.330, 40.0)))
FEELERS = ((8.0, 0.60, 0.05), (52.0, 0.47, -0.04), (90.0, 0.64, 0.07), (139.0, 0.44, 0.05), (176.0, 0.56, -0.06), (229.0, 0.49, 0.04), (266.0, 0.66, -0.07), (313.0, 0.43, 0.05))  # which way round each hangs, how long it is, and how far it curls aside


def arm_frame(s):
    """A claw's frame at rest (columns the piece's own x, y and z): it goes on the way the limb ends, its great jaw outward and a little up."""
    way = unit(LINES['arm' + s].F[-1][1] + [0.0, 0.10, 0.25])
    out = sided(s, (0.90, 0.55, 0.0))
    up = unit(out - way * (out @ way))
    return np.stack([way, up, np.cross(way, up)], 1)


CLAWS = {s: arm_frame(s) for s in 'LR'}


def claw_place(s, q):
    """A place of the claw as generated (a right-handed frame on his right, its mirror on his left), on its limb."""
    f = CLAWS[s]
    p = (np.asarray(q, float) - HOLD) * CLAW
    if s == 'L':
        p = p * [1.0, 1.0, -1.0]
    return LINES['arm' + s].P[-1] + p @ f.T


def claw_way(s, n):
    n = np.asarray(n, float) * ([1.0, 1.0, -1.0] if s == 'L' else 1.0)
    return n @ CLAWS[s].T


def weapon_axes():
    """The weapon astride his right limb a hand behind the claw: its lens the way the claw points, its box over the limb."""
    line = LINES['armR']
    along = CLAWS['R'][:, 0]
    up = unit(np.array([0.05, 1.0, 0.0]) - along * (np.array([0.05, 1.0, 0.0]) @ along))
    return line.at(0.86), np.stack([np.cross(up, along), up, along], 1)


WEAPON_AT, WEAPON_AXES = weapon_axes()


def weapon_place(q):
    return WEAPON_AT + ((np.asarray(q, float) - [0.0, SADDLE, -0.12]) * WEAPON) @ WEAPON_AXES.T


def about(axis, first, az, tilt):
    """A way `tilt` degrees off `axis`, `az` degrees round it from `first`."""
    axis = unit(axis)
    a = unit(np.asarray(first, float) - axis * (np.asarray(first, float) @ axis))
    b = np.cross(axis, a)
    z, t = np.radians(az), np.radians(tilt)
    return unit(axis * np.cos(t) + (a * np.cos(z) + b * np.sin(z)) * np.sin(t))


def turned(way, roll, near):
    """A frame (columns x, y, z) whose z goes `way`, rolled about it by `roll` degrees from where its y is nearest `near`."""
    z = unit(way)
    y = unit(np.asarray(near, float) - z * (np.asarray(near, float) @ z))
    r = np.radians(roll)
    x = np.cross(y, z)
    return np.stack([x * np.cos(r) + y * np.sin(r), -x * np.sin(r) + y * np.cos(r), z], 1)


# -- the trumpets, the flowers and the feelers: where each is rooted, and its frame

HUB = LINES['horn'].P[-1]
HUB_WAY = unit(LINES['horn'].F[-1][1] + [0.1, 0.25, 0.35])
TRUMPET_ROOT, TRUMPET_MOUTH = np.array([0.0, 0.86, -0.36]), np.array([0.0, 0.48, 0.52])  # in the piece as generated: sunk in the hub to here; its mouth's middle


def trumpet_frame(k):
    az, tilt, size, roll = TRUMPETS[k]
    way = about(HUB_WAY, (0.0, 0.0, 1.0), az, tilt)
    own = unit(TRUMPET_MOUTH - TRUMPET_ROOT)  # (the piece runs downhill to its mouth)
    out = unit(way * 0.9 + HUB_WAY * 0.1)
    f = turned(way, 0.0, HUB_WAY)
    g = turned(own, 0.0, (0.0, 1.0, 0.0))
    return f @ g.T, size, out


def trumpet_place(k, q):
    m, size, _ = trumpet_frame(k)
    return HUB + ((np.asarray(q, float) - TRUMPET_ROOT) * size) @ m.T


FLOWER_ROOT, FLOWER_BLOOM = np.array([-0.60, 0.13, -0.97]), np.array([0.05, 0.45, 0.10])


def flower_root(k):
    az = FLOWERS[k][0]
    way = about((0.0, 1.0, 0.0), (0.0, 0.0, 1.0), az, 24.0)
    return GLOBE + way * 0.40 * HEAD_SIZE * [1.0, 0.98, 0.95]


def flower_frame(k):
    az, tilt, size, roll = FLOWERS[k]
    way = about((0.0, 1.0, 0.0), (0.0, 0.0, 1.0), az, tilt)
    f = turned(way, 0.0, (0.0, 1.0, 0.0))
    own = unit(FLOWER_BLOOM - FLOWER_ROOT)
    g = turned(own, 0.0, -np.array([0.0, 0.0, 1.0]))  # (its bloom looks out, away from the globe's middle)
    return f @ np.diag([1.0, 1.0, 1.0]) @ g.T, size


def flower_place(k, q):
    m, size = flower_frame(k)
    return flower_root(k) + ((np.asarray(q, float) - FLOWER_ROOT) * size) @ m.T


def feeler_line(k):
    """A feeler at rest: from under the globe's widest part out a little and down."""
    az, long_, curl = FEELERS[k]
    a = np.radians(az)
    out, aside = np.array([np.sin(a), 0.0, np.cos(a)]), np.array([np.cos(a), 0.0, -np.sin(a)])
    p = GLOBE + out * 0.235 + [0.0, -0.150, 0.0]
    pts = [p, p + out * 0.075 + [0.0, -0.07, 0.0], p + out * 0.120 + aside * 0.5 * curl + [0.0, -0.45 * long_, 0.0],
           p + out * 0.085 + aside * curl + [0.0, -0.76 * long_, 0.0], p + out * 0.115 + aside * 1.9 * curl + [0.0, -long_, 0.0]]
    return Line(pts, [f'tendril{k}', f'tendTip{k}', f'tendEnd{k}', f'tendLast{k}'], np.cross([0.0, 1.0, 0.0], out))


FEELER_LINES = [feeler_line(k) for k in range(8)]
FEELER_THICK = (0.034, 0.012)


def skirt_at(k, r):
    a = np.radians(45.0 * k)
    return np.array([np.sin(a) * r, 0.0, np.cos(a) * r])


def bones(sk):
    sk.bone('root', None, (0.0, 0.0, 0.0), (0.0, 0.1, 0.0))
    for name, line in LINES.items():
        up = {'cone': 'root'}.get(name, 'apex')
        for k, b in enumerate(line.bones):
            at = line.at(line.u[k])
            on = line.at(line.u[k + 1]) if k + 1 < len(line.bones) else at + 0.12 * line.F[-1][1]
            sk.bone(b, up, at, on)
            up = b
    for k, n in enumerate(SKIRTS):
        sk.bone(n, 'base', skirt_at(k, 0.52) + [0.0, 0.16, 0.0], skirt_at(k, 1.05) + [0.0, 0.03, 0.0])
    for s in 'LR':
        for j, h in HINGE.items():
            tip = np.array([0.55, 0.62, 0.0]) if j == 'A' else np.array([0.52, 0.44, 0.0])
            sk.bone(f'pincer{j}{s}', 'wrist' + s, claw_place(s, h), claw_place(s, tip))
    sk.bone('weapon', LINES['armR'].bones[-2], weapon_place([0.0, SADDLE, -0.12]), weapon_place([0.0, 0.45, 0.55]))
    for k in range(4):
        sk.bone(f'trumpet{k}', 'hornHub', trumpet_place(k, TRUMPET_ROOT), trumpet_place(k, [0.0, 0.70, 0.05]))
        sk.bone(f'bell{k}', f'trumpet{k}', trumpet_place(k, [0.0, 0.70, 0.05]), trumpet_place(k, TRUMPET_MOUTH))
    for k in range(4):
        mid = [-0.17, 0.27, -0.45]
        sk.bone(f'flower{k}', 'headGlobe', flower_place(k, FLOWER_ROOT), flower_place(k, mid))
        sk.bone(f'bloom{k}', f'flower{k}', flower_place(k, mid), flower_place(k, FLOWER_BLOOM))
    for line in FEELER_LINES:
        up = 'headGlobe'
        for k, b in enumerate(line.bones[:-1]):
            sk.bone(b, up, line.at(line.u[k]), line.at(line.u[k + 1]))
            up = b
    return creased(sk)


def creased(sk):
    """Which skins lie against each other because of what this body is (`kin`: the self-hit gate does not call their creases faults). A member
    "contracted almost to nothing" has its rings drawn into each other, as a snail's horn has, and so has the cone when it empties; each
    member's root is let into the cone's top, one skin with it; the weapon's frame bites into the limb it is clamped on; and the four
    trumpets are one bunch."""
    for name, line in LINES.items():
        for a, b in zip(line.bones, line.bones[2:]):
            sk.kin[a] |= {b}
    for name in THICK:
        for b in LINES[name].bones[:3]:
            sk.kin[b] |= {'apex', 'coneHi'}
    for n in SKIRTS:
        sk.kin[n] |= {'coneLo', 'coneMid'}
    sk.kin['weapon'] |= {'armR2', 'armR3', 'wristR'}
    for k in range(4):
        sk.kin[f'bell{k}'] |= {'hornHub', 'horn3'}
        sk.kin[f'bloom{k}'] |= {'headGlobe'}
    return sk
