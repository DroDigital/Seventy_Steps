"""
The Exham troglodyte ("The Rats in the Walls"): its skeleton, its clay and what the game reads of its body. The sheet is
docs/creature_models/exham_troglodyte.md. Its body is the tale's: one of "the quadruped things" of the priory's pens, "in every case
definitely human", of a line that had "descended as quadrupeds through the last twenty or more generations": a man's body carried as a
beast's, on its knuckles and its flat feet. And the herd's beast, "evidently fattened on the coarse vegetables", one of the "fungous,
flabby beasts" Delapore dreamed of: heavy and soft, its belly hanging, its flesh pale and mottled with what grows in the dark, its
"flabby features" slack. The painted frames' pallor, bald head and large ears fill in what the tale leaves unsaid; their gaunt
standing body does not bind it, nor their hide loincloth, which a beast of the pens is not given (2026-12-04). Nothing explicit is modelled on the bare body.

A plantigrade biped (biped.py) whose rest pose is already on all fours: the trunk carried level, the long arms hanging straight down to
the ground before it, the head held up on a short neck, the legs bent under the rump with the feet flat behind. So its arms' rest is
the way they bear, and a blow that lifts them turns them from it by a right angle, never round the far side (jointed.py). Its left is
+x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from sdf import Clay

ID = 'exham_troglodyte'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.53, 0.396  # data/bodies.ts: hunched, scale 1.8
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles, 2026-12-05)
PAGE = 256
SKINS = ['base']  # (it has no eldritch variant: no `eldritchVariant` in its row, no frames of one)
SEAMS = {'chest': (0, -1, 0), 'hips': (0, -1, 0), 'armL': (-1, 0, 0), 'armR': (1, 0, 0), 'foreL': (-1, 0, 0), 'foreR': (1, 0, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}  # its tubes opened underneath and on the inner limbs
DENSITY = {'head': 1.6, 'jaw': 1.5, 'handL': 1.2, 'handR': 1.2, 'f1L': 1.15, 'f1R': 1.15, 'f2L': 1.15, 'f2R': 1.15, 'thL': 1.15, 'thR': 1.15}

J = anatomy.digits({  # its joints at rest, the left side's: a squat, heavy man of about 1.6 m, on all fours
    'hips': (0.0, 0.76, -0.3), 'spine': (0.0, 0.79, -0.14), 'chest': (0.0, 0.8, 0.01), 'neck': (0.0, 0.82, 0.17),
    'head': (0.0, 0.92, 0.27), 'crown': (0.0, 1.1, 0.265), 'jaw': (0.0, 0.933, 0.302), 'chin': (0.0, 0.852, 0.362),
    'clav': (0.03, 0.8, 0.15), 'shoulder': (0.2, 0.77, 0.13), 'elbow': (0.235, 0.46, 0.1), 'wrist': (0.245, 0.135, 0.15),
    'knuckle': (0.25, 0.075, 0.225), 'palm': (-0.4, -0.72, -0.57),  # (the hand bent forward at rest: its fingers clear of the ground)
    'thigh': (0.11, 0.74, -0.36), 'knee': (0.2, 0.4, -0.28), 'ankle': (0.17, 0.085, -0.5), 'heel': -0.585,
    'ball': (0.178, 0.028, -0.362), 'toe': (0.183, 0.015, -0.294),
}, length=0.088, breadth=0.05)

_ALONG, _ACROSS, _PALM = anatomy.frame_of(J, 'L')


def skeleton():
    return biped.skeleton(J)


def f_(s):
    return lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731


def _arm(c, s, heavy=1.0):
    """A thick, soft arm that bears its weight: the upper arm hanging in folds, the forearm hard, the hand broad and its knuckles horned."""
    f = f_(s)
    sh, el, wr = f(J['shoulder']), f(J['elbow']), f(J['wrist'])
    c.ball('clav' + s, f((0.11, 0.82, 0.13)), (0.1, 0.07, 0.09), k=0.04)  # the fat of the shoulder's slope
    c.ball('arm' + s, sh + f((0.01, 0.0, 0.0)), (0.085, 0.085, 0.085), k=0.035)  # the deltoid
    anatomy.limb(c, 'arm' + s, sh, el, 0.07 * heavy, 0.052, bulge=(0.45, 1.15, f((0.018, 0.0, -0.012))), k=0.025)  # the flab hangs to the outside and back
    c.ball('fore' + s, el + f((0.004, 0.0, -0.018)), 0.048, k=0.016)  # the elbow
    anatomy.limb(c, 'fore' + s, el, wr, 0.056 * heavy, 0.04, bulge=(0.3, 1.12, f((0.008, 0.0, 0.01))), k=0.022)
    anatomy.hand(c, J, s, breadth=0.05, thick=0.024, finger=0.0135, knuckles=1.3)


def _leg(c, s):
    """A short, fat leg folded under the rump, the knee forward, the foot flat and broad behind."""
    f = f_(s)
    hip, kn, an = f(J['thigh']), f(J['knee']), f(J['ankle'])
    c.ball('thigh' + s, f((0.1, 0.73, -0.44)), (0.13, 0.13, 0.12), k=0.04)  # the buttock, heavy
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.115, 0.07, bulge=(0.38, 1.12, f((0.012, 0.0, 0.0))), k=0.03)
    c.ball('shin' + s, kn + f((0.0, 0.0, 0.014)), 0.064, k=0.024)  # the knee, horned from kneeling
    anatomy.limb(c, 'shin' + s, kn, an + f((0.0, 0.03, 0.0)), 0.062, 0.04, bulge=(0.32, 1.12, f((0.006, 0.01, -0.02))), k=0.024)
    anatomy.foot(c, J, s, breadth=0.054, high=0.04, toes=0.048)


def clay() -> Clay:
    c = Clay()
    # the trunk, carried level: a broad soft back over a hanging belly, the rump high
    c.ball('hips', (0.0, 0.77, -0.35), (0.2, 0.16, 0.17), k=0.06)  # the rump
    c.cone('spine', (0.0, 0.79, -0.3), (0.0, 0.8, -0.02), 0.18, 0.2, k=0.06, squash=(1.0, 0.82), across=(1, 0, 0))
    c.ball('chest', (0.0, 0.79, 0.05), (0.215, 0.165, 0.17), k=0.06)
    c.ball('chest', (0.0, 0.87, 0.04), (0.19, 0.075, 0.13), k=0.05)  # the yoke of the shoulders, fat over muscle
    c.ball('spine', (0.0, 0.56, -0.12), (0.165, 0.16, 0.2), k=0.07)  # the belly, fattened, hanging toward the ground between the limbs
    c.ball('chest', (0.0, 0.65, 0.09), (0.15, 0.08, 0.09), k=0.05)  # the chest's soft fat, hanging: smooth, nothing explicit
    c.ball('hips', (0.0, 0.7, -0.2), (0.12, 0.09, 0.08), k=0.05)  # the lower belly into the groin, under its hide: nothing explicit
    c.cone('neck', (0.0, 0.81, 0.15), (0.0, 0.93, 0.27), 0.08, 0.068, k=0.035)  # a short thick neck
    c.ball('neck', (0.0, 0.9, 0.15), (0.11, 0.065, 0.08), k=0.04)  # the fat of the nape, rolled
    # the head held up to look: flabby features, a low brow, small eyes in fat, a slack wide mouth, large ears
    anatomy.head(c, J, width=0.08, high=0.092, deep=0.098, brow=1.45, nose=0.9, jaw=1.12, ears=1.35, full=1.3, lip=1.25, cheek=1.25)
    for sx in (1, -1):
        c.ball('head', (0.055 * sx, 0.9, 0.31), (0.034, 0.034, 0.036), k=0.018)  # the jowls, hanging
    c.ball('jaw', (0.0, 0.858, 0.33), (0.05, 0.03, 0.042), k=0.016)  # the double chin
    _arm(c, 'L')
    _arm(c, 'R', heavy=1.08)
    _leg(c, 'L')
    _leg(c, 'R')
    # its sides, unlike (§3): growths of what lives in the pens on its back and left shoulder; the belly sags to its right; the right
    # ear torn short; the right forearm heavier (the arm it fights with)
    c.ball('chest', (0.09, 0.93, 0.0), (0.05, 0.032, 0.045), k=0.02)
    c.ball('spine', (-0.06, 0.94, -0.18), (0.04, 0.026, 0.04), k=0.018)
    c.ball('spine', (0.03, 0.93, -0.27), (0.026, 0.018, 0.026), k=0.014)
    c.ball('armL', np.array(J['shoulder']) + (0.04, 0.04, -0.02), (0.035, 0.03, 0.035), k=0.016)
    c.ball('spine', (-0.04, 0.47, -0.1), (0.1, 0.07, 0.12), k=0.05)
    c.ball('head', (-0.105, 0.985, 0.255), 0.03, k=0.004, cut=True)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.29))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.033, 0.987, 0.332)
_KNUCK = tuple(np.array(J['f1'][0]) + (np.array(J['f1'][1]) - np.array(J['f1'][0])) * 0.45 - _PALM * 0.0135)  # the back of the first finger's middle: what it walks on, folded
_PALM_AT = tuple(np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.6 + _PALM * 0.026)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 0.93, 0.372)),  # the front of the jaws: what the gnaw drives in
    'mouth': ('jaw', (0.0, 0.905, 0.335)),  # where the gibbering leaves
    'brow': ('head', (0.0, 1.03, 0.335)),
    'palmL': ('handL', _PALM_AT), 'palmR': ('handR', mx(_PALM_AT)),
    'knuckL': ('f1L', _KNUCK), 'knuckR': ('f1R', mx(_KNUCK)),
    'heelL': ('footL', (0.17, 0.0, -0.585)), 'heelR': ('footR', mx((0.17, 0.0, -0.585))),
    'ballL': ('footL', (0.178, 0.0, -0.362)), 'ballR': ('footR', mx((0.178, 0.0, -0.362))),
    'footL': ('footL', (0.174, 0.0, -0.47)), 'footR': ('footR', mx((0.174, 0.0, -0.47))),
}

STRIKES = {'trog_gnaw': ('muzzle',), 'trog_frenzy_2': ('muzzle',), 'trog_drag': ('palmR', 'palmL'), 'trog_frenzy': ('palmR', 'palmL')}  # what
# delivers each blow: one of them inside the game's hit sphere on every active frame (check.py)
LOOSES = {'trog_skull': 'palmR'}  # the skull leaves its right hand where the simulation looses its bolt, on that frame
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}  # no clip of their own yet: its stagger plays for them

PARTS = {  # a part hangs from its parent by the joint at its first bone's head: where it is severed
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}

SEVER = {'chest': 'kill', 'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill', 'footL': 'kill', 'footR': 'kill'}  # (never the jaw alone: it sits in the head)

CHAINS = [  # what never rests
    {'bones': ['jaw'], 'stiff': 52.0, 'damp': 5.0, 'weight': 0.5, 'sway': [1.8, 1.3]},  # the slack jaw, working
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, -0.06, 0.0), 'hips_rot': (-4.0, 0.0, 0.0), 'spine': (3.0, 0.0, 0.0), 'chest': (5.0, 0.0, 0.0), 'neck': (-6.0, 0.0, 0.0),
         'head': (4.0, 0.0, 0.0)}  # how it is carried: the rump a little high, the back sagging under the belly, the head thrust up

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=False):
    """The carried pose: on all fours, the weight on the folded fingers' backs (the knuckles), the feet flat behind, the knees out."""
    b = rig(sk).rest()
    for s in 'LR':
        f = f_(s)
        b['hand' + s] = f((0.22, 0.109, 0.17))  # the wrist over its knuckles, the fingers folded under it, within the feet
        b['wrist' + s] = (40.0, 0.0, 0.0)  # (bent down over the folded fingers, from the hand's rest bent forward)
        b['curl' + s], b['thumb' + s] = (92.0,), (40.0,)
        b['elbow' + s] = f((0.4, 0.0, -1.0))
        b['foot' + s] = f((0.25, J['ankle'][1], J['ankle'][2]))  # set wide, the knees out about the belly
        b['knee' + s] = f((1.0, 0.0, 0.6))
        b['foot' + s + '_rot'] = (0.0, 6.0 if s == 'L' else -4.0, 0.0)
        b['toe' + s] = (0.0,)
    return b


def solve(sk, ch):
    return rig(sk).solve(sk, ch, CARRY)


def poses(sk):
    """The rig at its extremes, before its clips are keyed: `check.py exham_troglodyte --clip extremes`."""
    import exham_troglodyte_poses
    import sys
    return exham_troglodyte_poses.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import exham_troglodyte_clips
    return exham_troglodyte_clips.clips(sk, sys.modules[__name__])
