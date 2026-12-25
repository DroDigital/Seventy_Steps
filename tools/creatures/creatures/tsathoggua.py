"""
Tsathoggua (`public/creatures/models/tsathoggua.s7m`; "The Mound": "the very terrible black toad-idol"; "The Whisperer in Darkness": "the
amorphous, toad-like god-creature"): its low skeleton and what the game reads of its body. Sheet: docs/creature_models/tsathoggua.md
(Phase 15 decision 6: the paired lids, the soft furred back, the narrower flop, the tongue, pool and suction brackets).

Its body was generated with Tripo AI (the sheet has the task) and brought unrigged (tripo_body.py --ahead x): a massive seated black toad,
short dark fur over its shoulders and back, sleepy heavy lids, a broad slack mouth, small forefeet set apart and the hind legs folded
into its flanks. tsathoggua_body.py closes it, clears the slime Tripo spread about it and cuts the mouth; the skeleton is the module's
own, fitted to it: a trunk of three bones, the head with its jaw, two lids and two cheeks, the throat and the slack belly (these four
swell: `SCALES`), the forelimbs from the shoulder blade to the forefoot, the folded hind legs, and the tongue's chain of eight bones
(tsathoggua_tongue.py) stowed in the mouth. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import tsathoggua_body as made_by
import tsathoggua_ears as ears
import tsathoggua_tongue as tongue

ID = 'tsathoggua'
PLAN = 'jointed'
KIND = 'horror'
HEIGHT, RADIUS = 3.6, 2.16  # data/bodies.ts (the sheet's H / R)
OVER = 0.4  # the bat ears' tips above its capsule (its entity's `model.over`)
TRIS = (14000, 7000, 3000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the black-brown of its hide
SKINS = ['base']
VIEW = (8.0, (0.0, 1.8, 0.3))
DENSITY = {'head': 1.35, 'jaw': 1.25, 'lidL': 1.35, 'lidR': 1.35, 'cheekL': 1.2, 'cheekR': 1.2, 'throat': 1.12}
EXTRA_TRIS = 600  # the tongue

J = {  # joints at rest on the grown body, metres (the left side; the right is its mirror)
    'hips': (0.0, 1.15, -0.35), 'spine': (0.0, 1.6, 0.3), 'chest': (0.0, 2.25, 0.75), 'head': (0.0, 2.72, 0.95), 'snout': (0.0, 2.8, 2.45),
    'jaw': (0.0, 2.52, 1.05), 'chin': (0.0, 2.45, 2.45),
    'eye': (0.68, 2.97, 1.95), 'cheek': (0.95, 2.48, 1.5), 'throat': (0.0, 2.3, 1.75), 'throatEnd': (0.0, 2.12, 2.05),
    'belly': (0.0, 1.25, 1.4), 'bellyEnd': (0.0, 0.55, 1.65),
    # an arm: the blade's top -> shoulder -> elbow -> wrist -> the claws' tips on the ground (long, a sloth's, the hands set wide)
    'fore': ((0.8, 2.4, 0.45), (1.35, 2.3, 0.45), (1.8, 1.3, 0.12), (1.78, 0.32, 0.7), (2.12, 0.03, 1.18)),
    # a hind leg, folded under the belly: hip -> knee (forward and out) -> ankle (back under it) -> the toes' tips, in front
    'hind': ((0.65, 0.95, -0.2), (1.15, 0.75, 0.8), (0.95, 0.25, 0.55), (0.88, 0.02, 1.42)),
}


def mx(p):
    return (-p[0], p[1], p[2])


class _Shaped:
    """The body built on (tsathoggua_body.shaped), as tripo.clay reads one: its points."""

    @property
    def P(self):
        return made_by.shaped()[0]


SHAPED = _Shaped()


class Toad(tripo.Fitted):
    """Its skeleton weighted to the body by region (tsathoggua_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, SHAPED.P)
            self._near = cKDTree(SHAPED.P)
        return self._w

    @property
    def body(self):
        return SHAPED


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['head'])
    sk.bone('head', 'chest', J['head'], J['snout'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'], kin=('throat',))  # (the jaw folds over the throat under it)
    sk.bone('throat', 'chest', J['throat'], J['throatEnd'], kin=('belly',))
    sk.bone('belly', 'spine', J['belly'], J['bellyEnd'])
    for s, f in (('L', lambda p: p), ('R', mx)):
        eye = np.asarray(f(J['eye']))
        sk.bone('lid' + s, 'head', tuple(eye), tuple(eye + [0.0, 0.0, 0.2]), kin=('spine',))
        cheek = np.asarray(f(J['cheek']))
        sk.bone('cheek' + s, 'head', tuple(cheek), tuple(cheek + [0.2 * (1 if s == 'L' else -1), 0.0, 0.05]), kin=('spine',))
        sk.bone('ear' + s, 'head', *ears.joints(1.0 if s == 'L' else -1.0), kin=('spine',))  # (the bat ear, on its own bone: it twitches)
        top, sh, el, wr, toe = (f(p) for p in J['fore'])
        sk.bone('scap' + s, 'chest', top, sh, kin=('spine',))  # (a limb lies against the flank and the belly it is set in)
        sk.bone('arm' + s, 'scap' + s, sh, el, kin=('spine',))
        sk.bone('fore' + s, 'arm' + s, el, wr, kin=('spine',))
        sk.bone('hand' + s, 'fore' + s, wr, toe, kin=('spine',))
        hip, kn, an, toe = (f(p) for p in J['hind'])
        sk.bone('thigh' + s, 'hips', hip, kn, kin=('spine',))
        sk.bone('shin' + s, 'thigh' + s, kn, an, kin=('spine',))
        sk.bone('foot' + s, 'shin' + s, an, toe, kin=('spine',))
    for name, parent, a, b in tongue.bones():
        sk.bone(name, parent, a, b, kin=('throat', 'spine', 'head'))  # (it lies inside the mouth: its floor, the throat under it)
    sk.__class__ = Toad
    return sk


def body():
    return made_by.shaped()


def extras(sk, body_p, body_t):
    return tongue.made()


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules), and the tongue's own."""
    c = tripo.clay(skeleton(), SHAPED, skip=tuple(tongue.NAMES))
    for name, _, a, b in tongue.bones():
        c.cone(name, np.asarray(a), np.asarray(b), 0.09, 0.09)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face, the lids, the mouth's rim."""
    names = np.array(sk.names)[owner]
    return 0.25 * np.isin(names, ['head', 'jaw', 'lidL', 'lidR', 'cheekL', 'cheekR'])


TIP = tongue.joints()[-1]
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.68, 2.97, 2.1)), 'eyeR': ('head', (-0.68, 2.97, 2.1)), 'crown': ('head', (0.0, 3.55, 1.0)),
    'mouth': ('jaw', (0.0, 2.56, 2.5)),  # the lower lip's middle: where the slime and the breath leave
    'chin': ('jaw', (0.0, 2.42, 2.4)), 'throat': ('throat', (0.0, 2.12, 2.05)),
    'tongueTip': (tongue.NAMES[-1], tuple(TIP)),
    'belly': ('belly', (0.0, 0.5, 1.68)), 'breast': ('chest', (0.0, 1.75, 1.62)),
    'cheekL': ('cheekL', (1.2, 2.5, 1.55)), 'cheekR': ('cheekR', (-1.2, 2.5, 1.55)),
    'handL': ('handL', (2.0, 0.0, 1.05)), 'handR': ('handR', (-2.0, 0.0, 1.05)),  # its contacts: the hands, and the hind feet
    'footL': ('footL', (0.88, 0.0, 1.35)), 'footR': ('footR', (-0.88, 0.0, 1.35)),  # (render/models/modelSteps.ts: 'hand' is a fore)
    'haunchL': ('thighL', (1.3, 0.8, 0.75)), 'haunchR': ('thighR', (-1.3, 0.8, 0.75)),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'tsath_tongue': ('tongueTip',),
    'tsath_belly': ('belly', 'breast'),
    'tsath_slumber': ('chin', 'breast', 'belly'),
    'tsath_gulp_burst': ('throat', 'chin', 'breast'),
}
LOOSES = {'tsath_slime': 'mouth'}  # (the review: the eyeglob leaves the mouth 2.16 m up and 2.46 m ahead)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'mass': ['root', 'hips', 'spine'],
    'chest': ['chest'],
    'belly': ['belly'],
    'throat': ['throat'],
    'head': ['head', 'lidL', 'lidR', 'cheekL', 'cheekR', 'earL', 'earR'],
    'jaw': ['jaw'],
    'tongue': list(tongue.NAMES),
    'forefootL': ['scapL', 'armL', 'foreL', 'handL'], 'forefootR': ['scapR', 'armR', 'foreR', 'handR'],
    'haunchL': ['thighL', 'shinL', 'footL'], 'haunchR': ['thighR', 'shinR', 'footR'],
}
SOFT_PARTS = ('belly', 'throat')  # (they settle over what is under them: the self-hit pass lets them lie on it)
SCALES = ['cheekL', 'cheekR', 'throat', 'belly']
SEVER = {}  # its death (bossDeathsDeep.ts `tsathoggua`) has no `gore`: it spreads and oozes, nothing is cut away
CHAINS = []
FOLLOW = [(tuple(tongue.NAMES), 2, 0.4)]
FOLLOW_SKIP = ('tsath_tongue',)
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'spine', 'chest', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'throat', 'belly', 'lidL', 'lidR', 'cheekL', 'cheekR', 'earL', 'earR', *tongue.NAMES],
        )
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True):
    """The carried pose: seated, the forefeet planted apart, the hind legs folded under, the mouth shut."""
    b = limbs(sk).rest()
    for s, m in (('L', 1.0), ('R', -1.0)):
        b['elbow' + s] = (0.4 * m, 0.0, -1.0)
        b['knee' + s] = (0.6 * m, 0.4, 1.0)
    return b


CARRY = {}


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import tsathoggua_clips
    return tsathoggua_clips.clips(sk, sys.modules[__name__])
