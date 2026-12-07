"""
Mother Hydra ("The Shadow over Innsmouth"): her skeleton and what the game reads of her body. The sheet is
docs/creature_models/mother_hydra.md, her table docs/CREATURE_REVIEWS.md §12 (decided 2026-12-06, amended by the author 2026-12-07).
The tale names her once ("the children shud never die, but go back to the Mother Hydra an' Father Dagon what we all come from onct")
and describes nothing of her; so she is the body the tale gives her kind, at her size: "their predominant colour was a greyish-green,
though they had white bellies. They were mostly shiny and slippery, but the ridges of their backs were scaly. Their forms vaguely
suggested the anthropoid, while their heads were the heads of fish, with prodigious bulging eyes that never closed. At the sides of
their necks were palpitating gills, and their long paws were webbed. They hopped irregularly, sometimes on two legs and sometimes on
four." Four limbs, two eyes, no tentacle, no second head. What marks her ancient and the Mother is grown out of those words and the
sea, and listed in the sheet: a heavy, broad build, the gills long frills, the back's ridge tall, the hide crusted with sea growth.

A colossus, 10.5 m (data/bodies.ts): keyed at a man's measure and made K times as great. The kits (biped.py and its kin) hold a man's
metres in their footwork and their reaches, so her joints, her clay and every clip are written for a body 1.8 m tall (`Unit`, `USK`),
and what the tools and the game read (the skeleton, the clay, the anchors, a clip's offsets and strides) is that times K: a pose is
turns, which are the same at any size. Her left is +x, she faces +z.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_clay as anatomy
from rig import Skeleton

ID = 'mother_hydra'
PLAN = 'jointed'
HEIGHT, RADIUS = 10.5, 3.15  # data/bodies.ts: her assembly's scale, kept (decided 2026-12-06)
K = HEIGHT / 1.8  # how many times a man's measure
KIND = 'horror'  # (check.py's budget: no colossus's is written there; she is held to a horror's 20,000 triangles and one 1024 px page)
TRIS = (19000, 9000, 3600)
PAGE = 1024
SKINS = ['base']
STEP = 0.012 * K  # the clay's grid, as fine against her as a man's is against him
VIEW = (2.7 * K, (0.0, 0.9 * K, 0.2 * K))  # (check.py's and build.py's pictures)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.6, 'jaw': 1.4, 'handL': 1.2, 'handR': 1.2}

J = anatomy.digits({  # her joints at rest, the left side's, at a man's measure: crouched and broad, the head low between the shoulders
    'hips': (0.0, 0.84, -0.06), 'spine': (0.0, 0.99, -0.085), 'chest': (0.0, 1.16, -0.07), 'neck': (0.0, 1.38, -0.01),
    'head': (0.0, 1.5, 0.05), 'crown': (0.0, 1.75, 0.1), 'jaw': (0.0, 1.545, 0.1), 'chin': (0.0, 1.49, 0.38),
    'clav': (0.05, 1.35, 0.0), 'shoulder': (0.27, 1.32, -0.03), 'elbow': (0.37, 0.96, -0.05), 'wrist': (0.46, 0.6, 0.0),
    'knuckle': (0.49, 0.46, 0.015), 'palm': (-0.94, -0.336, 0.0),
    'thigh': (0.15, 0.8, -0.05), 'knee': (0.28, 0.46, 0.12), 'ankle': (0.25, 0.1, -0.08), 'heel': -0.17,
    'ball': (0.28, 0.03, 0.18), 'toe': (0.31, 0.02, 0.38),
}, length=0.17, thumb=0.11, breadth=0.07)  # (long webbed paws)

GILLS = {'L': ((0.125, 1.47, 0.0), (0.235, 1.38, -0.13)), 'R': ((-0.125, 1.47, 0.0), (-0.235, 1.38, -0.13))}  # each frill's root and its trailing end
THROAT = ((0.0, 1.47, 0.14), (0.0, 1.4, 0.26))  # the pouch under the jaw


def _own(sk):
    """Her own bones: the gills' frills at the sides of the neck, and the throat under the jaw (kin to the neck it lies on)."""
    for s, (a, b) in GILLS.items():
        sk.bone('gill' + s, 'neck', a, b, kin=('head', 'chest'))
    sk.bone('throat', 'jaw', *THROAT, kin=('neck', 'head'))


class _Great(Skeleton):
    """Her skeleton at her size: the skin shared between bones over as much of her as a man's is of him."""

    def weights(self, points, clay, sigma=0.035 * K, limit=4):
        return Skeleton.weights(self, points, clay, sigma, limit)

    def __reduce__(self):  # (kept as the plain skeleton it is: the self-hit pass's workers read it without this module, hitpool.py)
        return (Skeleton, (), self.__dict__)


def _scaled(sk, k):
    out = _Great()
    out.names, out.parent, out.kin = list(sk.names), list(sk.parent), {n: set(v) for n, v in sk.kin.items()}
    out.head = [h * k for h in sk.head]
    out.tail = {n: t * k for n, t in sk.tail.items()}
    return out


USK = biped.skeleton(J, extra=_own)  # at a man's measure: what her clips are keyed on


def skeleton():
    return _scaled(USK, K)


def clay():
    import mother_hydra_clay
    return mother_hydra_clay.clay(K)


def spare(sk, points, owner):
    """What the collapse keeps more of: the face."""
    names = np.array(sk.names)[owner]
    return 0.03 * (np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.1 * K))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.128, 1.668, 0.215)
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.6 + np.array(anatomy.frame_of(J, 'L')[2]) * 0.02
_TIP = np.array(J['f1'][1])  # the first fingers' tips: the web's edge
UANCHORS = {  # a named point on a bone, in the rest pose, at a man's measure
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.6, 0.4)), 'mouth': ('jaw', (0.0, 1.535, 0.37)), 'brow': ('head', (0.0, 1.7, 0.28)),
    'gillL': ('gillL', (0.17, 1.43, -0.05)), 'gillR': ('gillR', (-0.17, 1.43, -0.05)),
    'palmL': ('handL', tuple(_PALM)), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', tuple(_TIP)), 'clawR': ('f1R', mx(_TIP)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])), 'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])), 'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.01, 0.0, 0.05)), 'footR': ('footR', mx((J['ankle'][0] + 0.01, 0.0, 0.05))),
    'kneeL': ('shinL', tuple(np.array(J['knee']) + [0.0, 0.0, 0.08])), 'kneeR': ('shinR', mx(np.array(J['knee']) + [0.0, 0.0, 0.08])),
    'belly': ('spine', (0.0, 0.98, 0.2)),
}
ANCHORS = {n: (b, tuple(float(v) * K for v in at)) for n, (b, at) in UANCHORS.items()}  # as the game has them: at her size

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'hydra_clasp': ('palmL', 'palmR'), 'hydra_paws': ('clawR', 'palmR'), 'hydra_paws_2': ('clawL', 'palmL'),
    'hydra_hop': ('footL', 'footR', 'belly', 'palmL', 'palmR'), 'hydra_depths_burst': ('palmL', 'palmR', 'clawL', 'clawR'),
}
LOOSES = {'hydra_spit': 'mouth'}  # the gout of sea-water leaves her mouth
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head', 'gillL', 'gillR'],
    'jaw': ['jaw', 'throat'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
SEVER = {}  # (her death is her own, data/bossDeathsDeep.ts: she goes under whole)

CHAINS = [  # what never rests: "palpitating gills", and the throat's pouch
    {'bones': ['gillL'], 'stiff': 30.0, 'damp': 4.0, 'weight': 0.5, 'sway': [1.6, 0.8]},
    {'bones': ['gillR'], 'stiff': 30.0, 'damp': 4.0, 'weight': 0.5, 'sway': [1.6, 0.93]},
    {'bones': ['throat'], 'stiff': 36.0, 'damp': 5.0, 'weight': 0.5, 'sway': [1.2, 0.37]},
]
FOLLOW = [(('chest', 'neck', 'head'), 4, 0.45)]  # the great head comes a little behind the trunk's turn
FOLLOW_SKIP = ('hydra_spit',)  # (her mouth is where the game looses the water, on that frame: check.py)

CARRY = {}  # (she rests as she is carried: crouched)
HANG = {s: tuple(np.array(J['wrist']) * biped.SIDES[s] - np.array(J['shoulder']) * biped.SIDES[s] + [0.09 * biped.SIDES[s][0], 0.08, 0.13]) for s in 'LR'}  # (clear of the knees: a hand's breadth is 0.5 m of her)
_RIG = []


class Unit:
    """Her body at a man's measure, as the kits read a creature's module: what every clip of hers is keyed with."""
    ID, J, CARRY, HANG, ANCHORS, K = ID, J, CARRY, HANG, UANCHORS, K

    @staticmethod
    def rig(sk=None) -> biped.Rig:
        if not _RIG:
            _RIG.append(biped.Rig(USK, J, free=('gillL', 'gillR', 'throat')))
        return _RIG[0]

    @staticmethod
    def base(sk=None, mod=None, hang=True):
        """The carried pose: crouched on two legs, the knees out, the long paws hanging wide, the webs half spread."""
        b = Unit.rig().rest()
        b['elbowL'], b['elbowR'] = (0.9, 0.0, -0.5), (-0.9, 0.0, -0.5)
        b['wristL'], b['wristR'] = (4.0, 0.0, 0.0), (4.0, 0.0, 0.0)
        b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (16.0,), (20.0,), (8.0,), (8.0,)
        b['kneeL'], b['kneeR'] = (0.75, 0.0, 1.0), (-0.75, 0.0, 1.0)
        b['footL_rot'], b['footR_rot'] = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
        for s in 'LR':
            b['hand' + s] = np.array(J['shoulder']) * biped.SIDES[s] + HANG[s]
            if hang:
                b['hang' + s] = np.array(HANG[s])
        return b

    @staticmethod
    def solve(sk, ch):
        return Unit.rig().solve(USK, ch, CARRY)

    @staticmethod
    def limbs(sk=None):
        return Unit.rig().limbs


def solve(sk, ch):
    """A frame's channels (a man's metres) as her bones' turns, and her offsets at her size."""
    rot, pos, said = Unit.solve(USK, ch)
    return rot, {n: np.asarray(v, float) * K for n, v in pos.items()}, said


def poses(sk):
    return biped.extremes(Unit, USK)


def clips(sk):
    import mother_hydra_clips
    return mother_hydra_clips.clips(USK, Unit)
