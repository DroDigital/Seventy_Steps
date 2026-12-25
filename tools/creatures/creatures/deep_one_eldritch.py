"""
The Deep One's eldritch form ("The Shadow over Innsmouth"): its skeleton and what the game reads of its body. The sheet is docs/creature_models/deep_one.md
("Its eldritch form"). The author, 2026-12-24: "The deep one eldritch looks exactly the same like the normal one", then "only from the tale" and "you could
just use the same deep one but remodel and texture it a little bit in code". So it is the Deep One's own body (deep_one.py), rig, weights and texture,
remodelled in deep_one_eldritch_shape.py from the lean, fish-like one to what else the tale calls them: "half ichthyic and half batrachian", "blasphemous
fish-frogs". "Them things never died excep' they was kilt violent": this is one that has gone on growing. It squats on all four as a toad does ("sometimes on
two legs and sometimes on four") and rears to strike. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import deep_one as lean
import deep_one_eldritch_shape as shape
import deep_one_eldritch_webs as webs
import tripo
from hands_facing import Hands, facing, mirrored

ID = 'deep_one_eldritch'
PLAN = 'jointed'
HEIGHT, RADIUS = lean.HEIGHT, lean.RADIUS  # the same capsule as the Deep One's
EXTRA_TRIS = webs.TRIS
TRIS = (8000 + EXTRA_TRIS, 3600 + EXTRA_TRIS, 1500 + EXTRA_TRIS)
PAGE = 512
OWN_MATTER = True
SKINS = ['base']
SEAMS = lean.SEAMS
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.1, 'handR': 1.1, 'gillL': 1.3, 'gillR': 1.3}
SPARE_FIRST = 2.4

J = {  # the lean one's joints, each carried where its bone's stretch takes it (deep_one_eldritch_shape.at), metres
    'hips': (0.0, 1.112, -0.239), 'spine': (0.0, 1.204, -0.194), 'chest': (0.0, 1.306, -0.146), 'neck': (0.0, 1.682, 0.083),
    'head': (0.0, 1.717, 0.28), 'crown': (0.0, 1.949, 0.333), 'clav': (0.126, 1.591, -0.008), 'shoulder': (0.42, 1.583, -0.039),
    'elbow': (0.688, 1.261, -0.129), 'wrist': (0.866, 0.98, 0.089), 'knuckle': (0.999, 0.734, 0.282),
    'f1': ((0.971, 0.743, 0.32), (0.956, 0.339, 0.401)), 'f2': ((1.026, 0.723, 0.243), (1.087, 0.299, 0.267)),
    'th': ((0.84, 0.879, 0.218), (0.757, 0.587, 0.473)), 'palm': lean.J['palm'],
    'thigh': (0.221, 1.083, -0.228), 'knee': (0.31, 0.663, -0.001), 'ankle': (0.303, 0.266, -0.295), 'heel': -0.385,
    'ball': (0.402, 0.058, -0.026), 'toe': (0.402, 0.034, 0.281), 'jaw': (0.0, 1.65, 0.313), 'chin': (0.0, 1.574, 0.619),
}
GILLS = {'L': ((0.356, 1.682, 0.167), (0.436, 1.622, 0.062)), 'R': ((-0.356, 1.682, 0.167), (-0.436, 1.622, 0.062))}
THROAT = ((0.0, 1.574, 0.326), (0.0, 1.525, 0.496))
EYES = {'L': (0.2657, 1.8196, 0.4637), 'R': (-0.2434, 1.8211, 0.4648)}  # each ball's middle
EYE_R = 0.0845


def _own(sk):
    for s, (a, b) in GILLS.items():
        sk.bone('gill' + s, 'neck', a, b, kin=('head', 'chest'))
    sk.bone('throat', 'jaw', *THROAT, kin=('neck', 'head'))


def made():
    """The remodelled body, wearing the Deep One's texture."""
    return shape.made()[0]


class Swimmer(tripo.Fitted):
    """Its skeleton, its skin held as the lean one's is, point for point."""

    @property
    def body(self):
        return made()

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = shape.made()[1]
            self._near = cKDTree(made().P)
        return self._w


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Swimmer
    return sk


def body():
    return made().welded()


def clay():
    """A capsule about what each bone holds of the body; each forearm's ending short of the wrist, as the Deep One's."""
    c = tripo.clay(skeleton(), made())
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.b - d * (0.03 / np.linalg.norm(d))
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face and its great eyes, the gills, the keel of scales."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.25)
    keel = np.isin(names, ['neck', 'chest', 'spine', 'hips']) & (np.abs(points[:, 0]) < 0.12) & (points[:, 2] < -0.2)
    return 0.2 * (face | np.isin(names, ['gillL', 'gillR'])) + 0.1 * keel


def extras(sk, body_p, body_t):
    return webs.pieces()


mx = lean.mx
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.7 + np.array(J['palm']) * 0.05
_TIP = np.array(J['f1'][1])
_EYE = (0.29, 1.82, 0.54)  # the balls' fronts
ANCHORS = {
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.645, 0.63)), 'mouth': ('jaw', (0.0, 1.603, 0.568)), 'brow': ('head', (0.0, 1.8, 0.54)),
    'gillL': ('gillL', (0.42, 1.65, 0.1)), 'gillR': ('gillR', (-0.42, 1.65, 0.1)),
    'palmL': ('handL', tuple(_PALM)), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', tuple(_TIP)), 'clawR': ('f1R', mx(_TIP)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])), 'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])), 'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ball'][0], 0.0, 0.05)), 'footR': ('footR', mx((J['ball'][0], 0.0, 0.05))),
    'belly': ('spine', (0.0, 1.2, 0.3)),
}

STRIKES = lean.STRIKES
LOOSES = lean.LOOSES
BORROWS = lean.BORROWS
PARTS = lean.PARTS
SEVER = lean.SEVER

CHAINS = [  # what never rests: "palpitating gills", and the pouch at the throat
    {'bones': ['gillL'], 'stiff': 34.0, 'damp': 4.0, 'weight': 0.5, 'sway': [2.6, 1.0]},
    {'bones': ['gillR'], 'stiff': 34.0, 'damp': 4.0, 'weight': 0.5, 'sway': [2.6, 1.13]},
    {'bones': ['throat'], 'stiff': 36.0, 'damp': 4.5, 'weight': 0.5, 'sway': [2.0, 0.47]},
]
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.5)]
FOLLOW_SKIP = ('deep_gout',)  # (its mouth is where the game looses the water, on that frame: check.py)

CARRY = {}  # (its squat is the base pose's own: nothing is laid under a clip's keys)
FLAT = {'L': facing((0.0, -1.0, 0.12), (0.34, 0.0, 1.0)), 'R': mirrored(facing((0.0, -1.0, 0.12), (0.34, 0.0, 1.0)))}  # a paw set flat, its fingers ahead and out
_RIGS = {}


class Rig(biped.Rig):
    """The biped's solver, each hand then turned to its facing (hands_facing.py) where a clip keys one."""

    def __init__(self, sk):
        super().__init__(sk, J, free=('gillL', 'gillR', 'throat'))
        self.hands = Hands(sk, J['wrist'], J['knuckle'], J['palm'])

    def solve(self, sk, ch, carry=None):
        rot, pos, said = super().solve(sk, ch, carry)
        for s in 'LR':
            if 'face' + s in ch:
                self.hands.set(s, ch.v('face' + s), rot)
        return rot, pos, said


def rig(sk):
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = Rig(sk)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=True):
    """The carried pose: squatting on its haunches as a toad does, the knees up and out beside the hanging belly, the long arms propped before it, the
    webbed paws flat on the ground and the broad head lifted."""
    b = rig(sk).rest()
    b.update(hips=(0.0, -0.58, -0.15), hips_rot=(18.0, 0.0, 0.0), spine=(4.0, 0.0, 0.0), chest=(4.0, 0.0, 0.0), neck=(-12.0, 0.0, 0.0), head=(-16.0, 0.0, 0.0))
    b['handL'], b['handR'] = np.array([0.57, 0.13, 0.27]), np.array([-0.57, 0.13, 0.27])
    b['elbowL'], b['elbowR'] = (0.9, 0.1, -0.7), (-0.9, 0.1, -0.7)
    b['faceL'], b['faceR'] = FLAT['L'].copy(), FLAT['R'].copy()
    b['wristL'], b['wristR'] = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (-36.0,), (-36.0,), (-12.0,), (-12.0,)
    b['footL'], b['footR'] = np.array([0.42, J['ankle'][1], -0.30]), np.array([-0.42, J['ankle'][1], -0.30])
    b['kneeL'], b['kneeR'] = (1.0, 0.5, -0.05), (-1.0, 0.5, -0.05)  # (out past the arms, which stand between them)
    b['footL_rot'], b['footR_rot'] = (0.0, 14.0, 0.0), (0.0, -14.0, 0.0)
    return b


def solve(sk, ch):
    return rig(sk).solve(sk, ch, CARRY)


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import deep_one_eldritch_clips
    return deep_one_eldritch_clips.clips(sk, sys.modules[__name__])
