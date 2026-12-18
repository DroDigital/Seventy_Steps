"""
The Gyaa-yothn ("The Mound": "great floundering white things, with black fur on their backs, a rudimentary horn in the centre of their
foreheads"; their gait "surprisingly even and regular"): its four-legged skeleton and what the game reads of its body. Sheet:
docs/creature_models/gyaa_yothn.md (Phase 15 recommendations: the furred load animal, one small central horn, a black pelt).

Its body was generated with Tripo AI (the sheet has the task) and brought unrigged (tripo_body.py --ahead x): a low, broad, white beast
of burden, the black pelt heaped over its shoulders and down its back, an ox's blunt face with heavy lips and one stub of horn on the
brow. The skeleton is the module's own, fitted to the body (gyaa_yothn_body.py weights it by region): a trunk of four bones, the head
with its jaw and the horn's boss, and four legs, the fore carried by the shoulder blades. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import jointed
import tripo
from rig import Skeleton

import gyaa_yothn_body as made_by

ID = 'gyaa_yothn'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.65, 0.9  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the white and the black of its own hide
SKINS = ['base']
VIEW = (3.4, (0.0, 0.85, 0.0))
DENSITY = {'head': 1.3, 'jaw': 1.2, 'brow': 1.2}

J = {  # joints at rest on the grown body (gyaa_yothn_body.made), metres; each side's own (the body stands as it was made, mid-stride)
    'hips': (0.0, 1.05, -0.62), 'spine': (0.0, 1.1, -0.15), 'chest': (0.0, 1.15, 0.3), 'neck': (0.0, 1.18, 0.55), 'head': (0.0, 1.22, 0.7),
    'snout': (0.0, 0.9, 1.02), 'jaw': (0.0, 0.98, 0.8), 'chin': (0.0, 0.8, 0.98),
    'horn': (0.075, 1.2, 0.93), 'hornTip': (0.08, 1.25, 0.975),  # the stub on the brow, a little to its left as the head was made turned
    # the forelegs: blade top -> shoulder -> elbow -> knee -> the pad's toe on the ground
    'foreL': ((0.16, 1.25, 0.32), (0.23, 0.92, 0.34), (0.225, 0.55, 0.3), (0.225, 0.27, 0.36), (0.23, 0.0, 0.43)),
    'foreR': ((-0.16, 1.25, 0.3), (-0.23, 0.92, 0.33), (-0.22, 0.55, 0.32), (-0.225, 0.27, 0.335), (-0.236, 0.0, 0.37)),
    # the hind legs: hip -> stifle -> hock -> the pad's toe
    'hindL': ((0.2, 1.0, -0.74), (0.205, 0.62, -0.85), (0.206, 0.3, -0.935), (0.224, 0.0, -0.83)),
    'hindR': ((-0.17, 1.0, -0.62), (-0.157, 0.62, -0.69), (-0.157, 0.3, -0.71), (-0.2, 0.0, -0.53)),
}


class Beast(tripo.Fitted):
    """Its skeleton weighted to the Tripo body by region (gyaa_yothn_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, J)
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
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    sk.bone('brow', 'head', J['horn'], J['hornTip'])
    for s in 'LR':
        top, sh, el, kn, toe = J['fore' + s]
        sk.bone('scap' + s, 'chest', top, sh, kin=('spine',))  # (the blade slides on the ribs; the elbow rides against the brisket)
        sk.bone('arm' + s, 'scap' + s, sh, el, kin=('chest', 'spine'))
        sk.bone('fore' + s, 'arm' + s, el, kn)
        sk.bone('pad' + s, 'fore' + s, kn, toe)
        hip, st, hock, toe = J['hind' + s]
        sk.bone('thigh' + s, 'hips', hip, st, kin=('spine',))
        sk.bone('shin' + s, 'thigh' + s, st, hock)
        sk.bone('foot' + s, 'shin' + s, hock, toe)
    sk.__class__ = Beast
    return sk


def body():
    return made_by.made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); each shoulder blade's
    ending 8 cm short of the shoulder's joint, so that a blade across the top of the foreleg takes the leg (the sheet: the upper legs
    sever), not the blade under the hump (modelGore.ts)."""
    c = tripo.clay(skeleton(), made_by.made())
    for p in c.prims:
        if p.bone in ('scapL', 'scapR'):
            d = p.b - p.a
            p.b = p.b - d * (0.08 / np.linalg.norm(d))
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of: the face, the horn's boss."""
    names = np.array(sk.names)[owner]
    return 0.2 * np.isin(names, ['head', 'jaw', 'brow'])


def mx(p):
    return (-p[0], p[1], p[2])


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.12, 1.18, 0.84)), 'eyeR': ('head', (-0.1, 1.18, 0.85)),
    'muzzle': ('head', (0.0, 0.9, 1.04)), 'mouth': ('jaw', (0.0, 0.81, 0.99)), 'crown': ('head', (0.0, 1.4, 0.76)),
    'hornTip': ('brow', J['hornTip']),
    'chest': ('chest', (0.0, 0.76, 0.62)),  # the breast between the forelegs: what bolts into a man
    'shoulderL': ('scapL', (0.36, 1.02, 0.36)), 'shoulderR': ('scapR', (-0.36, 1.02, 0.34)),
    'flankL': ('spine', (0.4, 0.92, -0.25)), 'flankR': ('spine', (-0.4, 0.92, -0.25)),
    'hipL': ('thighL', (0.32, 0.95, -0.72)), 'hipR': ('thighR', (-0.3, 0.95, -0.62)),
    'handL': ('padL', (0.23, 0.0, 0.43)), 'handR': ('padR', (-0.236, 0.0, 0.37)),  # its contacts: the forepads, and the hind
    'footL': ('footL', (0.224, 0.0, -0.83)), 'footR': ('footR', (-0.2, 0.0, -0.53)),  # (render/models/modelSteps.ts: 'hand' is a fore)
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'gyaa_nip': ('mouth', 'muzzle'), 'gyaa_brow': ('hornTip', 'crown', 'muzzle'), 'gyaa_bolt': ('chest', 'muzzle', 'hornTip'),
    'gyaa_lean': ('shoulderL', 'flankL', 'chest'), 'gyaa_lean_2': ('hipR', 'flankR', 'shoulderR'),
}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'brow': ['brow'],
    'shoulderL': ['scapL'], 'shoulderR': ['scapR'],  # the blade under the black hump
    'legFL': ['armL', 'foreL', 'padL'], 'legFR': ['armR', 'foreR', 'padR'],  # the foreleg from its upper leg down
    'hipL': ['thighL', 'shinL', 'footL'], 'hipR': ['thighR', 'shinR', 'footR'],  # the hip's upper leg and the hind leg below it
}
SEVER = {'head': 'kill', 'legFL': 'kill', 'legFR': 'kill', 'hipL': 'kill', 'hipR': 'kill'}  # the sheet: the neck and the upper legs

CHAINS = []
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.25)]
FOLLOW_SKIP = ('gyaa_nip', 'gyaa_brow', 'gyaa_bolt', 'gyaa_lean', 'gyaa_lean_2')
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk,
            trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'pad' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', 'brow'],
        )
    return _LIMBS[id(sk)]


HAND = {'L': np.array([0.225, 0.27, 0.36]), 'R': np.array([-0.225, 0.27, 0.36])}  # each knee squared under the shoulders
FOOT = {'L': np.array([0.19, 0.3, -0.84]), 'R': np.array([-0.19, 0.3, -0.72])}  # each hock under its own hip (the body was made
# mid-stride, the right hind's hip ahead of the left's)


def base(sk, mod=None, hang=True):
    """The carried stance: four pads planted square and apart, the weight over the forefeet, the head low and the lower lip hanging."""
    b = limbs(sk).rest()
    for s, m in (('L', 1.0), ('R', -1.0)):
        b['hand' + s] = HAND[s].copy()
        b['foot' + s] = FOOT[s].copy()
        b['elbow' + s] = (0.1 * m, 0.0, -1.0)
        b['knee' + s] = (0.15 * m, 0.0, 1.0)
    b['jaw'] = np.array([4.0, 0.0, 0.0])
    return b


CARRY = {'hips': (0.0, -0.1, 0.0)}  # the trunk carried lower than it was made, so that the legs stand a little bent, not locked


def solve(sk, ch):
    for name, v in CARRY.items():
        ch.add(name, v)
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import gyaa_yothn_clips
    return gyaa_yothn_clips.clips(sk, sys.modules[__name__])
