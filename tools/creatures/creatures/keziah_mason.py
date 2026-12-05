"""
Keziah Mason ("The Dreams in the Witch House"): her skeleton, her clay and what the game reads of her body. The sheet is
docs/creature_models/keziah_mason.md, her table docs/CREATURE_REVIEWS.md §5 (decided 2026-12-05). The tale's crone: "Her bent back,
long nose, and shrivelled chin were unmistakable, and her shapeless brown garments were like those he remembered"; "a little old woman
in rags"; "the crone's withered claws"; her bones "a rather undersized, bent female of advanced years". At the rite she has "a gleaming,
grotesque-hafted knife in her right hand" and "a queerly proportioned pale metal bowl covered with curiously chased designs, and having
delicate lateral handles in her left": she holds both the whole fight (the frames' bowl, the tale's knife; keziah_mason_robe.py makes
them). Her hair is thin and grey (the frames'; the tale is silent). Her faint violet light is the game's (data/bossDeathsWaking.ts and
her realm), not her skin's. A plantigrade biped (biped.py) carried deeply bent (CARRY); her left is +x, she faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from sdf import Clay

ID = 'keziah_mason'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.44, 0.32  # data/bodies.ts: her capsule, undersized and bent (decided 2026-12-05)
OVER = 0.09  # her rest pose, straight, stands 1.53 m and is never drawn: carried bent she stands 1.39 to 1.41 (her entity's `model.over`)
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
EXTRA_TRIS = 544  # of the first level's: the robe's ragged skirts (two bones each), the knife and the bowl, made by hand (extras)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.8, 'jaw': 1.6, 'handL': 1.4, 'handR': 1.4, 'f1L': 1.3, 'f1R': 1.3, 'f2L': 1.3, 'f2R': 1.3, 'thL': 1.2, 'thR': 1.2}

S = 0.875  # her frame against a man of 1.75 m: about 1.54 m to the crown were she to stand straight; she never does


def _s(p):
    return tuple(np.array(p, float) * S)


J = anatomy.digits({  # her joints at rest, the left side's: a small, narrow-shouldered old body
    'hips': _s((0.0, 0.95, -0.01)), 'spine': _s((0.0, 1.09, -0.02)), 'chest': _s((0.0, 1.25, -0.018)), 'neck': _s((0.0, 1.452, -0.012)),
    'head': _s((0.0, 1.56, 0.012)), 'crown': _s((0.0, 1.75, 0.0)), 'jaw': _s((0.0, 1.57, 0.044)), 'chin': _s((0.0, 1.5, 0.112)),
    'clav': _s((0.02, 1.43, 0.03)), 'shoulder': _s((0.172, 1.41, -0.02)), 'elbow': _s((0.27, 1.15, -0.036)), 'wrist': _s((0.36, 0.905, -0.016)),
    'knuckle': _s((0.392, 0.82, -0.008)), 'palm': (-0.906, -0.423, 0.0),
    'thigh': _s((0.092, 0.885, 0.0)), 'knee': _s((0.104, 0.49, 0.028)), 'ankle': _s((0.112, 0.085, -0.03)), 'heel': -0.08 * S,
    'ball': _s((0.118, 0.026, 0.104)), 'toe': _s((0.122, 0.016, 0.168)),
}, length=0.094 * S, breadth=0.036)  # (long withered fingers: "the crone's withered claws")


TAILS = [  # the robe's skirts, hung from the hips to the ground: the thighs push them (biped.Rig), their chains swing them
    ('tailF', _s((0.0, 0.92, 0.17)), _s((0.0, 0.1, 0.27))),
    ('tailB', _s((0.0, 0.92, -0.19)), _s((0.0, 0.1, -0.29))),
    ('tailL', _s((0.2, 0.92, -0.01)), _s((0.3, 0.1, -0.01))),
    ('tailR', _s((-0.2, 0.92, -0.01)), _s((-0.3, 0.1, -0.01))),
]
PUSHES = {'tailF': ('front', 1.0, 2.0), 'tailB': ('back', 0.9, 2.0), 'tailL': ('front', 0.35, 6.0), 'tailR': ('front', 0.35, 6.0)}


def _grip(s):
    """Where a closed hand holds: in the fist, a little out from the palm."""
    along, across, palm = anatomy.frame_of(J, s)
    w, k = np.array(J['wrist']) * biped.SIDES[s], np.array(J['knuckle']) * biped.SIDES[s]
    return w + (k - w) * 0.62 + palm * 0.02, along, across, palm


def _held():
    """The knife's bone (its haft in the right fist, the blade out past the thumb) and the bowl's (its near handle in the left fingers,
    the bowl beside the hand, its mouth up as the arm hangs)."""
    g, along, across, palm = _grip('R')
    knife = (g, g + across * 0.3)
    g, along, across, palm = _grip('L')
    bowl = (g, g + along * 0.1 - palm * 0.08)
    return knife, bowl


KNIFE, BOWL = _held()


def _cloth(sk):
    """The skirts, each kin to both thighs (where the legs stride inside it, the robe is pushed, not pierced); the knife and the bowl,
    each riding the hand that holds it."""
    biped.long_skirts(sk, TAILS)  # (each two bones, folding at the knee: docs/CREATURE_MODELS.md, Motion)
    sk.bone('knife', 'handR', *KNIFE)
    sk.bone('bowl', 'handL', *BOWL)


def skeleton():
    return biped.skeleton(J, extra=_cloth)


def _arm(c, s):
    """A thin old arm in a loose ragged sleeve, the withered hand bare below it."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    sh, el, wr = f(J['shoulder']), f(J['elbow']), f(J['wrist'])
    c.cone('clav' + s, f(_s((0.05, 1.43, -0.03))), f(_s((0.17, 1.395, -0.026))), 0.052, 0.058, k=0.035)
    c.ball('arm' + s, sh + f((0.006, -0.018, 0.0)), 0.06, k=0.03)
    anatomy.limb(c, 'arm' + s, sh, el, 0.058, 0.054, k=0.024)  # the sleeve over a stick of an arm
    c.ball('fore' + s, el + f((0.004, 0.0, -0.012)), 0.054, k=0.018)
    hem = wr + (el - wr) * 0.18
    anatomy.limb(c, 'fore' + s, el, hem, 0.056, 0.074, k=0.022)  # the sleeve widening to its hem
    c.cone('fore' + s, hem, wr + (el - wr) * 0.08, 0.072, 0.066, k=0.006)
    c.cone('fore' + s, hem, wr, 0.022, 0.019, k=0.01)  # the bare wrist, skin and bone
    anatomy.hand(c, J, s, breadth=0.034, thick=0.015, finger=0.0088, knuckles=1.4)  # withered claws: knotted knuckles


def _leg(c, s):
    """A thin old leg under the robe, a soft low shoe."""
    f = lambda p: np.array(p, float) * biped.SIDES[s]  # noqa: E731
    hip, kn, an = f(J['thigh']), f(J['knee']), f(J['ankle'])
    c.ball('thigh' + s, f(_s((0.088, 0.85, -0.05))), (0.078, 0.074, 0.076), k=0.03)
    anatomy.limb(c, 'thigh' + s, hip, kn, 0.068, 0.048, k=0.026)
    c.ball('shin' + s, kn + f((0.0, 0.0, 0.01)), 0.044, k=0.018)
    anatomy.limb(c, 'shin' + s, kn, an + f((0.0, 0.04, 0.0)), 0.046, 0.034, k=0.02)
    anatomy.foot(c, J, s, breadth=0.04, high=0.036, toes=0.04)


def clay() -> Clay:
    c = Clay()
    # a withered trunk in shapeless brown garments: the cloth heaped about the bent shoulders, loose to the skirts
    c.cone('hips', _s((0.0, 0.88, -0.02)), _s((0.0, 0.99, -0.016)), 0.19, 0.18, k=0.045, squash=(1.0, 0.84), across=(1, 0, 0))
    c.cone('spine', _s((0.0, 0.99, -0.016)), _s((0.0, 1.15, -0.012)), 0.17, 0.176, k=0.045, squash=(1.0, 0.82), across=(1, 0, 0))
    c.cone('chest', _s((0.0, 1.15, -0.012)), _s((0.0, 1.36, -0.024)), 0.178, 0.17, k=0.05, squash=(1.0, 0.78), across=(1, 0, 0))
    c.ball('chest', _s((0.0, 1.2, 0.04)), (0.14, 0.11, 0.07), k=0.05)  # the garments sagging over the breast
    c.ball('chest', _s((0.0, 1.38, -0.04)), (0.16, 0.07, 0.1), k=0.045)  # heaped over the shoulders
    c.ball('chest', _s((0.0, 1.3, -0.1)), (0.13, 0.11, 0.08), k=0.05)  # the bent back, its hump
    c.cone('neck', _s((0.0, 1.41, -0.016)), _s((0.0, 1.57, 0.004)), 0.036, 0.034, k=0.03)  # a scrawny neck
    # her face: the long nose, the shrivelled chin come up toward it, the cheeks fallen in
    anatomy.head(c, J, width=0.07, high=0.1, deep=0.092, brow=1.1, nose=1.7, jaw=0.82, ears=1.05, full=0.55, lip=0.55, cheek=1.15)
    hd, ch = np.array(J['head']), np.array(J['chin'])
    face = np.array([0.0, J['crown'][1] - 0.1, hd[2] - 0.012]) + [0.0, -0.045, 0.092 * 0.62]
    c.cone('head', face + [0.0, 0.02, 0.05], face + [0.0, -0.03, 0.082], 0.01, 0.009, k=0.01)  # the nose, long and hooked down at its tip
    c.ball('jaw', ch + [0.0, 0.012, 0.004], (0.019, 0.018, 0.016), k=0.01)  # the chin, small and shrivelled, jutting
    # thin grey hair: close over the skull, straggling down past the ears and the nape in thin locks
    c.ball('head', hd + [0.0, 0.085, -0.03], (0.074, 0.07, 0.08), k=0.02)
    for sx, drop in ((1, 0.13), (-1, 0.15)):
        c.cone('head', hd + [0.064 * sx, 0.06, -0.03], hd + [0.08 * sx, -drop, -0.04], 0.022, 0.012, k=0.02)  # a lock past each ear
    c.cone('head', hd + [0.0, 0.06, -0.07], hd + [0.0, -0.1, -0.09], 0.05, 0.03, k=0.025)  # down the nape
    _arm(c, 'L')
    _arm(c, 'R')
    _leg(c, 'L')
    _leg(c, 'R')
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face, before the hair and the skull."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.02) & (points[:, 1] > 1.3))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = tuple(np.array(_s((0.028, 1.612, 0.078))))
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', _s((0.0, 1.57, 0.148))),  # the face's foremost point, the nose's tip
    'mouth': ('jaw', _s((0.0, 1.53, 0.1))),
    'brow': ('head', _s((0.0, 1.66, 0.09))),
    'palmL': ('handL', tuple(_PALM)),
    'palmR': ('handR', mx(_PALM)),
    'knife': ('knife', tuple(KNIFE[1])),  # the blade's point
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004, 0.0, 0.03)),
    'footR': ('footR', mx((J['ankle'][0] + 0.004, 0.0, 0.03))),
}

KIND = 'horror'
STRIKES = {'keziah_knife': ('knife',), 'keziah_rite': ('knife',), 'keziah_throttle': ('palmL', 'palmR'), 'keziah_yank': ('palmL', 'palmR')}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'robe': ['tailF', 'tailB', 'tailL', 'tailR', 'tailF2', 'tailB2', 'tailL2', 'tailR2'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'knife': ['knife'], 'bowl': ['bowl'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('robe',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the robe's skirts, pushed by the striding legs

SEVER = {}  # (her death is the chain at her throat: no blade parts her)

CHAINS = [  # what never rests: the long heavy skirts of her garments
    {'bones': ['tailF', 'tailF2'], 'stiff': 40.0, 'damp': 6.0, 'weight': 1.0, 'sway': [1.0, 0.2]},
    {'bones': ['tailB', 'tailB2'], 'stiff': 36.0, 'damp': 5.5, 'weight': 1.0, 'sway': [1.2, 0.17]},
    {'bones': ['tailL', 'tailL2'], 'stiff': 44.0, 'damp': 6.0, 'weight': 0.9, 'sway': [0.8, 0.23]},
    {'bones': ['tailR', 'tailR2'], 'stiff': 44.0, 'damp': 6.0, 'weight': 0.9, 'sway': [0.8, 0.19]},
]
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, -0.03, 0.02), 'hips_rot': (8.0, 0.0, 0.0), 'spine': (12.0, 0.0, 0.0), 'chest': (20.0, 0.0, 0.0), 'neck': (8.0, 0.0, 0.0),
         'head': (-30.0, 0.0, 0.0), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 4.0), 'clavR': (0.0, 0.0, 4.0)}  # "her bent back": the back bowed
# deep, the head thrust forward and lifted to look out at what is before her

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.12, -0.42, 0.16), 'R': (-0.11, -0.42, 0.14)}  # each wrist from its shoulder: the arms a little before her, the bowl clear of her skirts


def base(sk, mod=None, hang=True):
    """The carried pose: bent deep, the feet a little apart, the knife in her right fist, the bowl's handle in her left fingers."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (8.0, 0.0, 0.0), (8.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (52.0,), (72.0,), (34.0,), (44.0,)
    b['footL'], b['footR'] = np.array([0.11, J['ankle'][1], -0.02]), np.array([-0.11, J['ankle'][1], -0.03])
    b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -6.0, 0.0), (0.0, 7.0, 0.0)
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
    """What is added by hand: the robe's ragged skirts, the knife and the bowl (keziah_mason_robe.py)."""
    import keziah_mason_robe as robe
    return robe.made()


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import keziah_mason_clips
    return keziah_mason_clips.clips(sk, sys.modules[__name__])
