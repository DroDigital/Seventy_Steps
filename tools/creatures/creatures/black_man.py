"""
The Black Man ("The Dreams in the Witch House"): his skeleton, his clay and what the game reads of his body. The sheet is
docs/creature_models/black_man.md, his table docs/CREATURE_REVIEWS.md §6 (decided 2026-12-05). The tale's figure: "a tall, lean man of
dead black colouration ... wholly devoid of either hair or beard, and wearing as his only garment a shapeless robe of some heavy black
fabric. His feet were indistinguishable ... but he must have been shod, since there was a clicking whenever he changed position." "The
man did not speak, and bore no trace of expression on his small, regular features." So: a tall lean man, bare-headed and hairless, his
skin a flat, dead black; a small, regular face that never moves; one shapeless heavy robe from the shoulders to the ground, long in
the sleeve, the feet under it unseen; no hood, no light in his eyes, nothing in his hands. A plantigrade biped (biped.py) carried
upright and still; his left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from sdf import Clay

ID = 'black_man'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.953, 0.39  # data/bodies.ts: humanoid, scale 2.17 (decided 2026-12-05: about 1.95 m)
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
EXTRA_TRIS = 256  # of the first level's: the robe's four skirts, made by hand (extras), each two bones cut at the knee
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.4, 'handL': 1.3, 'handR': 1.3, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2}

S = 1.1  # his frame against a man of 1.75 m: about 1.93 m to the crown


def _s(p):
    return tuple(np.array(p, float) * S)


J = anatomy.digits({  # his joints at rest, the left side's: a tall, lean frame
    'hips': _s((0.0, 0.96, -0.01)), 'spine': _s((0.0, 1.1, -0.02)), 'chest': _s((0.0, 1.26, -0.018)), 'neck': _s((0.0, 1.462, -0.012)),
    'head': _s((0.0, 1.568, 0.012)), 'crown': _s((0.0, 1.756, 0.0)), 'jaw': _s((0.0, 1.578, 0.044)), 'chin': _s((0.0, 1.5, 0.1)),
    'clav': _s((0.022, 1.44, 0.032)), 'shoulder': _s((0.186, 1.42, -0.02)), 'elbow': _s((0.24, 1.15, -0.04)), 'wrist': _s((0.27, 0.9, -0.02)),
    'knuckle': _s((0.28, 0.81, -0.01)), 'palm': (-0.98, -0.12, 0.0),
    'thigh': _s((0.088, 0.895, 0.0)), 'knee': _s((0.104, 0.49, 0.028)), 'ankle': _s((0.112, 0.085, -0.03)), 'heel': -0.085 * S,
    'ball': _s((0.118, 0.028, 0.112)), 'toe': _s((0.12, 0.017, 0.18)),
}, length=0.1, breadth=0.04)


TAILS = [  # the robe's skirts, hung from the hips to the ground: the thighs push them (biped.Rig), their chains swing them
    ('tailF', _s((0.0, 0.93, 0.16)), _s((0.0, 0.04, 0.25))),
    ('tailB', _s((0.0, 0.93, -0.18)), _s((0.0, 0.04, -0.27))),
    ('tailL', _s((0.19, 0.93, -0.01)), _s((0.27, 0.04, -0.01))),
    ('tailR', _s((-0.19, 0.93, -0.01)), _s((-0.27, 0.04, -0.01))),
]
PUSHES = {'tailF': ('front', 1.0, 2.0), 'tailB': ('back', 0.9, 2.0), 'tailL': ('front', 0.35, 6.0), 'tailR': ('front', 0.35, 6.0)}


def _cloth(sk):
    """The skirts, each kin to both thighs: where the legs stride inside the robe, it is pushed, not pierced."""
    biped.long_skirts(sk, TAILS)  # (each two bones, folding at the knee: docs/CREATURE_MODELS.md, Motion)


def skeleton():
    return biped.skeleton(J, extra=_cloth)


def _arm(c, s):
    """A long lean arm in the robe's long, heavy sleeve; the hand bare below it."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    sh, el, wr = f(J['shoulder']), f(J['elbow']), f(J['wrist'])
    c.cone('clav' + s, f(_s((0.05, 1.44, -0.03))), f(_s((0.186, 1.41, -0.026))), 0.06, 0.068, k=0.035)
    c.ball('arm' + s, sh + f((0.006, -0.02, 0.0)), 0.072, k=0.03)
    anatomy.limb(c, 'arm' + s, sh, el, 0.07, 0.064, k=0.024)
    c.ball('fore' + s, el + f((0.004, 0.0, -0.012)), 0.064, k=0.018)
    hem = wr + (el - wr) * 0.1
    anatomy.limb(c, 'fore' + s, el, hem, 0.066, 0.082, k=0.022)  # the heavy sleeve, widening to its hem
    c.cone('fore' + s, hem, wr + (el - wr) * 0.02, 0.08, 0.078, k=0.006)
    c.cone('fore' + s, hem, wr, 0.028, 0.024, k=0.01)  # the bare wrist
    anatomy.hand(c, J, s, breadth=0.042, thick=0.019, finger=0.0105, knuckles=1.0)  # long hands


def _leg(c, s):
    """A lean leg under the robe, shod (the click of his steps), the shoe plain."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    hip, kn, an = f(J['thigh']), f(J['knee']), f(J['ankle'])
    c.ball('thigh' + s, f(_s((0.085, 0.86, -0.05))), (0.086, 0.082, 0.084), k=0.03)
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.08, 0.058, k=0.026)
    c.ball('shin' + s, kn + f((0.0, 0.0, 0.01)), 0.052, k=0.018)
    anatomy.limb(c, 'shin' + s, kn, an + f((0.0, 0.04, 0.0)), 0.054, 0.04, k=0.02)
    anatomy.foot(c, J, s, breadth=0.046, high=0.042, toes=0.046)


def clay() -> Clay:
    c = Clay()
    # a lean body lost in a shapeless robe of heavy cloth: it hangs straight from the shoulders, no belt, no shape of its own
    c.cone('hips', _s((0.0, 0.89, -0.02)), _s((0.0, 1.0, -0.016)), 0.196, 0.19, k=0.045, squash=(1.0, 0.84), across=(1, 0, 0))
    c.cone('spine', _s((0.0, 1.0, -0.016)), _s((0.0, 1.16, -0.012)), 0.19, 0.196, k=0.045, squash=(1.0, 0.82), across=(1, 0, 0))
    c.cone('chest', _s((0.0, 1.16, -0.012)), _s((0.0, 1.38, -0.024)), 0.2, 0.196, k=0.05, squash=(1.0, 0.76), across=(1, 0, 0))
    c.ball('chest', _s((0.0, 1.22, 0.04)), (0.17, 0.13, 0.07), k=0.05)  # the cloth hanging off the breast
    c.ball('chest', _s((0.0, 1.4, -0.03)), (0.18, 0.06, 0.1), k=0.045)  # over the shoulders
    c.cone('neck', _s((0.0, 1.38, -0.014)), _s((0.0, 1.43, -0.01)), 0.08, 0.06, k=0.03)  # the robe's plain neck
    c.cone('neck', _s((0.0, 1.42, -0.012)), _s((0.0, 1.58, 0.004)), 0.048, 0.046, k=0.03)
    # his head: bare, hairless, smooth; the face small and regular, nothing in it marked
    anatomy.head(c, J, width=0.078, high=0.112, deep=0.1, brow=0.95, nose=0.9, jaw=0.95, ears=0.92, full=0.9, lip=0.85, cheek=0.95)
    _arm(c, 'L')
    _arm(c, 'R')
    _leg(c, 'L')
    _leg(c, 'R')
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.03) & (points[:, 1] > 1.6))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = tuple(np.array(_s((0.03, 1.618, 0.082))))
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
_BACK = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.55 - np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', _s((0.0, 1.596, 0.118))),
    'mouth': ('jaw', _s((0.0, 1.545, 0.098))),
    'brow': ('head', _s((0.0, 1.668, 0.094))),
    'palmL': ('handL', tuple(_PALM)),
    'palmR': ('handR', mx(_PALM)),
    'backR': ('handR', mx(_BACK)),  # the back of the right hand: what his sweep strikes with
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004, 0.0, 0.03)),
    'footR': ('footR', mx((J['ankle'][0] + 0.004, 0.0, 0.03))),
}

KIND = 'horror'
STRIKES = {'blackman_choke': ('palmL', 'palmR'), 'blackman_seize': ('palmL', 'palmR'), 'blackman_strike': ('backR', 'palmR'),
           'blackman_stride': ('palmL', 'palmR')}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'hips': ['hips'],
    'robe': ['tailF', 'tailB', 'tailL', 'tailR', 'tailF2', 'tailB2', 'tailL2', 'tailR2'],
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
CLOTH = ('robe',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the robe's skirts, pushed by the striding legs

SEVER = {}  # (he is never wounded: his death takes him into the dark, data/bossDeathsWaking.ts)

CHAINS = [  # what never rests: the heavy skirts of the robe, slow
    {'bones': ['tailF', 'tailF2'], 'stiff': 46.0, 'damp': 7.0, 'weight': 1.2, 'sway': [0.6, 0.16]},
    {'bones': ['tailB', 'tailB2'], 'stiff': 42.0, 'damp': 6.5, 'weight': 1.2, 'sway': [0.7, 0.14]},
    {'bones': ['tailL', 'tailL2'], 'stiff': 50.0, 'damp': 7.0, 'weight': 1.1, 'sway': [0.5, 0.18]},
    {'bones': ['tailR', 'tailR2'], 'stiff': 50.0, 'damp': 7.0, 'weight': 1.1, 'sway': [0.5, 0.15]},
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, 0.0, 0.0), 'hips_rot': (0.0, 0.0, 0.0), 'spine': (0.0, 0.0, 0.0), 'chest': (1.0, 0.0, 0.0), 'neck': (2.0, 0.0, 0.0),
         'head': (-3.0, 0.0, 0.0), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 0.0), 'clavR': (0.0, 0.0, 0.0)}  # upright and still

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.1, -0.52, 0.03), 'R': (-0.1, -0.52, 0.03)}  # each wrist from its shoulder: the arms straight down at his sides


def base(sk, mod=None, hang=True):
    """The carried pose: upright, the feet a little apart, the arms down at his sides, the long hands open and still."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (4.0, 0.0, 0.0), (4.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (18.0,), (18.0,), (10.0,), (10.0,)
    b['footL'], b['footR'] = np.array([0.12, J['ankle'][1], -0.02]), np.array([-0.12, J['ankle'][1], -0.02])
    b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -5.0, 0.0), (0.0, 5.0, 0.0)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def solve(sk, ch):
    return rig(sk).solve(sk, ch, CARRY)


def extras(sk, body_p, body_t):
    """What is added by hand: the robe's skirts to the ground (black_man_robe.py)."""
    import black_man_robe as robe
    return robe.skirts()


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import black_man_clips
    return black_man_clips.clips(sk, sys.modules[__name__])
