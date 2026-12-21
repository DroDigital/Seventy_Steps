"""
The ghast (The Dream-Quest of Unknown Kadath: "about the size of a small horse", a face "curiously human despite the absence of a
nose, a forehead, and other particulars"; they "leap on long hind legs like kangaroos", nip and tear with their muzzles and maul with
"hard pointed hooves", cough in gutturals, and die in the light): its skeleton and what the game reads of its body. Sheet:
docs/creature_models/ghast.md (Phase 16 decisions 3 and 4: the kangaroo's hind legs, leaps on them, a cough as it comes).

Its body was generated with Tripo AI (the sheet has the task) and brought unrigged (tripo_body.py --ahead x): pale and upright, the
noseless near-human face with the red eyes, short forelegs curled before the chest on dark clawed forehooves, and long hind legs on
long dark hooves, no tail. The skeleton is the module's own, fitted to the body (ghast_body.py weights it by region): a trunk of three
bones under a hunched neck, the head with its jaw and its throat, short arms, and the long legs of a hopper whose foot lies on the
ground from the hock to the toe. It goes on the hind legs alone. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import ghast_body as made_by

ID = 'ghast'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.21, 0.66  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the pale scabrous hide
SKINS = ['base']
VIEW = (2.3, (0.0, 0.62, 0.1))
DENSITY = {'head': 1.6, 'jaw': 1.4, 'throat': 1.1, 'handL': 1.2, 'handR': 1.2, 'footL': 1.15, 'footR': 1.15}

J = {  # joints at rest on the body as made (upright on the hind legs), metres
    'hips': (0.0, 0.56, -0.06), 'spine': (0.0, 0.68, -0.03), 'chest': (0.0, 0.8, -0.04), 'neck': (0.0, 0.95, -0.065),
    'head': (0.0, 1.02, -0.025), 'snout': (0.0, 1.075, 0.14), 'jaw': (0.0, 1.035, 0.015), 'chin': (0.0, 0.998, 0.11),
    'throat': (0.0, 0.965, -0.005), 'throatEnd': (0.0, 0.99, 0.075),
    # the short arm: collar -> shoulder -> elbow (back at the flank) -> wrist (before the belly) -> the forehoof's tip
    'arm': ((0.04, 0.9, -0.06), (0.154, 0.9, -0.085), (0.19, 0.754, -0.076), (0.114, 0.772, 0.116), (0.077, 0.69, 0.21)),
    # the hind leg: hip -> knee -> hock (high behind the heel) -> the hoof's toe
    'leg': ((0.088, 0.56, -0.05), (0.135, 0.37, -0.015), (0.165, 0.16, -0.17), (0.21, 0.008, -0.005)),
}


def mx(p):
    return (-p[0], p[1], p[2])


class Ghast(tripo.Fitted):
    """Its skeleton weighted to the Tripo body by region (ghast_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, made_by.made().P)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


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
    for s, f in (('L', lambda p: p), ('R', mx)):
        col, sh, el, wr, tip = (f(p) for p in J['arm'])
        sk.bone('clav' + s, 'chest', col, sh, kin=('spine', 'neck'))
        sk.bone('arm' + s, 'clav' + s, sh, el, kin=('chest', 'spine'))  # (the upper arm hangs against the flank)
        sk.bone('fore' + s, 'arm' + s, el, wr, kin=('spine',))
        sk.bone('hand' + s, 'fore' + s, wr, tip)
        hip, kn, hock, toe = (f(p) for p in J['leg'])
        sk.bone('thigh' + s, 'hips', hip, kn, kin=('spine',))
        sk.bone('shin' + s, 'thigh' + s, kn, hock, kin=('hips',))
        sk.bone('foot' + s, 'shin' + s, hock, toe, kin=('thigh' + s,))
    sk.__class__ = Ghast
    return sk


def body():
    return made_by.made().welded()


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), made_by.made())


def spare(sk, points, owner):
    """What the collapse keeps more of: the face (the noseless face and the red eyes are the ghast), the forehooves."""
    names = np.array(sk.names)[owner]
    return 0.3 * np.isin(names, ['head', 'jaw']) + 0.1 * np.isin(names, ['handL', 'handR', 'footL', 'footR'])


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.044, 1.11, 0.093)), 'eyeR': ('head', (-0.044, 1.11, 0.093)),
    'muzzle': ('head', (0.0, 1.06, 0.14)), 'mouth': ('jaw', (0.0, 1.028, 0.122)), 'throat': ('throat', (0.0, 0.982, 0.06)),
    'chest': ('chest', (0.0, 0.85, 0.04)),
    'shoulderL': ('armL', (0.16, 0.9, -0.08)), 'shoulderR': ('armR', (-0.16, 0.9, -0.08)),
    'palmL': ('handL', (0.088, 0.725, 0.185)), 'palmR': ('handR', (-0.088, 0.725, 0.185)),  # the curled forehoof's middle
    'clawL': ('handL', (0.077, 0.69, 0.21)), 'clawR': ('handR', (-0.077, 0.69, 0.21)),  # and its pointed tip
    'footL': ('footL', (0.21, 0.008, -0.04)), 'footR': ('footR', (-0.21, 0.008, -0.04)),  # its contacts: the ball of each long hoof
    'hoofL': ('footL', (0.21, 0.012, 0.0)), 'hoofR': ('footR', (-0.21, 0.012, 0.0)),  # and its toe, what mauls and what flings
    'heelL': ('footL', (0.17, 0.02, -0.19)), 'heelR': ('footR', (-0.17, 0.02, -0.19)),
    'hipL': ('thighL', (0.1, 0.56, -0.05)), 'hipR': ('thighR', (-0.1, 0.56, -0.05)),
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'ghast_nip': ('mouth', 'muzzle'), 'ghast_hooves': ('clawL', 'clawR', 'palmL', 'palmR'), 'ghast_leap': ('muzzle', 'mouth'),
    'ghast_maul': ('muzzle', 'mouth'), 'ghast_maul_2': ('muzzle', 'mouth'), 'ghast_maul_3': ('hoofL', 'hoofR', 'footL', 'footR'),
}
LOOSES = {'ghast_fling': 'hoofR'}  # the splinter kicked back off the right hind hoof (check.py: where the bolt leaves)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest'],
    'head': ['neck', 'head'],
    'muzzle': ['jaw'],
    'throat': ['throat'],
    'shoulderL': ['clavL'], 'shoulderR': ['clavR'],
    'armL': ['armL', 'foreL'], 'armR': ['armR', 'foreR'],
    'forehooveL': ['handL'], 'forehooveR': ['handR'],  # (foeMovesLesser: the hooves blow is by 'forehooves')
    'hindL': ['thighL', 'shinL'], 'hindR': ['thighR', 'shinR'],
    'hindhooveL': ['footL'], 'hindhooveR': ['footR'],  # (and the third maul by 'hindhooves')
}
SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'hindL': 'kill', 'hindR': 'kill'}  # the sheet: cap the neck, shoulders, hips

CHAINS = []
FOLLOW = [(('chest', 'neck', 'head'), 2, 0.3)]
FOLLOW_SKIP = ('ghast_nip', 'ghast_hooves', 'ghast_leap', 'ghast_maul', 'ghast_maul_2', 'ghast_maul_3', 'ghast_fling')
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('clav' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'throat'],
        )
    return _LIMBS[id(sk)]


HAND = {'L': np.array(J['arm'][3]), 'R': np.array(mx(J['arm'][3]))}  # each wrist before the belly, as made
FOOT = {'L': np.array(J['leg'][2]), 'R': np.array(mx(J['leg'][2]))}  # each hock behind its heel


def _pole(a, b, c, back):
    """The way a limb's middle joint points at rest (off the line from its root to its end), and `back` of the way up that line."""
    a, b, c = (np.asarray(v, float) for v in (a, b, c))
    d = (c - a) / np.linalg.norm(c - a)
    off = (b - a) - ((b - a) @ d) * d
    return off / np.linalg.norm(off) - back * d


ELBOW = _pole(J['arm'][1], J['arm'][2], J['arm'][3], 0.2)
KNEE = _pole(J['leg'][0], J['leg'][1], J['leg'][2], 0.2)


def base(sk, mod=None, hang=True):
    """The carried stance: up on the hind legs as it was made, the forelegs curled before the chest, the elbows back at the flanks."""
    b = limbs(sk).rest()
    for s in 'LR':
        m = [1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0]
        b['hand' + s] = HAND[s].copy()
        b['foot' + s] = FOOT[s].copy()
        b['elbow' + s] = ELBOW * m
        b['knee' + s] = KNEE * m
    return b


CARRY = {}


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import ghast_clips
    return ghast_clips.clips(sk, sys.modules[__name__])
