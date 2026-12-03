"""
The moon-bog wraith ("The Moon-Bog", 1926): a bodiless form (docs/CREATURE_MODELS.md, "The formats": `form`). No mesh: a
skeleton posed by the same clips as every model, and in place of a skin its layers, each a ribbon of rows hung from its bones and
from chains that never rest (formkit.py). The sheet is docs/creature_models/moon_bog_wraith.md.

The tale's words choose the body: "strange airy beings in white, half-indeterminate in nature, but suggesting pale wistful naiads
from the haunted fountains of the bog"; "Half gliding, half floating in the air, the white-clad bog-wraiths"; "Their waving
translucent arms ... beckoned in uncanny rhythm". So a pale woman's shape made of hanging veils that thin to nothing before they
reach the ground (it floats), long hair and a veil in place of the painted hood, a cold light only where a face would be, and arms
the plainest of it. Its left is +x; it faces +z; metres. 1.98 m capsule (data/bodies.ts: spectre, scale 2.2).
"""

from __future__ import annotations

import numpy as np

from formkit import Ribbon, ellipse_at, panel_rows, path_rows, stations
from rig import Skeleton, euler

ID = 'moon_bog_wraith'
PLAN = 'form'
HEIGHT, RADIUS = 1.98, 0.484
PAGE = 128
SKINS = ['base']

HIPS = (0.0, 0.98, 0.0)
SPINE = (0.0, 1.15, 0.0)
CHEST = (0.0, 1.32, 0.0)
NECK = (0.0, 1.52, 0.01)
HEAD = (0.0, 1.62, 0.015)
SHOULDER = (0.165, 1.455, 0.0)
ELBOW = (0.365, 1.285, 0.045)
WRIST = (0.545, 1.125, 0.10)
TIP = (0.625, 1.06, 0.125)

# the gown's cross-section by height: (y, half its breadth across x, half its depth along z); it flares from the waist as it falls
RINGS = [(1.47, 0.19, 0.10), (1.30, 0.155, 0.11), (1.10, 0.14, 0.10), (0.95, 0.17, 0.13), (0.62, 0.28, 0.24), (0.32, 0.40, 0.36), (0.10, 0.48, 0.44)]
# the gown's panels: (the angle of its middle from ahead toward its left, where its top begins, where its tip ends): ragged, nowhere mirrored
PANELS = [(0, 1.47, 0.16), (45, 1.40, 0.22), (90, 1.29, 0.13), (135, 1.40, 0.25), (180, 1.47, 0.12), (225, 1.40, 0.19), (270, 1.29, 0.27), (315, 1.40, 0.15)]
SHARE = 0.88  # of its eighth of the round each panel covers: the rest is gap, so no two panels meet (0.78 at the block-out read as strips)
SKIRT_AT = (0.95, 0.62, 0.32)  # the joints of each panel's chain, by height


def mx(p):
    return (-p[0], p[1], p[2])


def skirt_joint(angle, y, j=None):
    return ellipse_at(RINGS, y, np.radians(angle)) * (0.92 if j == 0 else 1.0)


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', HIPS, SPINE)
    sk.bone('spine', 'hips', SPINE, CHEST)
    sk.bone('chest', 'spine', CHEST, NECK)
    sk.bone('neck', 'chest', NECK, HEAD)
    sk.bone('head', 'neck', HEAD, (0.0, 1.88, 0.02))
    for side, f in (('L', lambda p: p), ('R', mx)):
        sk.bone('arm' + side, 'chest', f(SHOULDER), f(ELBOW))
        sk.bone('fore' + side, 'arm' + side, f(ELBOW), f(WRIST))
        sk.bone('hand' + side, 'fore' + side, f(WRIST), f(TIP))
        sk.bone('sleeve' + side, 'fore' + side, f((0.43, 1.20, 0.07)), f((0.48, 0.92, 0.09)))
    for k, (angle, _, _) in enumerate(PANELS):
        parent = 'hips'
        for j, y in enumerate(SKIRT_AT):
            name = f'skirt{k}{"abc"[j]}'
            sk.bone(name, parent, skirt_joint(angle, y, j))
            parent = name
    return sk


ANCHORS = {  # a named point on a bone, in the rest pose
    'face': ('head', (0.0, 1.70, 0.085)),  # where a face would be: the piping and the beckoning leave from it
    'palmL': ('handL', (0.60, 1.08, 0.12)),
    'palmR': ('handR', (-0.60, 1.08, 0.12)),
}

STRIKES = {'wraith_drown': ('palmR', 'palmL')}  # what delivers the drowning: a hand inside the game's hit sphere on every active frame (check.py)
LOOSES = {}  # it throws nothing

# Moves with no clip of their own, and whose clip each plays (none in silence): the simulation's evade plays the gaits (modelPlayer.ts), and a
# guard broken or a parry are its stagger.
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {  # what the game reads: what performs its blows (data/foeMoves*.ts `by`) and what a blade passes through
    'veil': ['hips', 'spine', 'chest'] + [f'skirt{k}{c}' for k in range(len(PANELS)) for c in 'abc'],
    'head': ['neck', 'head'],
    'armL': ['armL', 'foreL', 'handL', 'sleeveL'],
    'armR': ['armR', 'foreR', 'handR', 'sleeveR'],
}
# The layers beside its ribbons (formbuild.py writes them into the file; src/data/formTuning.ts holds how strong each is in the game):
# its light where a face would be and at its fingertips, the mist its hems shed, and what of it shimmers.
FORM = {
    'light': [{'anchor': 'face', 'colour': '#2BFFA0', 'size': 0.6}, {'anchor': 'palmL', 'colour': '#2BFFA0', 'size': 0.45},
              {'anchor': 'palmR', 'colour': '#2BFFA0', 'size': 0.45}],
    'matter': {'kind': 'mist', 'from': [f'gown{k}' for k in range(len(PANELS))] + ['sleeveL', 'sleeveR'], 'at': 'tip'},
    'distortion': {'kind': 'shimmer', 'parts': ['veil', 'armL', 'armR', 'head']},
}
JOINED = [('armL', 'sleeveL'), ('armR', 'sleeveR')]  # a sleeve is sewn along its forearm: the two meet along that seam by design (formhit.py)
SEVER = {}  # nothing is severed: steel goes through it (its field note); a blade parts its veils and they close again (formViews)

CHAINS = [  # what never rests: each panel's chain and the sleeves (stiffness, damping, weight, idle sway: degrees, cycles a second)
    *({'bones': [f'skirt{k}{c}' for c in 'bc'], 'stiff': 26.0, 'damp': 7.0, 'weight': 0.25, 'sway': [2.0, 0.31]} for k in range(len(PANELS))),
    {'bones': ['sleeveL'], 'stiff': 34.0, 'damp': 4.5, 'weight': 0.3, 'sway': [4.0, 0.41]},
    {'bones': ['sleeveR'], 'stiff': 32.0, 'damp': 4.2, 'weight': 0.3, 'sway': [4.0, 0.37]},
]


def capsules(sk):
    """A capsule about each bone (the overlay draws them; a part's chain swings toward its far end): bone, two ends, a radius."""
    out = {'hips': ((0, 0.70, 0), (0, 1.10, 0), 0.24), 'spine': ((0, 1.10, 0), (0, 1.30, 0), 0.15), 'chest': ((0, 1.30, 0), (0, 1.47, 0), 0.16),
           'neck': ((0, 1.50, 0.01), (0, 1.58, 0.01), 0.06), 'head': ((0, 1.66, 0.01), (0, 1.80, 0.0), 0.10)}
    for side, f in (('L', lambda p: p), ('R', mx)):
        out['arm' + side] = (f(SHOULDER), f(ELBOW), 0.05)
        out['fore' + side] = (f(ELBOW), f(WRIST), 0.045)
        out['hand' + side] = (f(WRIST), f(TIP), 0.04)
        out['sleeve' + side] = (f((0.43, 1.20, 0.07)), f((0.48, 0.92, 0.09)), 0.08)
    for k, (angle, _, tip) in enumerate(PANELS):
        ends = [skirt_joint(angle, y, j) for j, y in enumerate(SKIRT_AT)] + [ellipse_at(RINGS, tip, np.radians(angle))]
        for j in range(3):
            out[f'skirt{k}{"abc"[j]}'] = (tuple(ends[j]), tuple(ends[j + 1]), 0.10)
    return out


def ribbons(sk) -> list[Ribbon]:
    """Its layers of ribbon: the gown's eight panels, the veil over its head and down its back, the hair beside the face, the arms, the
    sleeves, and the light where a face would be. Each row's two ends ride their bones (formkit.py)."""
    out = []
    for k, (angle, top, tip) in enumerate(PANELS):
        out.append(Ribbon(f'gown{k}', 'veil', panel_rows(RINGS, np.radians(angle), SHARE * np.pi / 8, top, tip, gown_skin, rows=15, veil=(0.86, 0.7, 0.0), seed=k, point=0.2)))
    crown = [(0.0, 1.80, 0.088), (0.0, 1.865, 0.055), (0.0, 1.885, 0.0), (0.0, 1.85, -0.07), (0.0, 1.76, -0.115), (0.0, 1.64, -0.13),
             (0.0, 1.52, -0.145), (0.0, 1.40, -0.165), (0.0, 1.30, -0.185), (0.0, 1.20, -0.20)]
    out.append(Ribbon('crown', 'head', path_rows(crown, [0.15, 0.18, 0.19, 0.19, 0.19, 0.19, 0.22, 0.25, 0.25, 0.18], across=(1, 0, 0),
                                                  skin=_crown, veil=(0.82, 0.62, 0.0), seed=11)))
    for side, s in (('L', 1), ('R', -1)):
        beside = [(s * 0.108, 1.80, 0.04), (s * 0.115, 1.72, 0.045), (s * 0.118, 1.64, 0.04), (s * 0.12, 1.56, 0.05), (s * 0.125, 1.48, 0.09)]  # the hood's sides, outside its crown
        out.append(Ribbon('lock' + side, 'head', path_rows(beside, [0.10, 0.12, 0.12, 0.10, 0.05], across=(s * 0.12, 0, -1.0),
                                                            skin=lambda p: {'head': 1.0} if p[1] > 1.60 else {'head': 0.5, 'neck': 0.5}, veil=(0.8, 0.6, 0.15), seed=12 + s)))
        f = (lambda p: p) if s > 0 else mx
        arm = [f(SHOULDER), f((0.265, 1.37, 0.022)), f(ELBOW), f((0.455, 1.205, 0.072)), f(WRIST), f((0.59, 1.09, 0.115)), f(TIP)]
        bones = ['arm' + side, 'arm' + side, ('arm' + side, 'fore' + side), 'fore' + side, ('fore' + side, 'hand' + side), 'hand' + side, 'hand' + side]
        out.append(Ribbon('arm' + side, 'arm' + side, path_rows(arm, [0.075, 0.07, 0.06, 0.055, 0.05, 0.06, 0.02], across=(0, 0.7, 0.7),
                                                                 skin=_by(arm, bones), veil=(0.9, 0.9, 0.6), seed=20 + s), glow=0.25))
        sleeve = [f((0.30, 1.345, 0.03)), f((0.385, 1.262, 0.052)), f((0.45, 1.205, 0.07)), f((0.515, 1.15, 0.09)), f(WRIST)]  # from mid upper arm (look pass 1)
        out.append(Ribbon('sleeve' + side, 'arm' + side, _sleeve_rows(sleeve, side, s), light=False))
    out.append(Ribbon('face', 'head', path_rows([(0.0, 1.775, 0.078), (0.0, 1.70, 0.083), (0.0, 1.625, 0.075)], [0.105, 0.11, 0.07], across=(1, 0, 0),
                                                skin=lambda p: {'head': 1.0}, veil=(0.9, 0.9, 0.9), seed=30), light=True))
    return out


TRUNK = stations([(1.32, 'chest'), (1.15, 'spine'), (0.99, 'hips')])


def gown_skin(y, angle):
    """A point of the gown: above the panels' first joint it rides the trunk; below, each joint's height is shared between the two
    panels' chains whose middles it lies between, by its angle round the body, so neighbours' facing edges move as one."""
    a = (np.degrees(angle) % 360) / (360 / len(PANELS))
    k0 = int(np.floor(a)) % len(PANELS)
    k1, t = (k0 + 1) % len(PANELS), a - np.floor(a)
    out = {}
    for bone, w in stations([(0.99, 'hips')] + [(y_, 'abc'[j]) for j, y_ in enumerate(SKIRT_AT)])(y).items():
        if bone == 'hips':
            for b, v in TRUNK(y).items():
                out[b] = out.get(b, 0.0) + w * v
        else:
            for k, v in ((k0, 1.0 - t), (k1, t)):
                if v > 1e-3:
                    out[f'skirt{k}{bone}'] = out.get(f'skirt{k}{bone}', 0.0) + w * v
    return out


def _crown(p):
    """The veil over its head rides the head; down its back it is held to the trunk as the gown is, so the two keep their distance."""
    y = p[1]
    if y >= 1.62:
        return {'head': 1.0}
    if y >= 1.50:
        t = (1.62 - y) / 0.12
        return {'head': 1.0 - t, 'neck': t}
    return TRUNK(y)


def _by(points, bones):
    """Each point of a path to its bone, or shared half and half between two."""
    table = {tuple(np.round(p, 5)): b for p, b in zip(points, bones)}

    def skin(p):
        b = table[tuple(np.round(p, 5))]
        return {b[0]: 0.5, b[1]: 0.5} if isinstance(b, tuple) else {b: 1.0}
    return skin


def _sleeve_rows(top, side, s):
    """A sleeve: its upper edge along the forearm's underside, its lower edge hanging, deeper toward the wrist, on the sleeve's own bone."""
    rows = []
    depths = [0.06, 0.13, 0.21, 0.29, 0.34]
    for i, p in enumerate(top):
        p = np.asarray(p, float)
        hang = p + np.array([s * 0.03, -depths[i], 0.01])
        along = i / (len(top) - 1)
        upper = {'arm' + side: 1.0} if i == 0 else {'fore' + side: 1.0}  # its first row on the upper arm, the rest on the forearm
        low = {'arm' + side: 0.5, 'sleeve' + side: 0.5} if i == 0 else {'sleeve' + side: 0.85, 'fore' + side: 0.15}
        rows.append(((p, upper, 0.9, along), (hang, low, 0.55, along)))  # (look pass 3: at 0.3 its hang was smoke)
    return rows


# A clip's channels are each bone's own turn (pitch, yaw, roll: degrees, the game's 'YXZ') and the float, the hips' offset from rest.
CARRY = {'chest': (-3.0, 0.0, 0.0), 'head': (4.0, 0.0, 0.0)}  # it carries its head a little bowed and its breast a little lifted: wistful


def solve(sk, ch):
    rot, pos = {}, {}
    for name in sk.names:
        v = ch.v(name) + np.asarray(CARRY.get(name, (0.0, 0.0, 0.0)))
        if np.any(v):
            rot[name] = euler(*v)
    if 'float' in ch:
        pos['hips'] = ch.v('float')
    return rot, pos, []


def clips(sk):
    import sys
    import moon_bog_wraith_clips
    return moon_bog_wraith_clips.clips(sk, sys.modules[__name__])
