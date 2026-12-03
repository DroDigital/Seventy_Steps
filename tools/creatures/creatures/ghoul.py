"""
The ghoul (Pickman's Model): its skeleton and its clay. The sheet is in docs/CREATURE_MODELS.md; the numbers here are read off
its painted frames (64 px to 2.2 m: the ears' tips 1.72 m up, 1.10 m across the shoulders, the hands planted 1.7 m apart) and
the tale's words: a forward slumping body with a vaguely canine cast, a dog face with pointed ears and a flat nose, scaly
claws, a mould-caked body, half-hooved feet. Its left is +x; it faces +z; metres.

The rest pose is its crouch opened a little, limbs clear of the body, so the skin has both ways to bend.
"""

from __future__ import annotations

import numpy as np

import jointed
from rig import Skeleton
from sdf import Clay

ID = 'ghoul'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.87, 0.484  # data/bodies.ts: hunched, scale 2.2
TRIS = (3000, 1500, 700)
EXTRA_TRIS = 60  # of the first level's: the crest and the rags, made by hand (extras)
PAGE = 256
SKINS = ['base', 'eldritch']
DENSITY = {'head': 1.5, 'jaw': 1.4, 'earL': 1.3, 'earR': 1.3, 'handL': 1.2, 'handR': 1.2}  # texels to the metre, x the body's: where it is looked at

# joints, left side (+x)
HIPS = (0.0, 0.80, -0.24)
SPINE = (0.0, 0.98, -0.12)
CHEST = (0.0, 1.17, 0.06)
NECK = (0.0, 1.30, 0.22)
HEAD = (0.0, 1.30, 0.36)
JAW = (0.0, 1.20, 0.42)
MUZZLE = (0.0, 0.98, 0.72)
EAR = (0.135, 1.43, 0.37)
EAR_TIP = (0.235, 1.725, 0.33)
CLAV = (0.14, 1.26, 0.14)
SHOULDER = (0.45, 1.27, 0.10)
ELBOW = (0.635, 0.76, 0.05)
WRIST = (0.685, 0.27, 0.27)
PALM = (0.695, 0.135, 0.36)
KNUCKLE = (0.70, 0.13, 0.42)
THIGH = (0.18, 0.78, -0.26)
KNEE = (0.295, 0.48, 0.07)
HOCK = (0.275, 0.275, -0.31)
FETLOCK = (0.28, 0.09, -0.13)
TOE = (0.28, 0.0, 0.02)


def _finger(dx, dz):
    """A finger from the palm along (dx, dz): its knuckle, its bend, its claw's tip on the ground."""
    n = (dx * dx + dz * dz) ** 0.5
    dx, dz = dx / n, dz / n
    return ((PALM[0] + dx * 0.10, 0.135, PALM[2] + dz * 0.10), (PALM[0] + dx * 0.215, 0.09, PALM[2] + dz * 0.215), (PALM[0] + dx * 0.335, 0.014, PALM[2] + dz * 0.335))


# a finger: its knuckle, its bend, its claw's tip (the left hand; the thumb turns in)
FINGERS = {'f1': _finger(0.85, 0.52), 'f2': _finger(0.45, 0.89), 'f3': _finger(-0.02, 1.0), 'th': _finger(-0.80, 0.60)}
RAGS = {  # a strip of rag: where it hangs from, its middle, its end
    'ragA': ((0.07, 1.00, 0.40), (0.08, 0.84, 0.42), (0.085, 0.68, 0.41)),
    'ragB': ((-0.11, 0.88, 0.34), (-0.12, 0.74, 0.35), (-0.125, 0.61, 0.34)),
}


def mx(p):
    return (-p[0], p[1], p[2])


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', HIPS, SPINE)
    sk.bone('spine', 'hips', SPINE, CHEST)
    sk.bone('chest', 'spine', CHEST, NECK)
    sk.bone('neck', 'chest', NECK, HEAD)
    sk.bone('head', 'neck', HEAD, MUZZLE)
    sk.bone('jaw', 'head', JAW, (0.0, 0.93, 0.60))
    for side, f in (('L', lambda p: p), ('R', mx)):
        sk.bone('ear' + side, 'head', f(EAR), f(EAR_TIP))
        sk.bone('clav' + side, 'chest', f(CLAV), f(SHOULDER), kin=('neck',))
        sk.bone('arm' + side, 'clav' + side, f(SHOULDER), f(ELBOW), kin=('chest',))
        sk.bone('fore' + side, 'arm' + side, f(ELBOW), f(WRIST))
        sk.bone('hand' + side, 'fore' + side, f(WRIST), f(KNUCKLE))
        for name, (a, b, c) in FINGERS.items():
            sk.bone(name + side, 'hand' + side, f(a), f(c))
        sk.bone('thigh' + side, 'hips', f(THIGH), f(KNEE), kin=('spine',))
        sk.bone('shin' + side, 'thigh' + side, f(KNEE), f(HOCK))
        sk.bone('hock' + side, 'shin' + side, f(HOCK), f(FETLOCK))
        sk.bone('hoof' + side, 'hock' + side, f(FETLOCK), f(TOE))
    for name, (a, b, c) in RAGS.items():
        parent = 'chest' if name == 'ragA' else 'spine'
        sk.bone(name, parent, a, b)
        sk.bone(name + '2', name, b, c)
    return sk


def _side() -> Clay:
    """The left side's clay: the right is this mirrored, then made unlike it."""
    c = Clay()
    # shoulder girdle and arm: the great arms of a thing that walks on its knuckles
    c.ball('clavL', (0.26, 1.30, 0.07), (0.21, 0.15, 0.19), k=0.07)
    c.ball('armL', (0.46, 1.25, 0.09), 0.185, k=0.06)
    c.cone('armL', SHOULDER, ELBOW, 0.165, 0.13, k=0.035)
    c.ball('armL', (0.555, 1.00, 0.04), (0.115, 0.18, 0.13), k=0.035)  # the upper arm's bulk, behind
    c.cone('foreL', ELBOW, WRIST, 0.132, 0.108, k=0.035)
    c.ball('foreL', (0.655, 0.60, 0.11), (0.115, 0.17, 0.125), k=0.035)
    c.ball('foreL', ELBOW, 0.118, k=0.025)  # the elbow's knob
    c.ball('handL', (0.695, 0.165, 0.345), (0.125, 0.075, 0.115), k=0.03)
    for name, (a, b, tip) in FINGERS.items():
        thick = 0.046 if name != 'th' else 0.042
        c.cone(name + 'L', a, b, thick, 0.036, k=0.012)
        c.cone(name + 'L', b, tip, 0.036, 0.009, k=0.006)  # the claw, hooked down to the ground
        c.ball(name + 'L', b, 0.042, k=0.008)  # a knuckle
    # hip and the bent leg of a thing half hooved
    c.ball('thighL', (0.125, 0.80, -0.36), (0.15, 0.155, 0.15), k=0.06)  # the rump
    c.cone('thighL', THIGH, KNEE, 0.178, 0.125, k=0.04)
    c.ball('thighL', (0.26, 0.63, -0.06), (0.135, 0.18, 0.15), k=0.035)
    c.ball('shinL', KNEE, 0.118, k=0.025)
    c.cone('shinL', KNEE, HOCK, 0.108, 0.07, k=0.025)
    c.ball('shinL', (0.29, 0.40, -0.11), (0.078, 0.11, 0.095), k=0.025)  # the calf
    c.ball('hockL', HOCK, 0.066, k=0.015)
    c.cone('hockL', HOCK, FETLOCK, 0.062, 0.066, k=0.015)
    c.cone('hoofL', FETLOCK, (0.28, 0.04, -0.03), 0.064, 0.08, k=0.015, squash=(1.0, 0.75), across=(1, 0, 0))
    c.ball('hoofL', (0.28, 0.046, -0.005), (0.084, 0.04, 0.10), k=0.012)
    # ear: a long pointed leaf, thin
    c.cone('earL', EAR, EAR_TIP, 0.105, 0.016, k=0.012, squash=(1.0, 0.3), across=(1, 0, 0.5))
    # the face's side: a brow, a cheek, a jowl
    c.ball('head', (0.085, 1.385, 0.50), (0.09, 0.045, 0.07), k=0.025)
    c.ball('head', (0.145, 1.28, 0.42), (0.085, 0.11, 0.115), k=0.035)
    c.ball('head', (0.075, 1.165, 0.56), (0.06, 0.07, 0.085), k=0.03)  # the lip's flew, hanging
    c.ball('jaw', (0.07, 1.13, 0.47), (0.05, 0.055, 0.09), k=0.02)
    return c


def clay() -> Clay:
    c = Clay()
    # the trunk: a lean belly under a great ribcage and a hump of shoulder
    c.ball('hips', (0.0, 0.82, -0.26), (0.275, 0.195, 0.225), k=0.06)
    c.cone('spine', (0.0, 0.87, -0.19), (0.0, 1.03, -0.04), 0.235, 0.275, k=0.06, squash=(1.0, 0.86), across=(1, 0, 0))
    c.ball('chest', (0.0, 1.15, 0.07), (0.395, 0.285, 0.32), rot=_pitch(-28), k=0.06)
    c.ball('chest', (0.0, 1.385, -0.03), (0.36, 0.18, 0.27), rot=_pitch(-20), k=0.07)  # the hump
    c.ball('chest', (0.0, 1.02, 0.27), (0.20, 0.14, 0.11), rot=_pitch(-35), k=0.05)  # the breastbone's keel
    c.cone('neck', (0.0, 1.29, 0.15), (0.0, 1.31, 0.33), 0.185, 0.165, k=0.05)
    c.ball('neck', (0.0, 1.43, 0.12), (0.16, 0.09, 0.16), k=0.05)  # the nape, into the hump
    # the head: a dog's skull, a long muzzle carried low, a flat nose
    c.ball('head', (0.0, 1.335, 0.39), (0.195, 0.165, 0.19), k=0.035)
    c.cone('head', (0.0, 1.27, 0.49), (0.0, 1.055, 0.685), 0.14, 0.08, k=0.04, squash=(1.0, 0.76), across=(1, 0, 0))
    c.ball('head', (0.0, 1.035, 0.715), (0.07, 0.045, 0.04), k=0.012)  # the flat nose
    c.cone('jaw', (0.0, 1.17, 0.43), (0.0, 0.93, 0.60), 0.082, 0.045, k=0.015, squash=(1.0, 0.56), across=(1, 0, 0))
    left = _side()
    right = left.mirrored()
    c.extend(left).extend(right)
    # unlike sides: the right shoulder carried lower and heavier, the left ear torn short, a growth on the left of the hump
    c.ball('clavR', (-0.33, 1.225, 0.02), (0.18, 0.12, 0.16), k=0.06)
    c.ball('chest', (0.14, 1.495, -0.08), (0.09, 0.06, 0.085), k=0.035)
    c.ball('earL', (0.265, 1.70, 0.335), 0.08, k=0.004, cut=True)  # its tip bitten away
    c.ball('earL', (0.12, 1.60, 0.35), 0.036, k=0.003, cut=True)  # and a notch
    # sockets for the eyes, the nostrils, the cleft of each hoof
    for s in (1, -1):
        c.ball('head', (0.092 * s, 1.335, 0.56), 0.038, k=0.006, cut=True)
        c.ball('head', (0.03 * s, 1.05, 0.75), 0.015, k=0.003, cut=True)
        c.cone('hoof' + ('L' if s > 0 else 'R'), (0.28 * s, 0.06, 0.07), (0.28 * s, -0.02, 0.10), 0.016, 0.024, k=0.004, cut=True)
    return c


def _pitch(deg):
    a = np.radians(deg)
    return np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.092, 1.335, 0.545)),
    'eyeR': ('head', (-0.092, 1.335, 0.545)),
    'muzzle': ('head', (0.0, 1.03, 0.75)),
    'mouth': ('jaw', (0.0, 1.05, 0.58)),
    'palmL': ('handL', (0.695, 0.0, 0.36)),
    'palmR': ('handR', (-0.695, 0.0, 0.36)),
    'hoofL': ('hoofL', (0.28, 0.0, -0.01)),
    'hoofR': ('hoofR', (-0.28, 0.0, -0.01)),
    'brow': ('head', (0.0, 1.43, 0.52)),  # where the third eye opens (the eldritch skin)
}

STRIKES = {'ghoul_snap': ('muzzle',), 'ghoul_rake': ('palmR', 'palmL'), 'ghoul_worry': ('palmR',), 'ghoul_worry_2': ('palmR',), 'ghoul_worry_3': ('muzzle',),
           'ghoul_bound': ('muzzle',)}  # what delivers each blow: one of them inside the game's hit sphere on every active frame, as the sphere goes round its arc (check.py)
LOOSES = {'ghoul_bone': 'palmR'}  # what a thing thrown leaves: that anchor is where the simulation looses its bolt, on the frame it does (check.py)

# The moves of the simulation it has no clip of its own for yet, and whose clip each plays meanwhile (Phase 2 makes them): none is
# borrowed in silence. build.py refuses a move that is neither keyed nor named here; check.py and the proof list them.
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {  # what the game reads: a part's bones (a capsule is made about each from its clay). A part hangs from its parent by the joint at its first bone's head:
    # that joint is where it is severed (the charts' seams lie there too), so each limb is parted where a blade would part it
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'earL': ['earL'], 'earR': ['earR'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'f1L', 'f2L', 'f3L', 'thL'], 'handR': ['handR', 'f1R', 'f2R', 'f3R', 'thR'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL', 'hockL', 'hoofL'], 'shinR': ['shinR', 'hockR', 'hoofR'],
    'rags': ['ragA', 'ragA2', 'ragB', 'ragB2'],
}

# Where it comes apart (docs/CREATURE_MODELS.md §11): 'kill' a part a killing cut may take with all that hangs from it; 'any' a part no blow of
# its own uses, which may come off in the fight (an ear). Its cloth is never cut loose, and its hips are what the rest is cut from.
SEVER = {'chest': 'kill', 'head': 'kill', 'jaw': 'kill', 'earL': 'any', 'earR': 'any', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill',
         'handL': 'kill', 'handR': 'kill', 'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill'}

CHAINS = [  # what never rests: each a run of bones, how stiffly it follows, how it is damped, how heavy it hangs, its idle sway (degrees, cycles a second)
    {'bones': ['ragA', 'ragA2'], 'stiff': 38.0, 'damp': 5.0, 'weight': 1.0, 'sway': [5.0, 0.31]},
    {'bones': ['ragB', 'ragB2'], 'stiff': 30.0, 'damp': 4.2, 'weight': 1.0, 'sway': [6.5, 0.23]},
    {'bones': ['earL'], 'stiff': 160.0, 'damp': 11.0, 'weight': 0.0, 'sway': [2.0, 0.9]},
    {'bones': ['earR'], 'stiff': 150.0, 'damp': 10.0, 'weight': 0.0, 'sway': [2.6, 0.71]},
    {'bones': ['jaw'], 'stiff': 90.0, 'damp': 7.0, 'weight': 0.35, 'sway': [1.6, 1.7]},
]


_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('clav' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'hock' + s, 'hoof' + s) for s in 'LR'},
            digits={s: [n + s for n in FINGERS] for s in 'LR'}, free=['jaw', 'earL', 'earR'])
    return _LIMBS[id(sk)]


CARRY = {'hips': (0.0, -0.045, 0.02), 'chest': (5.0, 0.0, 0.0), 'neck': (-4.0, 0.0, 0.0), 'jaw': (2.0, 0.0, 0.0)}  # how it carries itself: a little deeper than it was modelled, so its arms have give


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def _strip(points, width, bones, taper=0.55, lift=(0.0, 0.0, 0.012)):
    """A two-sided strip of cloth down `points` (its knot, its middle, its end), `width` across, each row riding the bone named for it."""
    rows = []
    for i, p in enumerate(points):
        w = width * (1.0 if i < len(points) - 1 else taper) / 2
        rows.append((np.asarray(p) + lift + [-w, 0, 0], np.asarray(p) + lift + [w, 0, 0]))
    pts = np.array([q for row in rows for q in row])
    names = [bones[i] for i in range(len(rows)) for _ in range(2)]
    tris = []
    for i in range(len(rows) - 1):
        a, b, c, d = 2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 3
        tris += [(a, c, b), (b, c, d)]
    tris = np.array(tris)
    back = tris[:, ::-1] + len(pts)  # its other face, on points of its own so each side takes its own light
    return {'points': np.concatenate([pts, pts - np.asarray(lift) * 0.5]), 'tris': np.concatenate([tris, back]), 'bones': names + names}


def extras(sk, body_p, body_t):
    """What is added by hand to the finished body: the ragged ridge of bristle down the spine, and two strips of a grave's cloth."""
    out = [_strip(RAGS['ragA'], 0.085, ['ragA', 'ragA2', 'ragA2']), _strip(RAGS['ragB'], 0.07, ['ragB', 'ragB2', 'ragB2'])]
    # the crest: a saw-edged fin on the body's own middle line, from the nape over the hump to the loins
    mid = body_p[np.abs(body_p[:, 0]) < 0.07]
    stations = np.linspace(0.24, -0.44, 12)
    base = []
    for z in stations:
        near = mid[np.abs(mid[:, 2] - z) < 0.05]
        base.append((0.0, float(near[:, 1].max()) - 0.012, z))
    base = np.array(base)
    heights = [0.035, 0.055, 0.045, 0.065, 0.05, 0.035, 0.045, 0.03, 0.035, 0.022, 0.025]
    pts, tris = [tuple(b) for b in base], []
    for i, h in enumerate(heights):
        a, b = base[i], base[i + 1]
        along = b - a
        up = np.cross([1.0, 0, 0], along)
        up = up / np.linalg.norm(up) * (1 if np.cross([1.0, 0, 0], along)[1] > 0 else -1)
        tip = a + along * 0.62 + up * h
        pts.append(tuple(tip))
        tris.append((i, i + 1, len(pts) - 1))
    pts, tris = np.array(pts), np.array(tris)
    out.append({'points': np.concatenate([pts + [0.003, 0, 0], pts - [0.003, 0, 0]]), 'tris': np.concatenate([tris, tris[:, ::-1] + len(pts)]), 'bones': [None] * (2 * len(pts))})
    return out


def clips(sk):
    import ghoul_clips
    import sys
    return ghoul_clips.clips(sk, sys.modules[__name__])
