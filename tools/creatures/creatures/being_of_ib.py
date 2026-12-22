"""
The being of Ib (The Doom That Came to Sarnath: "in hue as green as the lake and the mists that rise above it", with "bulging eyes,
pouting, flabby lips, and curious ears", "without voice", "soft as jelly", dancing "horribly, bearing in their paws golden platters set
with rubies and diamonds containing uncouth flames"): its skeleton and what the game reads of its body. Sheet:
docs/creature_models/being_of_ib.md (Phase 16b).

Its body and its platter were generated with Tripo AI (the sheet has the tasks) and brought unrigged. being_of_ib_body.py makes the
body soft and gives it its scallop ears; being_of_ib_skin.py weights it onto this module's own skeleton; being_of_ib_platter.py lays the
platter and its flames; being_of_ib_hold.py solves it (the paws under the platter, each wrist within its range); being_of_ib_jelly.py has
the morphs of its flesh and the ripple that drives them. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from rig import Skeleton

import being_of_ib_body as made_by
import being_of_ib_hold as hold
import being_of_ib_jelly as jelly
import being_of_ib_platter as plate
import being_of_ib_skin as skin

ID = 'being_of_ib'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.70, 0.44  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the lake's green under mist
SKINS = ['base']
VIEW = (2.3, (0.0, 0.85, 0.05))
DIGITS = ('f1', 'f1b', 'f2', 'f2b', 'f3', 'f3b', 'th', 'thb')
FLAMES = tuple(plate.TONGUES)
DENSITY = {'head': 1.35, 'jaw': 1.35, 'lipU': 1.8, 'lipD': 1.8, 'eyeL': 1.9, 'eyeR': 1.9, 'platter': 1.05, **{f: 0.35 for f in FLAMES},
           **{b + s: 1.15 for s in 'LR' for b in ('ear', 'ear2', 'hand')}, 'hips': 0.85}
SPARE_FIRST = 2.6

J = {  # joints at rest on the body as made (measured on the grown body: its two sides differ a little), metres
    'hips': (0.0, 0.97, -0.26), 'spine': (0.0, 1.12, -0.23), 'chest': (0.0, 1.27, -0.15), 'neck': (0.0, 1.43, -0.03), 'head': (0.0, 1.46, 0.08),
    'nose': (0.0, 1.55, 0.42), 'jaw': (0.0, 1.41, 0.20), 'chin': (0.0, 1.25, 0.36),
    'lipU': ((0.0, 1.392, 0.39), (0.0, 1.385, 0.46)), 'lipD': ((0.0, 1.335, 0.375), (0.0, 1.32, 0.445)),
    'L': {
        'scap': (0.10, 1.42, -0.13), 'shoulder': (0.25, 1.42, -0.04), 'elbow': (0.38, 1.09, -0.185), 'wrist': (0.42, 0.735, -0.015),
        'f1': ((0.388, 0.54, 0.075), (0.370, 0.465, 0.078), (0.338, 0.395, 0.028)), 'f2': ((0.425, 0.54, 0.045), (0.419, 0.46, 0.061), (0.377, 0.375, 0.014)),
        'f3': ((0.457, 0.54, 0.005), (0.456, 0.465, 0.010), (0.425, 0.41, -0.012)), 'th': ((0.365, 0.64, 0.02), (0.335, 0.59, 0.031), (0.328, 0.53, 0.031)),
        'hip': (0.11, 0.95, -0.25), 'knee': (0.19, 0.54, 0.0), 'ankle': (0.13, 0.14, -0.30), 'ball': (0.20, 0.035, -0.03), 'toe': (0.21, 0.025, 0.075),
    },
    'R': {
        'scap': (-0.10, 1.42, -0.13), 'shoulder': (-0.25, 1.42, -0.03), 'elbow': (-0.36, 1.10, -0.185), 'wrist': (-0.405, 0.735, 0.005),
        'f1': ((-0.398, 0.535, 0.067), (-0.380, 0.46, 0.063), (-0.344, 0.39, 0.025)), 'f2': ((-0.430, 0.535, 0.036), (-0.428, 0.455, 0.034), (-0.380, 0.365, -0.010)),
        'f3': ((-0.457, 0.535, -0.002), (-0.452, 0.46, -0.016), (-0.420, 0.412, -0.033)), 'th': ((-0.355, 0.635, 0.02), (-0.318, 0.575, 0.031), (-0.309, 0.50, 0.022)),
        'hip': (-0.10, 0.95, -0.25), 'knee': (-0.20, 0.55, 0.02), 'ankle': (-0.127, 0.14, -0.265), 'ball': (-0.20, 0.035, 0.0), 'toe': (-0.21, 0.025, 0.10),
    },
}
PALM = {'L': (-0.65, 0.0, -0.76), 'R': (0.75, 0.0, -0.66)}  # the way each palm faces at rest: back and inward
_JOINED = []


def _joined():
    """The body and its ears in one mesh (being_of_ib_body.joined), read once: (points, tris, the body's points, an ear's)."""
    if not _JOINED:
        _JOINED.append(made_by.joined())
    return _JOINED[0]


class _Shaped:
    """The body built on, as tripo.clay reads one: its points."""

    @property
    def P(self):
        return _joined()[0]


SHAPED = _Shaped()


class Ib(tripo.Fitted):
    """Its skeleton weighted to the body by region (being_of_ib_skin.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            P, _, n, m = _joined()
            self._w = skin.weights(self.names, self, P, n, m)
            self._near = cKDTree(P)
        return self._w

    @property
    def body(self):
        return SHAPED

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py; the body's weights stay behind)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near')})


def _ear_line(s):
    """An ear's bones on the placed ear: where it leaves the head, its middle, its rim."""
    p, _ = made_by.ear(s)
    way = p.mean(0) - made_by.EAR_AT * [1.0 if s == 'L' else -1.0, 1.0, 1.0]
    way /= np.linalg.norm(way)
    root = made_by.EAR_AT * [1.0 if s == 'L' else -1.0, 1.0, 1.0] + way * 0.02
    out = float(np.percentile((p - root) @ way, 97))
    return tuple(root), tuple(root + way * out * 0.48), tuple(root + way * out)


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['nose'], kin=('chest',))
    sk.bone('jaw', 'head', J['jaw'], J['chin'], kin=('neck', 'chest'))  # (the long flabby chin lies on the breast it hangs over)
    sk.bone('lipU', 'head', *J['lipU'], kin=('jaw', 'lipD'))
    sk.bone('lipD', 'jaw', *J['lipD'], kin=('head',))
    for s in 'LR':
        c = made_by.EYES[s]
        sk.bone('eye' + s, 'head', c, (c[0], c[1], c[2] + 0.05))
        root, mid, rim = _ear_line(s)
        sk.bone('ear' + s, 'head', root, mid, kin=('neck', 'chest', 'scap' + s))  # (a hanging ear brushes the shoulder it stands over)
        sk.bone('ear2' + s, 'ear' + s, mid, rim, kin=('head', 'chest', 'scap' + s, 'arm' + s))
    for s in 'LR':
        j = J[s]
        near = lambda *names: tuple(n + s for n in names)  # noqa: E731
        sk.bone('scap' + s, 'chest', j['scap'], j['shoulder'], kin=('neck', 'spine', 'head'))
        sk.bone('arm' + s, 'scap' + s, j['shoulder'], j['elbow'], kin=('chest', 'spine'))
        half = tuple(0.5 * (np.asarray(j['elbow']) + np.asarray(j['wrist'])))
        sk.bone('fore' + s, 'arm' + s, j['elbow'], half)
        sk.bone('tw' + s, 'fore' + s, half, j['wrist'], kin=near('arm'))
        sk.bone('hand' + s, 'tw' + s, j['wrist'], j['f2'][0], kin=near('fore'))
        for d in ('f1', 'f2', 'f3', 'th'):
            others = tuple(o + b + s for o in ('f1', 'f2', 'f3', 'th') if o != d for b in ('', 'b'))
            sk.bone(d + s, 'hand' + s, *j[d][:2], kin=others)
            sk.bone(d + 'b' + s, d + s, *j[d][1:], kin=(*others, 'hand' + s))
    for s in 'LR':
        j = J[s]
        sk.bone('thigh' + s, 'hips', j['hip'], j['knee'], kin=('spine',))
        sk.bone('shin' + s, 'thigh' + s, j['knee'], j['ankle'])
        sk.bone('foot' + s, 'shin' + s, j['ankle'], j['ball'])
        sk.bone('toe' + s, 'foot' + s, j['ball'], j['toe'], kin=('shin' + s,))
    paws = tuple(b + s for s in 'LR' for b in ('fore', 'tw', 'hand', *DIGITS))
    sk.bone('platter', 'chest', tuple(plate.AT), tuple(plate.AT + [0.0, 0.0, plate.RIM]), kin=paws)  # (in the paws: they close on it)
    for f in FLAMES:
        sk.bone(f, 'platter', tuple(plate.foot(f)), tuple(plate.tip(f)), kin=paws)
    sk.__class__ = Ib
    return sk


def body():
    """The mesh build.py collapses: the body and its ears."""
    P, T, *_ = _joined()
    return P, T


def clay():
    """A capsule about what each bone holds of the body, and about the platter the dish itself (its flames have none: fire is not struck)."""
    c = tripo.clay(skeleton(), SHAPED, skip=('platter', *FLAMES))
    c.cone('platter', plate.AT + [-0.10, -0.01, 0.0], plate.AT + [0.10, -0.01, 0.0], 0.09, 0.09)
    return c


def extras(sk, body_p, body_t):
    return plate.pieces()


EXTRA_TRIS = plate.TRIS + 8 + len(FLAMES) * plate.FLAME_TRIS


def spare(sk, points, owner):
    """What the collapse keeps more of: the face (the eyes, the lips), the ears' pleats, the paws' digits."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['eyeL', 'eyeR', 'lipU', 'lipD'])
    ears = np.isin(names, ['earL', 'earR', 'ear2L', 'ear2R'])
    paws = np.isin(names, [d + s for s in 'LR' for d in DIGITS])
    front = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.30) & (points[:, 1] > 1.30)
    return 1.0 * face + 0.55 * ears + 0.7 * paws + 0.5 * front


MORPHS = jelly.MORPHS
HIDES = {'stowed': (('platter', 'flame'), 'body')}  # put away into the belly: struck nowhere


def _at(s, *names):
    return tuple(np.mean([np.asarray(J[s][n] if not isinstance(J[s][n][0], tuple) else J[s][n][0], float) for n in names], axis=0))


MID = {s: _at(s, 'wrist', 'f1', 'f2', 'f3') for s in 'LR'}  # the middle of each paw
MID = {s: tuple(np.asarray(v) + 0.018 * np.asarray(PALM[s])) for s, v in MID.items()}  # (its palm's skin)
ANCHORS = {  # a named point on a bone, in the rest pose
    'flame': ('platter', tuple(plate.AT + [0.0, 0.055, 0.0])),  # the flames' middle, over the bowl (what `ib_flame` leaves from)
    'platter': ('platter', tuple(plate.AT + [0.0, plate.FLOOR, 0.0])), 'platterEdge': ('platter', tuple(plate.AT + [0.0, 0.03, plate.RIM])),
    'mouth': ('lipU', (0.0, 1.362, 0.455)), 'lips': ('lipU', (0.0, 1.375, 0.470)), 'lipLow': ('lipD', (0.0, 1.325, 0.455)), 'chin': ('jaw', (0.0, 1.22, 0.36)),
    'crown': ('head', (0.0, 1.69, 0.10)), 'brow': ('head', (0.0, 1.60, 0.36)), 'eyeL': ('eyeL', (0.115, 1.485, 0.408)), 'eyeR': ('eyeR', (-0.113, 1.483, 0.408)),
    'chest': ('chest', (0.0, 1.28, 0.20)), 'belly': ('spine', (0.0, 1.10, 0.05)),
    **{'paw' + s: ('hand' + s, MID[s]) for s in 'LR'}, **{'palm' + s: ('hand' + s, MID[s]) for s in 'LR'},
    **{'knuckle' + s: ('hand' + s, J[s]['f2'][0]) for s in 'LR'}, **{'tip' + s: ('f2b' + s, J[s]['f2'][2]) for s in 'LR'},
    **{'foot' + s: ('foot' + s, (J[s]['ball'][0] * 0.85, 0.004, J[s]['ball'][2] - 0.13)) for s in 'LR'},  # the soles (modelSteps.ts)
    **{'ball' + s: ('foot' + s, (J[s]['ball'][0], 0.004, J[s]['ball'][2])) for s in 'LR'},
    **{'heel' + s: ('foot' + s, (J[s]['ankle'][0], 0.004, J[s]['ankle'][2] - 0.05)) for s in 'LR'},
    **{'toe' + s: ('toe' + s, (J[s]['toe'][0], 0.010, J[s]['toe'][2] + 0.03)) for s in 'LR'},
    **{'shoulder' + s: ('arm' + s, J[s]['shoulder']) for s in 'LR'}, **{'hip' + s: ('thigh' + s, J[s]['hip']) for s in 'LR'},
}

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'ib_lips': ('lips', 'lipLow'), 'ib_platter': ('platter', 'platterEdge'), 'ib_lurch': ('chest', 'belly', 'chin', 'brow'),
    'ib_dance': ('pawR', 'tipR', 'knuckleR'), 'ib_dance_2': ('pawL', 'tipL', 'knuckleL'),
    'ib_dance_3': ('ballL', 'ballR', 'toeL', 'toeR'),
}
LOOSES = {'ib_flame': 'flame'}  # the lobbed flame leaves the bowl, on the frame the simulation looses it
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['root', 'hips', 'spine', 'chest'],
    'head': ['neck', 'head', 'eyeL', 'eyeR'],
    'lips': ['jaw', 'lipU', 'lipD'],
    'earL': ['earL', 'ear2L'], 'earR': ['earR', 'ear2R'],
    'armL': ['scapL', 'armL', 'foreL', 'twL'], 'armR': ['scapR', 'armR', 'foreR', 'twR'],
    'pawL': ['handL', *[d + 'L' for d in DIGITS]], 'pawR': ['handR', *[d + 'R' for d in DIGITS]],
    'legL': ['thighL', 'shinL'], 'legR': ['thighR', 'shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
    'platter': ['platter'], 'flame': list(FLAMES),
}
SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill'}  # the sheet: the neck and the arms
LOOSE_PARTS = ('flame',)  # fire: what it licks it does not pierce (the chin over it, the paws that bear it)
CLOTH = ('earL', 'earR')  # (thin pleated ears that fold against the head and the shoulders)

BLOWS = ('ib_lips', 'ib_platter', 'ib_lurch', 'ib_dance', 'ib_dance_2', 'ib_dance_3', 'ib_flame', 'ib_mist')
CHAINS = []
FOLLOW = [(('hips_rot', 'spine', 'chest', 'neck', 'head'), 2, 0.22)]  # the trunk's turns come up it late, as through water
FOLLOW_SKIP = BLOWS

# The paw under the platter: its wrist from the platter's middle, the way the paw lies, the way its palm faces (its left; mirrored for the right).
# (Fitted to the bowl from below: palm and fingers within half a centimetre of its foot and none of them in it.)
GRIP = ((0.288, -0.018, -0.134), (-0.60, -0.21, 0.80), (-0.34, 0.94, -0.03))
GRIP_CURL = (-15.0, 38.0)  # the fingers laid open along the bowl's foot, the thumb brought up beside it
HOME = {  # the carried pose's places: the platter's, the chest's, each free paw's wrist, its elbow's way, its wrist
    'plate': plate.AT.copy(), 'chest': None,
    'handL': np.array(J['L']['wrist']), 'handR': np.array(J['R']['wrist']),
    'elbowL': np.array([0.36, -0.75, -0.55]), 'elbowR': np.array([-0.36, -0.75, -0.55]),
    'wristL': np.array([6.0, -25.0, 0.0]), 'wristR': np.array([6.0, -25.0, 0.0]),
}
CARRY = {}  # (its carriage is the body's own: Tripo's stoop)
_LIMBS = {}


def _mirror(v):
    return np.asarray(v, float) * [-1.0, 1.0, 1.0]


def limbs(sk) -> hold.Held:
    if id(sk) not in _LIMBS:
        paws = {}
        for s in 'LR':
            side = (lambda v: np.asarray(v, float)) if s == 'L' else _mirror
            paws[s] = {'arm': tuple(b + s for b in ('scap', 'arm', 'fore', 'tw', 'hand')), 'palm': PALM[s], 'mid': MID[s],
                       'grip': tuple(side(v) for v in GRIP), 'curl': GRIP_CURL, 'spread': 5.0}
        home = dict(HOME, chest=np.asarray(J['chest'], float) + BASE_HIPS)
        _LIMBS[id(sk)] = hold.Held(
            sk, paws, home,
            trunk=['hips', 'spine', 'chest', 'neck', 'head'],
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=('scapL', 'scapR', 'eyeL', 'eyeR', 'earL', 'earR', 'jaw', 'lipU'),
        )
    return _LIMBS[id(sk)]


BASE_HIPS = np.array([0.0, -0.022, 0.0])  # the knees a little softer than it was made
KNEE = {'L': np.array([0.22, 0.10, 1.0]), 'R': np.array([-0.24, 0.10, 1.0])}


def base(sk, mod=None, hang=True):
    """The carried pose: bowed as it was made, the knees soft, the platter level in both paws before the belly, its flames standing."""
    b = limbs(sk).rest()
    b['hips'] = BASE_HIPS.copy()
    b['plate'] = HOME['plate'].copy()
    b['plate_rot'] = np.zeros(3)
    b['rideP'] = np.array([1.0])
    for s in 'LR':
        b['grip' + s] = np.array([1.0])
        for k in ('hand', 'elbow', 'wrist'):
            b[k + s] = HOME[k + s].copy()
        b['ride' + s] = np.array([1.0])
        b['foot' + s] = np.array(J[s]['ankle'], float)
        b['knee' + s] = KNEE[s].copy()
        b['curl' + s] = np.array([10.0])
    b['morph_flare'] = np.array([0.22])
    return b


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import being_of_ib_clips
    return being_of_ib_clips.clips(sk, sys.modules[__name__])
