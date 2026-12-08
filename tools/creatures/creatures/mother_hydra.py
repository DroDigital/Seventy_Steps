"""
Mother Hydra ("The Shadow over Innsmouth"): her skeleton and what the game reads of her body. The sheet is
docs/creature_models/mother_hydra.md, her table docs/CREATURE_REVIEWS.md §12 (decided 2026-12-06, amended by the author 2026-12-07).
The tale names her once ("the children shud never die, but go back to the Mother Hydra an' Father Dagon what we all come from onct")
and describes nothing of her; so she is the body the tale gives her kind, at her size: "their predominant colour was a greyish-green,
though they had white bellies. They were mostly shiny and slippery, but the ridges of their backs were scaly. Their forms vaguely
suggested the anthropoid, while their heads were the heads of fish, with prodigious bulging eyes that never closed. At the sides of
their necks were palpitating gills, and their long paws were webbed. They hopped irregularly, sometimes on two legs and sometimes on
four." Four limbs, two eyes, no tentacle, no second head.

Her body was generated with Tripo AI from those words on the author's account (2026-12-07; the sheet has the prompt and the task ids):
tripo_body.py brings the rigged download to build/mother_hydra/body.npz, and tripo.py reads it. The skeleton is fitted to the body (the
author's rule, docs/DECISIONS.md 2026-12-06): `J` is Tripo's joints read into the biped kit's frame (tripo.Body.frame), the skin is
Tripo's weights, and the jaw, the gills' frills and the throat, which Tripo's rig has not, are added by hand. A colossus, 10.5 m
(data/bodies.ts): the kits hold a man's metres in their footwork and reaches, so her joints and every clip are written for a body 1.8 m
tall (`Unit`, `USK`), and what the tools and the game read is that times K. Her left is +x, she faces +z.
"""

from __future__ import annotations

import numpy as np

import biped
import tripo

ID = 'mother_hydra'
PLAN = 'jointed'
HEIGHT, RADIUS = 10.5, 3.15  # data/bodies.ts: her assembly's scale, kept (decided 2026-12-06)
K = HEIGHT / 1.8  # how many times a man's measure
KIND = 'horror'  # (check.py's budget: no colossus's is written there; she is held to a horror's 20,000 triangles and one 1024 px page)
TRIS = (19000, 9000, 3600)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta: the game tones it to its realm from that, not from its sprite's, and its wounds throw it (build.py)
SKINS = ['base']
VIEW = (2.7 * K, (0.0, 0.9 * K, 0.2 * K))  # (check.py's and build.py's pictures)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.2, 'handR': 1.2}

J = {  # her joints at rest, the left side's, at a man's measure: Tripo's rig read on the body (tripo.Body.frame), divided by K
    'hips': (0.0, 0.837, -0.25), 'spine': (0.0, 0.995, -0.158), 'chest': (0.0, 1.129, -0.102), 'neck': (0.0, 1.487, 0.046),
    'head': (0.0, 1.515, 0.236), 'crown': (0.0, 1.793, 0.284), 'clav': (0.077, 1.343, 0.06), 'shoulder': (0.323, 1.462, -0.067),
    'elbow': (0.643, 1.136, -0.299), 'wrist': (0.772, 0.693, -0.103), 'knuckle': (0.807, 0.368, -0.046),
    'f1': ((0.791, 0.375, 0.015), (0.645, 0.065, -0.12)), 'f2': ((0.824, 0.362, -0.107), (0.713, 0.145, -0.228)),
    'th': ((0.714, 0.59, -0.034), (0.585, 0.314, 0.098)), 'palm': (-0.941, -0.133, -0.312),
    'thigh': (0.169, 0.805, -0.253), 'knee': (0.288, 0.492, -0.109), 'ankle': (0.221, 0.264, -0.432), 'heel': -0.553,
    'ball': (0.278, 0.077, -0.288), 'toe': (0.278, 0.046, 0.075),
    # by hand (Tripo's rig has none): the jaw's hinge behind the mouth's corner, its chin under the snout
    'jaw': (0.0, 1.363, 0.274), 'chin': (0.0, 1.243, 0.497),
}

GILLS = {'L': ((0.189, 1.517, 0.18), (0.226, 1.495, 0.123)), 'R': ((-0.189, 1.517, 0.18), (-0.226, 1.495, 0.123))}  # each frill's root and trailing end
THROAT = ((0.0, 1.286, 0.189), (0.0, 1.217, 0.309))  # under the jaw, behind the chin


def _own(sk):
    """Her own bones: the gills' frills at the sides of the neck, and the throat under the jaw (kin to the neck it lies on)."""
    for s, (a, b) in GILLS.items():
        sk.bone('gill' + s, 'neck', a, b, kin=('head', 'chest'))
    sk.bone('throat', 'jaw', *THROAT, kin=('neck', 'head'))


def _ramp(lo, hi, v):
    return np.clip((v - lo) / (hi - lo), 0.0, 1.0)


def _shares(body):
    """What Tripo's rig gave the head and the neck and is the jaw's, the frills' and the throat's (her metres)."""
    p = body.P
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    jaw = _ramp(1.6, 1.9, z) * _ramp(7.88, 7.72, y) * _ramp(6.85, 7.05, y) * _ramp(1.25, 1.0, np.abs(x - 0.35))
    out = [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]
    for s, sign in (('L', 1.0), ('R', -1.0)):
        root = np.array(GILLS[s][0]) * K
        near = _ramp(0.55, 0.3, np.linalg.norm(p - root - [0.15 * sign, 0.0, -0.1], axis=1)) * _ramp(0.75, 0.95, x * sign)
        out += [('head', 'gill' + s, near), ('neck', 'gill' + s, near), ('chest', 'gill' + s, near)]
    a, b = np.array(THROAT[0]) * K, np.array(THROAT[1]) * K
    t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0.0, 1.0)
    throat = _ramp(0.6, 0.35, np.linalg.norm(p - (a + t[:, None] * (b - a)), axis=1)) * (1.0 - jaw)
    return out + [('neck', 'throat', throat), ('head', 'throat', throat * 0.7)]


_BODY = []


def made():
    """The body as Tripo made it, at her height (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, HEIGHT))
    return _BODY[0]


class _Great(tripo.Fitted):
    """Her skeleton at her size, its skin the body's own (tripo.Fitted), the jaw's, frills' and throat's shares given by hand."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)


def _scaled(sk, k):
    out = _Great()
    out.names, out.parent, out.kin = list(sk.names), list(sk.parent), {n: set(v) for n, v in sk.kin.items()}
    out.head = [h * k for h in sk.head]
    out.tail = {n: t * k for n, t in sk.tail.items()}
    return out


USK = biped.skeleton(J, extra=_own)  # at a man's measure: what her clips are keyed on


def skeleton():
    return _scaled(USK, K)


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as her parts' capsules)."""
    return tripo.clay(skeleton(), made())


def spare(sk, points, owner):
    """What the collapse keeps more of: the face, the gills."""
    names = np.array(sk.names)[owner]
    return 0.2 * ((np.isin(names, ['head', 'jaw']) & (points[:, 2] > 1.4)) | np.isin(names, ['gillL', 'gillR']))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE_L, _EYE_R = (0.178, 1.485, 0.446), (-0.05, 1.505, 0.446)  # "prodigious bulging eyes that never closed": the balls' fronts
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.55 + np.array(J['palm']) * 0.04
_TIP = np.array(J['f1'][1])  # the first fingers' tips: the web's edge
UANCHORS = {  # a named point on a bone, in the rest pose, at a man's measure
    'eyeL': ('head', _EYE_L), 'eyeR': ('head', _EYE_R),
    'muzzle': ('head', (0.065, 1.406, 0.557)), 'mouth': ('jaw', (0.051, 1.303, 0.48)), 'brow': ('head', (0.065, 1.594, 0.411)),
    'gillL': ('gillL', (0.207, 1.506, 0.152)), 'gillR': ('gillR', (-0.207, 1.506, 0.152)),
    'palmL': ('handL', tuple(_PALM)), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', tuple(_TIP)), 'clawR': ('f1R', mx(_TIP)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])), 'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])), 'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.01, 0.0, 0.05)), 'footR': ('footR', mx((J['ankle'][0] + 0.01, 0.0, 0.05))),
    'kneeL': ('shinL', tuple(np.array(J['knee']) + [0.0, 0.0, 0.08])), 'kneeR': ('shinR', mx(np.array(J['knee']) + [0.0, 0.0, 0.08])),
    'belly': ('spine', (0.0, 0.926, 0.214)),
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
