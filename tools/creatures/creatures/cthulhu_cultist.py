"""
The cultist ("The Call of Cthulhu", II): its skeleton, its clay and what the game reads of its body. The sheet is
docs/creature_models/cthulhu_cultist.md. Its body is the tale's: one of the bayou's worshippers, "Void of clothing", who "leaped and
twisted" and "jumped and roared" about "a monstrous ring-shaped bonfire" ("The Call of Cthulhu", II). The tale names no knife; its
"human sacrifices" and the "oddly marred bodies" of the squatters give one, held in the right hand (its moveset,
docs/creature_models/movesets_phase3.md). Nothing explicit is modelled on the bare body, and nothing of the tale's racial caricature of
the worshippers: a lean, wiry man, blackened by the swamp's mud and the fire's soot (the painted frames' charcoal), wild-haired. A
plantigrade biped (biped.py) carried in a frenzied crouch (CARRY); its left is +x, it faces +z; metres. The rest pose stands it upright,
its arms out from its sides and its feet apart, so the skin has both ways to bend.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from sdf import Clay

ID = 'cthulhu_cultist'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.42  # data/bodies.ts: robed, scale 2.1
TRIS = (3300, 1650, 780)
EXTRA_TRIS = 64  # of the first level's: the knife, made by hand (extras)
PAGE = 256
SKINS = ['base']  # (it has no eldritch variant: no `eldritchVariant` in its row, no frames of one)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}  # its tubes opened down the back and the inner limbs (uv_seams.py)
DENSITY = {'head': 1.6, 'jaw': 1.5, 'handL': 1.25, 'handR': 1.25, 'f1L': 1.2, 'f1R': 1.2, 'f2L': 1.2, 'f2R': 1.2, 'thL': 1.2, 'thR': 1.2, 'knife': 1.4}

J = anatomy.digits({  # its joints at rest, the left side's: a lean man of 1.75 m
    'hips': (0.0, 0.95, -0.01), 'spine': (0.0, 1.09, -0.02), 'chest': (0.0, 1.25, -0.015), 'neck': (0.0, 1.455, -0.012),
    'head': (0.0, 1.565, 0.01), 'crown': (0.0, 1.752, 0.0), 'jaw': (0.0, 1.578, 0.042), 'chin': (0.0, 1.497, 0.102),
    'clav': (0.024, 1.437, 0.036), 'shoulder': (0.2, 1.415, -0.018), 'elbow': (0.315, 1.15, -0.036), 'wrist': (0.43, 0.9, -0.016),
    'knuckle': (0.468, 0.812, -0.008), 'palm': (-0.906, -0.423, 0.0),
    'thigh': (0.095, 0.89, 0.0), 'knee': (0.12, 0.485, 0.028), 'ankle': (0.135, 0.082, -0.03), 'heel': -0.085,
    'ball': (0.143, 0.026, 0.108), 'toe': (0.147, 0.015, 0.172),
}, length=0.094, breadth=0.042)

_ALONG, _ACROSS, _PALM = anatomy.frame_of(J, 'R')
_WR, _KN = np.array(J['wrist']) * [-1, 1, 1], np.array(J['knuckle']) * [-1, 1, 1]
GRIP = _WR + (_KN - _WR) * 0.9 + _PALM * 0.026  # the knife's grip, closed in the right fist (a hammer grip: the blade out of the thumb's side)
BLADE = 0.23  # its blade, from the guard to the point
TIP = GRIP + _ACROSS * (0.045 + BLADE)


def _knife(sk):
    sk.bone('knife', 'handR', tuple(GRIP), tuple(TIP))


def skeleton():
    return biped.skeleton(J, extra=_knife)


def _arm(c, s):
    """A lean, corded arm, bare."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    sh, el, wr = f(J['shoulder']), f(J['elbow']), f(J['wrist'])
    c.cone('clav' + s, f((0.055, 1.43, -0.03)), f((0.19, 1.402, -0.024)), 0.048, 0.056, k=0.035)  # the slope from the neck to the shoulder
    c.ball('arm' + s, sh + f((0.012, -0.03, 0.0)), (0.066, 0.075, 0.064), k=0.03)  # the deltoid
    anatomy.limb(c, 'arm' + s, sh, el, 0.056, 0.043, bulge=(0.45, 1.16, f((0.0, 0.0, 0.012))), k=0.022)
    c.ball('fore' + s, el + f((0.004, 0.0, -0.015)), 0.042, k=0.014)  # the elbow's point
    anatomy.limb(c, 'fore' + s, el, wr, 0.05, 0.033, bulge=(0.26, 1.15, f((0.007, 0.0, 0.006))), k=0.02)
    anatomy.hand(c, J, s, breadth=0.045, thick=0.021, finger=0.0118)


def _leg(c, s):
    """A bare leg, lean and long-muscled: a leaper's."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    hip, kn, an = f(J['thigh']), f(J['knee']), f(J['ankle'])
    c.ball('thigh' + s, f((0.094, 0.84, -0.055)), (0.1, 0.095, 0.092), k=0.035)  # the buttock
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.098, 0.064, bulge=(0.36, 1.08, f((0.006, 0.0, 0.01))), k=0.03)
    c.ball('shin' + s, kn + f((0.0, 0.0, 0.01)), 0.058, k=0.024)  # the knee
    anatomy.limb(c, 'shin' + s, kn, an + f((0.0, 0.03, 0.0)), 0.058, 0.036, bulge=(0.3, 1.12, f((0.006, 0.0, -0.02))), k=0.024)  # the calf behind
    anatomy.foot(c, J, s, breadth=0.046, high=0.038, toes=0.042)


def clay() -> Clay:
    c = Clay()
    # a lean trunk, the ribs standing: a narrow waist and a hard chest
    c.cone('hips', (0.0, 0.89, -0.02), (0.0, 1.0, -0.016), 0.158, 0.15, k=0.045, squash=(1.0, 0.7), across=(1, 0, 0))
    c.cone('spine', (0.0, 1.0, -0.016), (0.0, 1.16, -0.008), 0.142, 0.158, k=0.045, squash=(1.0, 0.68), across=(1, 0, 0))
    c.cone('chest', (0.0, 1.16, -0.008), (0.0, 1.36, -0.022), 0.17, 0.176, k=0.045, squash=(1.0, 0.66), across=(1, 0, 0))
    c.ball('chest', (0.0, 1.31, 0.05), (0.15, 0.072, 0.06), k=0.04)  # the breast
    c.ball('chest', (0.0, 1.38, -0.038), (0.18, 0.06, 0.09), k=0.045)  # the yoke of the shoulders
    c.ball('chest', (0.0, 1.29, -0.07), (0.13, 0.11, 0.05), k=0.04)  # the shoulder blades
    c.ball('hips', (0.0, 0.875, 0.035), (0.075, 0.07, 0.05), k=0.04)  # the lower belly into the groin, smooth: nothing explicit is modelled
    c.cone('neck', (0.0, 1.41, -0.014), (0.0, 1.58, 0.004), 0.054, 0.05, k=0.03)  # a sinewy neck
    # a lean, hollow-cheeked face under wild hair; the mouth opens wide to chant and howl
    anatomy.head(c, J, width=0.078, high=0.108, deep=0.1, brow=1.15, nose=1.05, jaw=0.98, ears=1.0, full=0.84, lip=0.95, cheek=1.1)
    c.ball('head', (0.004, 1.672, -0.03), (0.096, 0.096, 0.11), k=0.03)  # the matted hair over the crown, wild
    c.ball('head', (-0.03, 1.62, -0.092), (0.08, 0.072, 0.05), k=0.03)  # fallen to the nape, more to its right
    c.ball('head', (0.078, 1.632, -0.03), (0.03, 0.06, 0.06), k=0.02)  # over its left ear
    _arm(c, 'L')
    _arm(c, 'R')
    _leg(c, 'L')
    _leg(c, 'R')
    # its sides, unlike (§3): the left shoulder carries a burn's raised scar from the fire; the right forearm is heavier (the knife's arm)
    c.ball('armL', np.array(J['shoulder']) + (0.03, -0.06, 0.03), (0.04, 0.03, 0.03), k=0.02)
    c.ball('foreR', np.array(J['elbow']) * [-1, 1, 1] + (-0.02, -0.08, 0.012), (0.042, 0.06, 0.04), k=0.02)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face, before the hair and the skull."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.03) & (points[:, 1] < 1.66))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.03, 1.622, 0.081)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.592, 0.124)),  # the face's foremost point, the nose (the name the game's halo and turn read)
    'mouth': ('jaw', (0.0, 1.54, 0.098)),  # where the chant and the howl leave
    'brow': ('head', (0.0, 1.668, 0.097)),
    'shoulderR': ('clavR', mx((0.215, 1.405, 0.02))),  # the run's strike: the right shoulder, driven in first
    'knifeTip': ('knife', tuple(TIP)),
    'palmL': ('handL', (0.44, 0.856, -0.012)),
    'palmR': ('handR', mx((0.44, 0.856, -0.012))),
    'heelL': ('footL', (0.135, 0.0, -0.085)),
    'heelR': ('footR', mx((0.135, 0.0, -0.085))),
    'ballL': ('footL', (0.143, 0.0, 0.108)),
    'ballR': ('footR', mx((0.143, 0.0, 0.108))),
    'footL': ('footL', (0.139, 0.0, 0.03)),
    'footR': ('footR', mx((0.139, 0.0, 0.03))),
}

STRIKES = {'cultist_cut': ('knifeTip',), 'cultist_offering': ('knifeTip',), 'cultist_rite': ('knifeTip',), 'cultist_rite_2': ('knifeTip',),
           'cultist_rite_3': ('knifeTip',), 'cultist_jostle': ('shoulderR',)}  # what delivers each blow: one of them inside the game's hit sphere on every
# active frame, as the sphere goes round its arc (check.py)
LOOSES = {}  # (it throws nothing: its stone went with its old field note)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}  # (a guard broken or a blow turned: it reels as from a wound)

PARTS = {  # a part hangs from its parent by the joint at its first bone's head: where it is severed
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'knife': ['knife'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}

# where it comes apart (§11): its head at the neck, its limbs at their joints, its trunk at the waist; never the knife (it goes with its hand),
# nor the jaw alone (it sits inside the head)
SEVER = {'chest': 'kill', 'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill', 'footL': 'kill', 'footR': 'kill'}

CHAINS = [  # what never rests
    {'bones': ['jaw'], 'stiff': 80.0, 'damp': 6.0, 'weight': 0.3, 'sway': [2.2, 0.8]},  # the mouth working on the chant it cannot pronounce
]

CARRY = {'hips': (0.0, -0.06, 0.02), 'hips_rot': (8.0, 0.0, 0.0), 'spine': (6.0, 0.0, -1.0), 'chest': (8.0, 3.0, 2.0), 'neck': (2.0, 0.0, -2.0),
         'head': (-16.0, -4.0, -4.0), 'jaw': (4.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 3.0), 'clavR': (0.0, 0.0, 5.0)}  # how it is carried: crouched
# for the leap, bent forward from the hips, the head up and thrust out, the shoulders drawn up, turned a little to its knife's side

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, free=('knife',))
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.11, -0.46, 0.09), 'R': (-0.12, -0.4, 0.16)}  # each wrist from its shoulder: the left hand loose and clawed, the knife held low before it


def base(sk, mod=None, hang=True):
    """The carried pose: the knife held low and forward in the right fist, the left hand open and clawed; the feet apart, the knees bent and
    sprung, the left foot a little ahead. `hang` False: the same pose with the hands set where they hang (a blow, a fall)."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.7, 0.0, -0.7), (-0.8, 0.0, -0.5)
    b['wristL'], b['wristR'] = (-6.0, 0.0, 0.0), (-24.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (26.0,), (82.0,), (10.0,), (46.0,)
    b['footL'], b['footR'] = np.array([0.15, 0.082, 0.04]), np.array([-0.15, 0.082, -0.07])
    b['kneeL'], b['kneeR'] = (0.25, 0.0, 1.0), (-0.25, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -4.0, 0.0), (0.0, 14.0, 0.0)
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
    """What is added by hand to the finished body: the knife, its grip in the right fist, its blade out of the thumb's side, its edge down."""
    import cthulhu_cultist_knife as knife
    return [knife.mesh()]


def poses(sk):
    """The rig at its extremes, before its clips are keyed (biped.extremes): `check.py cthulhu_cultist --clip extremes`."""
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import cthulhu_cultist_clips
    return cthulhu_cultist_clips.clips(sk, sys.modules[__name__])
