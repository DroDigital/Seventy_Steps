"""
The cat from Saturn (The Dream-Quest of Unknown Kadath: "the very large and peculiar cats from Saturn", leagued with the toad-things
of the moon and "notoriously hostile to our earthly cats"): its skeleton and what the game reads of its body. Sheet:
docs/creature_models/cat_from_saturn.md (Phase 16 decisions 2 and 3: a full set of its own; the sprite's black cat with violet eyes,
a size up from any cat of earth and longer in the leg, where the tale gives nothing beyond "very large and peculiar").

Its body was generated with Tripo AI (the sheet has the task) and brought unrigged (tripo_body.py --ahead x); cat_from_saturn_body.py
turns its head back to the front, sets its forequarters on the line of its haunches and weights it by region onto this module's own
skeleton: a cat's four legs (the fore a shoulder blade, the upper arm, the forearm and the paw on its toes; the hind a thigh, the shank,
the long cannon up to the hock and the paw), the trunk, the neck, the skull and its jaw, the two ears, and seven of the tail down to its
hooked tip. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import cat_from_saturn_body as made_by

ID = 'cat_from_saturn'
PLAN = 'jointed'
HEIGHT, RADIUS = 0.66, 0.36  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the black fur
SKINS = ['base']
VIEW = (1.25, (0.0, 0.33, 0.0))
DENSITY = {'head': 1.5, 'jaw': 1.3, 'earL': 1.2, 'earR': 1.2}

J = {  # joints at rest on the body as built (standing square), metres; the legs' alike, the right the left mirrored
    'hips': (0.0, 0.41, -0.15), 'spine': (0.0, 0.42, -0.02), 'chest': (0.0, 0.415, 0.11), 'neck': (0.0, 0.44, 0.25),
    'head': (0.0, 0.525, 0.315), 'snout': (0.0, 0.52, 0.42), 'jaw': (0.0, 0.505, 0.35), 'chin': (0.0, 0.49, 0.405),
    'ear': (0.04, 0.595, 0.335), 'ear_tip': (0.082, 0.662, 0.357),
    'scap': (0.04, 0.47, 0.17), 'shoulder': (0.055, 0.385, 0.29), 'elbow': (0.06, 0.285, 0.245), 'wrist': (0.058, 0.065, 0.296),
    'ftoe': (0.065, 0.005, 0.35),
    'thigh': (0.06, 0.385, -0.14), 'knee': (0.075, 0.285, -0.04), 'hock': (0.09, 0.17, -0.185), 'fetlock': (0.098, 0.035, -0.14),
    'htoe': (0.1, 0.004, -0.09),
    # the tail from the rump down the left haunch to its hooked tip (Tripo let it hang so; it is the tail's own rest)
    'tail': [(0.015, 0.45, -0.19), (0.05, 0.415, -0.228), (0.068, 0.35, -0.257), (0.078, 0.27, -0.278), (0.087, 0.195, -0.293),
             (0.095, 0.135, -0.33), (0.101, 0.112, -0.38), (0.099, 0.138, -0.432)],
}
TAIL = [f'tail{i}' for i in range(1, 8)]


def mx(p):
    return (-p[0], p[1], p[2])


def side(s):
    """A point of the left side's, carried to side `s`."""
    return (lambda p: tuple(p)) if s == 'L' else mx


class _Shaped:
    """The body built on (cat_from_saturn_body.shaped), as tripo.clay reads one: its points."""

    @property
    def P(self):
        return made_by.shaped()[0]


SHAPED = _Shaped()


class Cat(tripo.Fitted):
    """Its skeleton weighted to the body by region (cat_from_saturn_body.weights)."""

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
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['snout'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'], kin=('neck',))
    for s in 'LR':
        f = side(s)
        sk.bone('ear' + s, 'head', f(J['ear']), f(J['ear_tip']))
        sk.bone('scap' + s, 'chest', f(J['scap']), f(J['shoulder']), kin=('spine',))
        sk.bone('arm' + s, 'scap' + s, f(J['shoulder']), f(J['elbow']), kin=('chest',))  # (the upper arm lies in the chest's skin)
        sk.bone('fore' + s, 'arm' + s, f(J['elbow']), f(J['wrist']))
        sk.bone('paw' + s, 'fore' + s, f(J['wrist']), f(J['ftoe']))
        sk.bone('thigh' + s, 'hips', f(J['thigh']), f(J['knee']), kin=('spine',))
        sk.bone('shin' + s, 'thigh' + s, f(J['knee']), f(J['hock']), kin=('hips',))
        sk.bone('meta' + s, 'shin' + s, f(J['hock']), f(J['fetlock']), kin=('thigh' + s,))  # (sat on its haunches the cannon lies by the thigh)
        sk.bone('foot' + s, 'meta' + s, f(J['fetlock']), f(J['htoe']))
    tail = J['tail']
    for i, name in enumerate(TAIL):
        sk.bone(name, 'hips' if i == 0 else TAIL[i - 1], tail[i], tail[i + 1])
    sk.__class__ = Cat
    return sk


def body():
    return made_by.shaped()


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), SHAPED)


def spare(sk, points, owner):
    """What the collapse keeps more of: the face and the ears (the violet eyes lead it), the paws."""
    names = np.array(sk.names)[owner]
    return 0.25 * np.isin(names, ['head', 'jaw', 'earL', 'earR']) + 0.1 * np.isin(names, ['pawL', 'pawR', 'footL', 'footR'])


_EYE = (0.035, 0.548, 0.388)
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)), 'eyes': ('head', (0.0, _EYE[1], _EYE[2])),  # (between them: where the stare leaves)
    'muzzle': ('head', (0.0, 0.515, 0.42)), 'mouth': ('jaw', (0.0, 0.497, 0.405)),  # where the fangs close: what bites
    'crown': ('head', (0.0, 0.6, 0.34)), 'chest': ('chest', (0.0, 0.34, 0.3)),
    'clawL': ('pawL', (0.065, 0.006, 0.355)), 'clawR': ('pawR', (-0.065, 0.006, 0.355)),  # the forepaws' claws
    'handL': ('pawL', (0.062, 0.0, 0.318)), 'handR': ('pawR', (-0.062, 0.0, 0.318)),  # its contacts: the forepaws' pads,
    'footL': ('footL', (0.1, 0.0, -0.11)), 'footR': ('footR', (-0.1, 0.0, -0.11)),  # and the hind paws' (modelSteps.ts)
    'hclawL': ('footL', (0.1, 0.005, -0.087)), 'hclawR': ('footR', (-0.1, 0.005, -0.087)),  # the hind paws' claws
    'tailTip': ('tail7', J['tail'][7]),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'saturn_bite': ('mouth', 'muzzle'), 'saturn_pin': ('clawL', 'clawR', 'handL', 'handR'),
    'saturn_spring': ('clawL', 'clawR', 'mouth'),
    'saturn_rake': ('clawR',), 'saturn_rake_2': ('clawL',),
    'saturn_rake_3': ('hclawL', 'hclawR', 'clawL', 'clawR'),  # it clutches with the forepaws and kicks with the hind
}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips', 'tail1'],
    'chest': ['spine', 'chest', 'scapL', 'scapR'],
    'neck': ['neck'],
    'head': ['head', 'earL', 'earR'],
    'jaws': ['jaw'],  # (named as the moves' `by` names them: jaws, forepawL/R, hindpawL/R, 2026-12-21)
    'forepawL': ['armL', 'foreL', 'pawL'], 'forepawR': ['armR', 'foreR', 'pawR'],
    'hindpawL': ['thighL', 'shinL', 'metaL', 'footL'], 'hindpawR': ['thighR', 'shinR', 'metaR', 'footR'],
    'tail': TAIL[1:],
}
SEVER = {'head': 'kill', 'neck': 'kill', 'hindpawL': 'kill', 'hindpawR': 'kill'}  # the sheet: cap the neck and the haunches

CHAINS = [  # what never rests: the long tail, late behind every turn; the ears a little
    {'bones': ['tail3', 'tail4', 'tail5', 'tail6', 'tail7'], 'stiff': 55.0, 'damp': 6.0, 'weight': 0.15, 'sway': [5.0, 0.7]},
    {'bones': ['earL'], 'stiff': 280.0, 'damp': 15.0, 'weight': 0.0, 'sway': [1.5, 1.3]},
    {'bones': ['earR'], 'stiff': 260.0, 'damp': 14.0, 'weight': 0.0, 'sway': [1.5, 1.1]},
]
FOLLOW = [(('chest', 'neck', 'head'), 2, 0.35), (tuple(TAIL), 2, 0.5)]
FOLLOW_SKIP = ('saturn_bite', 'saturn_pin', 'saturn_spring', 'saturn_rake', 'saturn_rake_2', 'saturn_rake_3')
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'paw' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'earL', 'earR', *TAIL],
        )
    return _LIMBS[id(sk)]


def _pole(a, b, c, back):
    """The way a limb's middle joint points at rest (off the line from its root to its end), and `back` of the way up that line: kept
    where it was made at rest, and turned out of the line, not through it, as the line swings."""
    a, b, c = (np.asarray(v, float) for v in (a, b, c))
    d = (c - a) / np.linalg.norm(c - a)
    off = (b - a) - ((b - a) @ d) * d
    return off / np.linalg.norm(off) - back * d


ELBOW = _pole(J['shoulder'], J['elbow'], J['wrist'], 0.2)  # back, behind the forearm
KNEE = _pole(J['thigh'], J['knee'], J['hock'], 0.2)  # forward, the stifle
PAW = {'L': np.array(J['wrist']), 'R': np.array(mx(J['wrist']))}  # each wrist over its forepaw, as made
HIND = {'L': np.array(J['fetlock']), 'R': np.array(mx(J['fetlock']))}  # each hind paw's heel, as made


def mirror(v, s):
    return np.asarray(v, float) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])


def base(sk, mod=None, hang=True):
    """The carried pose: standing square on its four paws as it was made, the elbows back and the stifles forward."""
    b = limbs(sk).rest()
    for s in 'LR':
        b['hand' + s] = PAW[s].copy()
        b['foot' + s] = HIND[s].copy()
        b['elbow' + s] = mirror(ELBOW, s)
        b['knee' + s] = mirror(KNEE, s)
    return b


CARRY = {}


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import cat_from_saturn_clips
    return cat_from_saturn_clips.clips(sk, sys.modules[__name__])
