"""
The zoog (The Dream-Quest of Unknown Kadath: "one sees their weird eyes long before one can discern their small, slippery brown
outlines"; "furtive and secretive", with a "fluttering language"): its skeleton and what the game reads of its body. Sheet:
docs/creature_models/zoog.md (Phase 16 decisions 2 and 3: a full set of its own; the sprite's crouch, big eyes, crest and splayed
hands where the tale is silent).

Its body was generated with Tripo AI (the sheet has the task) and brought unrigged (tripo_body.py --ahead x); zoog_body.py cuts off the
lizard's tail Tripo gave it and weights it by region onto this module's own skeleton: a trunk of three bones raised in a crouch, the
head with its jaw, the pale throat and the crest of spines, long thin arms on splayed hands, and short frog's hind legs folded under it.
It runs on all fours and stands on the hind legs to strike. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import zoog_body as made_by

ID = 'zoog'
PLAN = 'jointed'
HEIGHT, RADIUS = 0.495, 0.27  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles): its long fingers take it
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the wet brown hide
SKINS = ['base']
VIEW = (0.95, (0.0, 0.25, 0.05))
DENSITY = {'head': 1.5, 'jaw': 1.3, 'throat': 1.2, 'crest': 1.2, 'handL': 1.3, 'handR': 1.3}

J = {  # joints at rest on the body as made (crouched on all fours), metres
    'hips': (0.0, 0.15, -0.05), 'spine': (0.0, 0.24, 0.0), 'chest': (0.0, 0.32, 0.055), 'neck': (0.0, 0.38, 0.115), 'head': (0.0, 0.405, 0.165),
    'snout': (0.0, 0.375, 0.305), 'jaw': (0.0, 0.352, 0.19), 'chin': (0.0, 0.338, 0.29),
    'throat': (0.0, 0.31, 0.16), 'throatEnd': (0.0, 0.282, 0.235),
    'crest': (0.0, 0.455, 0.085), 'crestEnd': (0.0, 0.49, 0.19),
    # the arms: collar -> shoulder -> elbow -> wrist -> the middle fingers' tips
    'arm': ((0.045, 0.3, 0.07), (0.1, 0.28, 0.07), (0.198, 0.195, 0.063), (0.214, 0.045, 0.148), (0.216, 0.004, 0.222)),
    # the hind legs: hip -> knee (folded forward and out) -> ankle (back under the haunch) -> the middle toes' tips
    'leg': ((0.055, 0.13, -0.045), (0.122, 0.122, 0.1), (0.078, 0.034, -0.04), (0.112, 0.004, 0.068)),
}


def mx(p):
    return (-p[0], p[1], p[2])


class _Shaped:
    """The body built on (zoog_body.shaped), as tripo.clay reads one: its points."""

    @property
    def P(self):
        return made_by.shaped()[0]


SHAPED = _Shaped()


class Zoog(tripo.Fitted):
    """Its skeleton weighted to the body by region (zoog_body.weights)."""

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
    sk.bone('jaw', 'head', J['jaw'], J['chin'], kin=('throat',))  # (the jaw closes over the throat under it)
    sk.bone('throat', 'neck', J['throat'], J['throatEnd'], kin=('chest', 'jaw'))
    sk.bone('crest', 'head', J['crest'], J['crestEnd'], kin=('neck', 'chest'))
    for s, f in (('L', lambda p: p), ('R', mx)):
        col, sh, el, wr, tip = (f(p) for p in J['arm'])
        sk.bone('clav' + s, 'chest', col, sh, kin=('spine',))
        sk.bone('arm' + s, 'clav' + s, sh, el, kin=('chest', 'spine'))  # (the upper arm lies against the flank it hangs from)
        sk.bone('fore' + s, 'arm' + s, el, wr)
        sk.bone('hand' + s, 'fore' + s, wr, tip)
        hip, kn, an, toe = (f(p) for p in J['leg'])
        sk.bone('thigh' + s, 'hips', hip, kn, kin=('spine', 'shin' + s))  # (a frog's leg folds flat on itself: the thigh lies on the shin)
        sk.bone('shin' + s, 'thigh' + s, kn, an, kin=('hips', 'spine'))
        sk.bone('foot' + s, 'shin' + s, an, toe, kin=('thigh' + s,))
    sk.__class__ = Zoog
    return sk


def body():
    return made_by.shaped()


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), SHAPED)


def spare(sk, points, owner):
    """What the collapse keeps more of: the face (the eyes lead it in the dark), the fingers."""
    names = np.array(sk.names)[owner]
    return 0.25 * np.isin(names, ['head', 'jaw']) + 0.15 * np.isin(names, ['handL', 'handR'])


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.066, 0.405, 0.245)), 'eyeR': ('head', (-0.066, 0.405, 0.245)), 'eyes': ('head', (0.0, 0.405, 0.25)),
    'muzzle': ('head', (0.0, 0.372, 0.31)), 'mouth': ('jaw', (0.0, 0.35, 0.3)), 'crown': ('crest', (0.0, 0.49, 0.16)),
    'throat': ('throat', (0.0, 0.29, 0.22)), 'chest': ('chest', (0.0, 0.27, 0.15)),
    'shoulderL': ('armL', (0.11, 0.28, 0.07)), 'shoulderR': ('armR', (-0.11, 0.28, 0.07)),
    'palmL': ('handL', (0.215, 0.01, 0.185)), 'palmR': ('handR', (-0.215, 0.01, 0.185)),  # the splayed hand's heel and fingers
    'clawL': ('handL', (0.216, 0.004, 0.225)), 'clawR': ('handR', (-0.216, 0.004, 0.225)),
    'handL': ('handL', (0.214, 0.004, 0.16)), 'handR': ('handR', (-0.214, 0.004, 0.16)),  # its contacts: the heel of each hand,
    'footL': ('footL', (0.09, 0.003, 0.0)), 'footR': ('footR', (-0.09, 0.003, 0.0)),  # and the hind foot's sole (modelSteps.ts)
    'hipL': ('thighL', (0.1, 0.15, -0.04)), 'hipR': ('thighR', (-0.1, 0.15, -0.04)),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'zoog_nibble': ('mouth', 'muzzle'), 'zoog_pounce': ('palmL', 'palmR', 'clawL', 'clawR'),
    'zoog_worry': ('clawR', 'palmR'), 'zoog_worry_2': ('clawL', 'palmL'), 'zoog_worry_3': ('mouth', 'muzzle'),
    'zoog_dart': ('mouth', 'muzzle', 'crown'), 'zoog_spring': ('palmL', 'palmR', 'clawL', 'clawR', 'chest'),
}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {  # (named for who performs its blows, data/foeMovesLesser.ts `by`: the mouth, each hand, the throat, the head)
    'hips': ['hips'],
    'chest': ['spine', 'chest'],
    'head': ['neck', 'head', 'crest'],
    'mouth': ['jaw'], 'throat': ['throat'],
    'shoulderL': ['clavL'], 'shoulderR': ['clavR'],
    'armL': ['armL', 'foreL'], 'armR': ['armR', 'foreR'],  # the long arm from the shoulder down,
    'handL': ['handL'], 'handR': ['handR'],  # and the splayed hand on it (severed with it)
    'legL': ['thighL', 'shinL', 'footL'], 'legR': ['thighR', 'shinR', 'footR'],
}
SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'legL': 'kill', 'legR': 'kill'}  # the sheet: cap the neck and the limbs

CHAINS = []
FOLLOW = [(('chest', 'neck', 'head'), 2, 0.3)]
FOLLOW_SKIP = ('zoog_nibble', 'zoog_pounce', 'zoog_worry', 'zoog_worry_2', 'zoog_worry_3', 'zoog_dart', 'zoog_spring')
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('clav' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'throat', 'crest'],
        )
    return _LIMBS[id(sk)]


HAND = {'L': np.array(J['arm'][3]), 'R': np.array(mx(J['arm'][3]))}  # each wrist over its splayed hand, as made
FOOT = {'L': np.array(J['leg'][2]), 'R': np.array(mx(J['leg'][2]))}  # each ankle under its haunch


def _pole(a, b, c, back):
    """The way a limb's middle joint points at rest (off the line from its root to its end), and `back` of the way up that line: kept
    where it was made at rest, and turned up out of the line, not through it, as the line swings forward (a crouch, a leap)."""
    a, b, c = (np.asarray(v, float) for v in (a, b, c))
    d = (c - a) / np.linalg.norm(c - a)
    off = (b - a) - ((b - a) @ d) * d
    return off / np.linalg.norm(off) - back * d


ELBOW = _pole(J['arm'][1], J['arm'][2], J['arm'][3], 0.3)
KNEE = _pole(J['leg'][0], J['leg'][1], J['leg'][2], 0.6)


def base(sk, mod=None, hang=True):
    """The carried crouch: on all fours as it was made, the elbows out, the knees folded forward and out beside the belly."""
    b = limbs(sk).rest()
    for s in 'LR':
        b['hand' + s] = HAND[s].copy()
        b['foot' + s] = FOOT[s].copy()
        b['elbow' + s] = ELBOW * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
        b['knee' + s] = KNEE * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
    return b


CARRY = {}


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import zoog_clips
    return zoog_clips.clips(sk, sys.modules[__name__])
