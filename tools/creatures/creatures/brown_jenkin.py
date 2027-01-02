"""
Brown Jenkin ("The Dreams in the Witch House"): its skeleton, its clay and what the game reads of its body. The sheet is
docs/creature_models/brown_jenkin.md, its table docs/CREATURE_REVIEWS.md §5 (decided 2026-12-05). The tale's thing: "no larger than a
good-sized rat"; "it had long hair and the shape of a rat"; "its sharp-toothed, bearded face was evilly human while its paws were like
tiny human hands"; "hellishly long, sharp, canine teeth", "yellowish-white fangs"; "four tiny hands of demoniac dexterity"; its bones "a
miniature, monstrously degraded parody of a human skull", the paws "more typical of a diminutive monkey than of a rat". So a rat's body
and gait (the swarm's rat, rat_swarm.py, at its size), in long brownish hair; a small bearded face, flat and man-like, under a rounded
brow, the long fangs out over the lip; and for each foot a tiny hand, fingers and a thumb. Its tail is a rat's (the tale gives no
other: "the shape of a rat"). Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
from rig import Skeleton
from sdf import Clay

ID = 'brown_jenkin'
PLAN = 'jointed'
HEIGHT, RADIUS = 0.165, 0.27  # data/bodies.ts: quadruped at scale 0.3, its own body (0.55, 0.9): 16.5 cm high, struck from nose to tail
CADENCE = 6.0  # the most gait cycles a second (rat_swarm.py's): its legs are a rat's, and past it its feet glide
RUN = (0.5, 1.0)  # m/s over which its trot becomes its run
STEP = 0.0018  # the clay's grid: its fingers are a few millimetres across
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
EXTRA_TRIS = 64  # the tail and the four fangs, made by hand (extras): too thin for the clay's grid
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
SKINS = ['base']
VIEW = (0.36, (0.0, 0.08, -0.02))  # how the tools' sheets frame it (check.py, build.py --sheet)
DENSITY = {'head': 2.0, 'jaw': 1.8, 'pawL': 1.5, 'pawR': 1.5, 'footL': 1.3, 'footR': 1.3}

S = 1.1  # the swarm's rat, a little larger: "a good-sized rat"


def _s(p):
    return tuple(np.array(p, float) * S)


HIPS = _s((0.0, 0.085, -0.075))
SPINE = _s((0.0, 0.098, 0.0))
CHEST = _s((0.0, 0.088, 0.075))
NECK = _s((0.0, 0.086, 0.125))
HEAD = _s((0.0, 0.088, 0.155))
FACE = _s((0.0, 0.082, 0.205))  # the head's bone ends at the face: a man's flat face, not a snout
JAW = _s((0.0, 0.072, 0.17))
CHIN = _s((0.0, 0.058, 0.2))
EAR = _s((0.02, 0.106, 0.158))
EAR_TIP = _s((0.03, 0.118, 0.15))
SCAP = _s((0.024, 0.088, 0.095))
SHOULDER = _s((0.034, 0.070, 0.098))
ELBOW = _s((0.036, 0.040, 0.078))
WRIST = _s((0.034, 0.012, 0.100))
FORETOE = _s((0.034, 0.0, 0.122))
THIGH = _s((0.038, 0.080, -0.080))
KNEE = _s((0.046, 0.048, -0.050))
ANKLE = _s((0.044, 0.016, -0.094))
TOE = _s((0.044, 0.0, -0.040))
TAIL = [_s(p) for p in [(0.0, 0.074, -0.140), (0.0, 0.058, -0.2), (0.0, 0.040, -0.255), (0.0, 0.026, -0.305), (0.0, 0.016, -0.35), (0.0, 0.011, -0.39)]]


def mx(p):
    return (-p[0], p[1], p[2])


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', HIPS, SPINE)
    sk.bone('spine', 'hips', SPINE, CHEST)
    sk.bone('chest', 'spine', CHEST, NECK)
    sk.bone('neck', 'chest', NECK, HEAD)
    sk.bone('head', 'neck', HEAD, FACE)
    sk.bone('jaw', 'head', JAW, CHIN)
    for side, f in (('L', lambda p: p), ('R', mx)):
        sk.bone('ear' + side, 'head', f(EAR), f(EAR_TIP))
        sk.bone('scap' + side, 'chest', f(SCAP), f(SHOULDER), kin=('spine',))
        sk.bone('arm' + side, 'scap' + side, f(SHOULDER), f(ELBOW))
        sk.bone('fore' + side, 'arm' + side, f(ELBOW), f(WRIST))
        sk.bone('paw' + side, 'fore' + side, f(WRIST), f(FORETOE))
        sk.bone('thigh' + side, 'hips', f(THIGH), f(KNEE))
        sk.bone('shin' + side, 'thigh' + side, f(KNEE), f(ANKLE))
        sk.bone('foot' + side, 'shin' + side, f(ANKLE), f(TOE))
    for i in range(5):
        sk.bone(f'tail{i + 1}', 'hips' if i == 0 else f'tail{i}', TAIL[i], TAIL[i + 1])
    return sk


def _hand(c, bone, heel, toward, out, size, thumb_in):
    """A tiny human hand flat on the ground: the palm from its heel `toward` the knuckles, four fingers on from them, a thumb from its
    inner side (`out` the way across it, to the outer edge; `thumb_in` the inner edge's sign along `out`)."""
    heel, toward, out = np.asarray(heel, float), np.asarray(toward, float), np.asarray(out, float)
    toward /= np.linalg.norm(toward)
    out /= np.linalg.norm(out)
    k = heel + toward * size
    c.cone(bone, heel, k, 0.0042 * S, 0.0046 * S, k=0.002, squash=(1.0, 0.55), across=tuple(out))
    for i, o in enumerate((-1.5, -0.5, 0.5, 1.5)):  # four fingers, the middle two the longest
        base = k + out * o * 0.0024 * S
        length = size * (0.78 if i in (1, 2) else 0.64)
        tip = base + toward * length + [0.0, -0.001, 0.0]
        c.cone(bone, base, tip, 0.0013 * S, 0.001 * S, k=0.0008)
    tb = heel + toward * size * 0.35 + out * thumb_in * 0.0042 * S
    c.cone(bone, tb, tb + toward * size * 0.4 + out * thumb_in * 0.004 * S, 0.0014 * S, 0.001 * S, k=0.0008)


def _side() -> Clay:
    c = Clay()
    # the foreleg: a short arm in long hair, a narrow wrist, a tiny hand on the ground
    c.ball('scapL', _s((0.026, 0.082, 0.090)), _s((0.022, 0.032, 0.034)), k=0.012)
    c.cone('armL', SHOULDER, ELBOW, 0.0145 * S, 0.011 * S, k=0.008)
    c.cone('foreL', ELBOW, WRIST, 0.0085 * S, 0.0055 * S, k=0.005)
    _hand(c, 'pawL', np.array(WRIST) + [0.0, -0.008, 0.002], np.array(FORETOE) - WRIST + [0.0, 0.0, 0.004], (1.0, 0.0, 0.0), 0.009 * S, -1.0)
    # the hind leg: a shaggy haunch, a lean shank, a long hand of a foot flat on the ground
    c.ball('thighL', _s((0.03, 0.074, -0.072)), _s((0.028, 0.038, 0.04)), k=0.012)
    c.cone('thighL', THIGH, KNEE, 0.016 * S, 0.011 * S, k=0.008)
    c.cone('shinL', KNEE, ANKLE, 0.0092 * S, 0.006 * S, k=0.005)
    heel = np.array(ANKLE) + [0.0, -0.014, 0.0]
    # its heel, from the ankle down to that hand: without it 5 mm of nothing lay between the two, and the feet stood free of the legs (till 2026-12-31)
    c.cone('footL', np.array(ANKLE) + [0.0, 0.0004, 0.0004], heel + [0.0, 0.0026, 0.0012], 0.0058 * S, 0.0042 * S, k=0.004, squash=(0.92, 1.0), across=(1.0, 0.0, 0.0))
    _hand(c, 'footL', heel, np.array(TOE) - ANKLE + [0.0, 0.016, 0.0], (1.0, 0.0, 0.0), 0.024 * S, -1.0)
    # an ear, small and round, half hidden in the hair
    c.cone('earL', EAR, EAR_TIP, 0.008 * S, 0.006 * S, k=0.003, squash=(1.0, 0.35), across=(0.7, 0, 0.7))
    # the face's side: a cheek, and the hair hanging off the flank
    c.ball('head', _s((0.017, 0.078, 0.188)), _s((0.011, 0.012, 0.012)), k=0.006)
    c.ball('spine', _s((0.03, 0.074, 0.0)), _s((0.018, 0.03, 0.06)), k=0.014)
    c.ball('hips', _s((0.034, 0.07, -0.08)), _s((0.016, 0.03, 0.04)), k=0.014)
    return c


def clay() -> Clay:
    c = Clay()
    # the body: a rat's, long, the back arched, shaggy in long hair; the rump wider than the shoulders
    c.ball('hips', _s((0.0, 0.084, -0.078)), _s((0.047, 0.047, 0.066)), k=0.02)
    c.ball('spine', _s((0.0, 0.094, 0.0)), _s((0.044, 0.047, 0.068)), k=0.02)
    c.ball('chest', _s((0.0, 0.082, 0.072)), _s((0.037, 0.041, 0.052)), k=0.02)
    for z, h in ((-0.09, 0.128), (-0.04, 0.136), (0.01, 0.138), (0.06, 0.124)):  # the hair standing in tufts along the back
        c.ball('hips' if z < -0.05 else ('spine' if z < 0.04 else 'chest'), _s((0.0, h, z)), _s((0.016, 0.01, 0.02)), k=0.012)
    c.cone('neck', _s((0.0, 0.084, 0.112)), _s((0.0, 0.087, 0.152)), 0.032 * S, 0.028 * S, k=0.012)  # a ruff of hair at the neck
    # the head: a small round brow and a man's flat face, a short nose, the mouth wide under it; the bearded jaw
    c.ball('head', _s((0.0, 0.094, 0.17)), _s((0.026, 0.026, 0.028)), k=0.01)  # the skull, rounded like a man's
    c.ball('head', _s((0.0, 0.082, 0.192)), _s((0.021, 0.019, 0.014)), k=0.008)  # the face
    c.ball('head', _s((0.0, 0.094, 0.2)), _s((0.019, 0.005, 0.006)), k=0.004)  # the brow's ridge
    c.cone('head', _s((0.0, 0.09, 0.204)), _s((0.0, 0.08, 0.212)), 0.0035 * S, 0.0045 * S, k=0.002)  # the nose
    c.ball('head', _s((0.0, 0.074, 0.204)), _s((0.011, 0.0042, 0.006)), k=0.003)  # the upper lip, drawn back from the fangs
    for sx in (1, -1):
        c.cone('jaw', _s((0.012 * sx, 0.074, 0.178)), _s((0.006 * sx, 0.062, 0.2)), 0.0045 * S, 0.004 * S, k=0.003)
    c.ball('jaw', _s((0.0, 0.062, 0.2)), _s((0.007, 0.005, 0.006)), k=0.003)  # the chin
    c.cone('jaw', _s((0.0, 0.062, 0.196)), _s((0.0, 0.044, 0.206)), 0.009 * S, 0.004 * S, k=0.004, squash=(1.0, 0.6), across=(1, 0, 0))  # the beard
    for sx in (1, -1):
        c.ball('jaw', _s((0.012 * sx, 0.064, 0.188)), _s((0.006, 0.008, 0.006)), k=0.004)  # and along the jaw
    left = _side()
    c.extend(left).extend(left.mirrored())
    for s in (1, -1):  # the eyes' sockets, a man's, small, under the brow
        c.ball('head', _s((0.0085 * s, 0.088, 0.203)), 0.0034 * S, k=0.0015, cut=True)
    return c


ANCHORS = {
    'eyeL': ('head', _s((0.0085, 0.088, 0.202))),
    'eyeR': ('head', _s((-0.0085, 0.088, 0.202))),
    'muzzle': ('head', _s((0.0, 0.08, 0.214))),
    'mouth': ('head', _s((0.0, 0.068, 0.21))),  # between the fangs
    'handL': ('pawL', (WRIST[0] + 0.0, 0.0, FORETOE[2] - 0.004)),  # its contacts (render/models/modelSteps.ts: 'hand' is a fore)
    'handR': ('pawR', (-WRIST[0], 0.0, FORETOE[2] - 0.004)),
    'footL': ('footL', (ANKLE[0], 0.0, (ANKLE[2] + TOE[2]) / 2)),
    'footR': ('footR', (-ANKLE[0], 0.0, (ANKLE[2] + TOE[2]) / 2)),
}

KIND = 'horror'
STRIKES = {'jenkin_nip': ('mouth',), 'jenkin_hands': ('mouth', 'handL', 'handR'), 'jenkin_gnaw': ('mouth',), 'jenkin_gnaw_2': ('mouth',),
           'jenkin_gnaw_3': ('mouth',), 'jenkin_heart': ('mouth',), 'jenkin_scurry': ('mouth',)}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'hips': ['hips'],
    'body': ['spine', 'chest', 'scapL', 'scapR'],
    'head': ['neck', 'head', 'earL', 'earR'],
    'jaw': ['jaw'],
    'foreL': ['armL', 'foreL', 'pawL'], 'foreR': ['armR', 'foreR', 'pawR'],
    'hindL': ['thighL', 'shinL', 'footL'], 'hindR': ['thighR', 'shinR', 'footR'],
    'tail': ['tail1', 'tail2', 'tail3', 'tail4', 'tail5'],
}
SEVER = {}  # (its death is its own: kicked over the brink, data/bossDeathsWaking.ts)

CHAINS = [  # what never rests: the naked tail, lashing late behind every turn
    {'bones': ['tail2', 'tail3', 'tail4', 'tail5'], 'stiff': 70.0, 'damp': 7.5, 'weight': 0.15, 'sway': [9.0, 0.9]},
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck, the tail behind itself
    (('chest', 'neck', 'head'), 3, 0.5),
    (('tail1', 'tail2', 'tail3', 'tail4', 'tail5'), 2, 0.6),
]

_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'paw' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'earL', 'earR', 'tail1', 'tail2', 'tail3', 'tail4', 'tail5'])
    return _LIMBS[id(sk)]


CARRY = {}


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def base(sk, mod=None, hang=True):
    """The carried pose: the rest pose, four hands on the ground."""
    return limbs(sk).rest()


def _fang(bone, root, tip, r):
    """A fang: a three-sided spike from its root at the lip to its point."""
    root, tip = np.asarray(root, float), np.asarray(tip, float)
    d = (tip - root) / np.linalg.norm(tip - root)
    u = np.cross(d, [1.0, 0.0, 0.0])
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    ring = [root + (u * np.cos(a) + v * np.sin(a)) * r for a in (0.0, 2.1, 4.2)]
    pts = np.array(ring + [tip])
    tris = np.array([(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)])
    return {'points': pts, 'tris': tris, 'bones': [bone] * 4}


def extras(sk, body_p, body_t):
    """The naked tail (the rat's, rat_swarm.py) and the four fangs: the upper long, down over the lip ("hellishly long, sharp, canine
    teeth"), the lower shorter, up inside them."""
    import brown_jenkin_tail as tail
    fangs = []
    for sx in (1, -1):
        fangs.append(_fang('head', _s((0.0062 * sx, 0.073, 0.207)), _s((0.0068 * sx, 0.054, 0.212)), 0.0016 * S))
        fangs.append(_fang('jaw', _s((0.0078 * sx, 0.063, 0.201)), _s((0.0072 * sx, 0.073, 0.206)), 0.0013 * S))
    return [tail.tube(TAIL)] + fangs


def clips(sk):
    import sys
    import brown_jenkin_clips
    return brown_jenkin_clips.clips(sk, sys.modules[__name__])
