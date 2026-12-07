"""
Father Dagon ("Dagon"): his skeleton, his clay and what the game reads of his body. The sheet is docs/creature_models/father_dagon.md, his
table docs/CREATURE_REVIEWS.md §11 (decided 2026-12-06, Phase 8). The vast thing of the tale: "Vast, Polyphemus-like, and loathsome, it
darted like a stupendous monster of nightmares to the monolith, about which it flung its gigantic scaly arms, the while it bowed its
hideous head and gave vent to certain measured sounds"; and the carvings' features, no others: "damnably human in general outline
despite webbed hands and feet, shockingly wide and flabby lips, glassy, bulging eyes". So: a man's outline grown vast, 11 m to the
crown standing straight, two long heavy arms, a head that bows, webbed hands and feet, the lips, the eyes; the game's olive and its
blotches on a scaled skin (his page). No fin, no spine, no gill, no tail: those are his painted frames' or the other tale's. The first
colossus: a plantigrade biped (biped.py) drawn in a man's measures (`M`, metres of a man of 1.75 m) and grown by `S`; carried crouched
and broad, the arms hanging wide, so he fills his capsule (CARRY). His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from rig import Skeleton
from sdf import Clay

ID = 'father_dagon'
PLAN = 'jointed'
HEIGHT, RADIUS = 11.0, 3.3  # data/bodies.ts: his assembly's scale, and 0.3 of it
S = 6.27  # a man of 1.75 m grown to 10.97 m
TRIS = (20000, 9000, 4000)  # a colossus may have 30,000 (docs/CREATURE_MODELS.md, Triangles); check.py knows a horror's 20,000, and he takes them
PAGE = 1024
SKINS = ['base']
STEP = 0.009 * S  # the clay's grid: a man's 1.2 cm is 7.5 cm of him; a little finer, for the webs
VIEW = (2.6 * S, (0.0, 0.85 * S, 0.15 * S))  # check.py's and build.py's pictures
RUN = (2.8, 3.6)  # m/s over which his wade becomes his run: at his own speed (2.6) he wades
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.6, 'jaw': 1.5, 'handL': 1.25, 'handR': 1.25, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2}

M = anatomy.digits({  # his joints in a man's measures, the left side's: a heavy man's frame, the arms long (the wrists hang to the knees)
    'hips': (0.0, 0.96, -0.01), 'spine': (0.0, 1.1, -0.016), 'chest': (0.0, 1.26, -0.014), 'neck': (0.0, 1.45, -0.01),
    'head': (0.0, 1.565, 0.012), 'crown': (0.0, 1.745, 0.0), 'jaw': (0.0, 1.585, 0.05), 'chin': (0.0, 1.492, 0.118),
    'clav': (0.03, 1.43, 0.02), 'shoulder': (0.25, 1.41, -0.02), 'elbow': (0.37, 1.0, -0.04), 'wrist': (0.49, 0.585, -0.01),
    'knuckle': (0.53, 0.47, 0.0), 'palm': (-0.906, -0.423, 0.0),
    'thigh': (0.12, 0.9, 0.0), 'knee': (0.14, 0.5, 0.03), 'ankle': (0.15, 0.1, -0.03), 'heel': -0.1,
    'ball': (0.16, 0.044, 0.17), 'toe': (0.168, 0.032, 0.3),  # (raised by his sole's depth: a foot so broad would lie under the ground)
}, length=0.14, thumb=0.1, breadth=0.074)  # (long fingers, spread: the webs are between them)


def grown(v):
    return tuple(np.asarray(v, float) * S)


J = {k: (v if k == 'palm' else v * S if k == 'heel' else (grown(v[0]), grown(v[1])) if k in biped.DIGITS else grown(v)) for k, v in M.items()}


class Vast(Skeleton):
    """His skeleton: a vertex shares its bones over a width grown as he is (rig.py's 3.5 cm is a man's: on him a joint would crease)."""

    def weights(self, points, clay, sigma=0.035 * S, limit=4):
        return Skeleton.weights(self, points, clay, sigma, limit)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), self.__dict__)


class VastClay(Clay):
    def bounds(self, pad=0.06 * S):  # (the grid's margin grown with its step)
        return Clay.bounds(self, pad)


def skeleton():
    sk = biped.skeleton(J)
    sk.__class__ = Vast
    return sk


def _arm(c, s):
    """A long heavy arm, the shoulder a great round, the forearm thick to the wrist, a webbed hand."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    sh, el, wr = f(M['shoulder']), f(M['elbow']), f(M['wrist'])
    c.cone('clav' + s, f((0.07, 1.43, -0.03)), f((0.24, 1.42, -0.024)), 0.085, 0.1, k=0.05)
    c.ball('arm' + s, sh + f((0.012, -0.01, 0.0)), 0.112, k=0.045)
    anatomy.limb(c, 'arm' + s, sh, el, 0.098, 0.08, bulge=(0.42, 1.12, f((0.0, 0.0, 0.016))), k=0.035)
    c.ball('fore' + s, el + f((0.004, 0.0, -0.012)), 0.08, k=0.02)
    anatomy.limb(c, 'fore' + s, el, wr, 0.082, 0.058, bulge=(0.3, 1.1, f((0.0, 0.0, 0.01))), k=0.028)
    anatomy.hand(c, M, s, breadth=0.074, thick=0.028, finger=0.0165, knuckles=1.15)
    along, across, palm = anatomy.frame_of(M, s)
    k = f(M['knuckle'])
    rot = anatomy.axes(along, across, palm)
    for d, o in (('f1', 0.41), ('f1', 0.0), ('f2', -0.41)):  # the webs between the four fingers ("webbed hands"), each riding the fingers it joins
        c.ball(d + s, k + across * 0.074 * o + along * 0.062, (0.022, 0.07, 0.0085), rot=rot, k=0.006)
    c.ball('hand' + s, k + across * 0.074 * 0.86 - along * 0.012 + palm * 0.006, (0.026, 0.05, 0.0085), rot=rot, k=0.008)  # and to the thumb


def _leg(c, s):
    """A heavy leg, bent as he carries it, and a broad webbed foot."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    hip, kn, an = f(M['thigh']), f(M['knee']), f(M['ankle'])
    c.ball('thigh' + s, f((0.1, 0.86, -0.05)), (0.115, 0.11, 0.115), k=0.045)  # the haunch
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.118, 0.086, bulge=(0.4, 1.08, f((0.0, 0.0, 0.02))), k=0.04)
    c.ball('shin' + s, kn + f((0.0, 0.0, 0.01)), 0.08, k=0.03)
    anatomy.limb(c, 'shin' + s, kn, an + f((0.0, 0.03, 0.0)), 0.08, 0.056, bulge=(0.3, 1.14, f((0.0, 0.0, -0.022))), k=0.03)
    c.ball('foot' + s, an, 0.058, k=0.02)
    anatomy.foot(c, M, s, breadth=0.078, high=0.05, toes=0.07)
    ball, toe = f(M['ball']), f(M['toe'])
    c.cone('toe' + s, ball + [0.0, -0.004, 0.02], toe + [0.0, -0.002, 0.03], 0.085, 0.125, k=0.01, squash=(1.0, 0.17), across=(1, 0, 0))  # the web, fanned to the toes' ends


def clay() -> Clay:
    c = VastClay()
    # a heavy trunk: the hips broad, the belly full, the chest deep and the shoulders a yoke for the arms
    c.cone('hips', (0.0, 0.88, -0.02), (0.0, 1.0, -0.016), 0.2, 0.195, k=0.05, squash=(1.0, 0.8), across=(1, 0, 0))
    c.cone('spine', (0.0, 1.0, -0.012), (0.0, 1.16, -0.008), 0.192, 0.21, k=0.05, squash=(1.0, 0.8), across=(1, 0, 0))
    c.ball('spine', (0.0, 1.06, 0.06), (0.15, 0.1, 0.1), k=0.05)  # the belly
    c.cone('chest', (0.0, 1.16, -0.008), (0.0, 1.37, -0.02), 0.225, 0.24, k=0.05, squash=(1.0, 0.74), across=(1, 0, 0))
    c.ball('chest', (0.0, 1.4, -0.04), (0.235, 0.075, 0.125), k=0.05)  # the yoke of the shoulders
    c.ball('chest', (0.0, 1.3, -0.1), (0.17, 0.11, 0.07), k=0.05)  # the back, humped a little
    for sx in (1, -1):
        c.ball('chest', (0.1 * sx, 1.3, 0.1), (0.1, 0.075, 0.06), k=0.04)  # the breast's slabs
    c.ball('hips', (0.0, 0.87, -0.05), (0.18, 0.09, 0.13), k=0.05)  # the seat
    c.cone('neck', (0.0, 1.41, -0.012), (0.0, 1.57, 0.004), 0.1, 0.086, k=0.04)  # a thick short neck
    # a man's head, heavy in the jaw: "shockingly wide and flabby lips, glassy, bulging eyes"
    anatomy.head(c, M, width=0.094, high=0.112, deep=0.112, brow=1.3, nose=0.5, jaw=1.3, ears=0.45, full=1.25, lip=1.2, cheek=1.1)
    c.ball('head', (0.0, 1.556, 0.104), (0.082, 0.025, 0.038), k=0.012)  # the upper lip, wide past the cheeks
    c.ball('jaw', (0.0, 1.522, 0.106), (0.08, 0.029, 0.04), k=0.012)  # the lower, hanging
    for sx in (1, -1):
        c.ball('head', (0.073 * sx, 1.544, 0.076), (0.018, 0.022, 0.024), k=0.01)  # the lips' corners, slack
        c.ball('head', (0.052 * sx, 1.624, 0.092), 0.036, k=0.003)  # an eye, standing out of its socket
    _arm(c, 'L')
    _arm(c, 'R')
    _leg(c, 'L')
    _leg(c, 'R')
    for p in c.prims:  # grown
        p.a = p.a * S
        p.b = None if p.b is None else p.b * S
        p.ra, p.rb, p.k = p.ra * S, p.rb * S, p.k * S
        p.r = None if p.r is None else p.r * S
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face, and the webbed hands."""
    names = np.array(sk.names)[owner]
    return 0.03 * S * ((np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.03 * S)) | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = grown((0.052, 1.624, 0.128))  # (the ball's front)
_EYE_C, _EYE_R = np.array(grown((0.052, 1.624, 0.092))), 0.036 * S  # (its middle and its size: the paint's)
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.6 + np.array(anatomy.frame_of(M, 'L')[2]) * 0.03 * S
_WEB = np.array(J['f1'][0]) + (np.array(J['f1'][1]) - np.array(J['f1'][0])) * 0.6  # the middle of the webbed fingers: the hand's blade
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', grown((0.0, 1.575, 0.14))),
    'mouth': ('jaw', grown((0.0, 1.542, 0.13))),  # between the lips: where the measured sounds leave
    'brow': ('head', grown((0.0, 1.668, 0.106))),
    'crown': ('head', grown((0.0, 1.745, 0.0))),
    'chest': ('chest', grown((0.0, 1.27, 0.17))),  # the breast: the water before it is what the tide is
    'palmL': ('handL', tuple(_PALM)), 'palmR': ('handR', mx(_PALM)),
    'webL': ('f1L', tuple(_WEB)), 'webR': ('f1R', mx(_WEB)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])), 'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])), 'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004 * S, 0.0, 0.03 * S)), 'footR': ('footR', mx((J['ankle'][0] + 0.004 * S, 0.0, 0.03 * S))),
    'kneeL': ('shinL', tuple(np.array(J['knee']) + [0.0, 0.0, 0.08 * S])), 'kneeR': ('shinR', mx(np.array(J['knee']) + [0.0, 0.0, 0.08 * S])),
}

KIND = 'horror'  # (check.py's budget: it has no colossus's row; a horror's holds him)
STRIKES = {  # what delivers each blow (check.py): the arms' hands, the one hand's web, the whole body led by hands, breast and brow
    'dagon_arms': ('palmL', 'palmR', 'webL', 'webR'), 'dagon_monolith': ('palmL', 'palmR'), 'dagon_wake': ('webR', 'palmR'),
    'dagon_wade': ('palmL', 'palmR', 'brow', 'chest'), 'dagon_breach': ('chest', 'palmL', 'palmR'),
}
LOOSES = {}  # he throws nothing: the tide is the water he falls into (its wave is the simulation's)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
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

SEVER = {}  # (his death is his own, data/bossDeathsDeep.ts: he bows and goes down whole; no blade parts him)

CHAINS = [  # what never rests: the lower lip and jaw, slack
    {'bones': ['jaw'], 'stiff': 40.0, 'damp': 6.0, 'weight': 0.35, 'sway': [0.8, 0.5]},
]
FOLLOW = [  # follow-through (motion.py): so vast a neck and head come well behind the chest
    (('chest', 'neck', 'head'), 4, 0.5),
]

CARRY = {'hips': (0.0, -0.17 * S, -0.07 * S), 'hips_rot': (12.0, 0.0, 0.0), 'spine': (7.0, 0.0, 0.0), 'chest': (9.0, 0.0, 0.0), 'neck': (2.0, 0.0, 0.0),
         'head': (-16.0, 0.0, 0.0), 'jaw': (5.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 3.0), 'clavR': (0.0, 0.0, -3.0)}  # how he is carried: crouched, the
# trunk leaning over the bent legs, the face kept level (the Deep Ones' "sometimes on two legs and sometimes on four" is the other tale's)

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.3 * S, -0.74 * S, 0.08 * S), 'R': (-0.3 * S, -0.74 * S, 0.08 * S)}  # each wrist from its shoulder: the arms hang wide of him


def base(sk, mod=None, hang=True):
    """The carried pose: crouched and broad, the feet wide and turned out, the long arms hanging wide, the webbed fingers half open."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, 0.0, -0.5), (-0.9, 0.0, -0.5)
    b['wristL'], b['wristR'] = (4.0, 0.0, 0.0), (4.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (7.0,), (7.0,), (4.0,), (4.0,)
    b['footL'], b['footR'] = np.array([0.27 * S, J['ankle'][1], -0.05 * S]), np.array([-0.27 * S, J['ankle'][1], -0.05 * S])
    b['kneeL'], b['kneeR'] = (0.55, 0.0, 1.0), (-0.55, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, 14.0, 0.0), (0.0, -14.0, 0.0)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def solve(sk, ch):
    """The body by its rig."""
    return rig(sk).solve(sk, ch, CARRY)


def clips(sk):
    import sys
    import father_dagon_clips
    return father_dagon_clips.clips(sk, sys.modules[__name__])
