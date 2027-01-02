"""
Richard Upton Pickman (The Dream-Quest of Unknown Kadath: "the ghoul which was once the artist Richard Upton Pickman. It was naked and rubbery, and had
acquired so much of the ghoulish physiognomy that its human origin was already obscure"): his skeleton and what the game reads of his body. Sheet:
docs/creature_models/pickman.md (Phase 21 decisions). He is not the ghoul (ghoul.py), and shares nothing with it but his kind.

His body was generated with Tripo AI (the sheet has the task) and brought unrigged; pickman_body.py grows it, parts its fingers, cuts its jaw free and
weights it by region onto this module's own skeleton: a biped on hocked legs with half a hoof to each foot, a jaw, two bones in each ear, every finger,
and the moon-beasts' iron javelin in his right hand on a bone of its own (pickman_spear.py). He goes in a slump (`CARRY`) that a clip may take off him
(`slump`), and his hands turn on their forearms as a man's do (pickman_rig.py). His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import pickman_body as made_by
import pickman_rig
import tripo
from rig import Skeleton

ID = 'pickman'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.870, 0.484  # data/bodies.ts (the sheet's H / R)
OVER = 0.08  # his ears' tips over it as he stands straight, which he does only to meep and to strike (slumped, they come under it)
TRIS = (5000, 2500, 1150)
EXTRA_TRIS = 150  # the javelin
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py)
SKINS = ['base']
VIEW = (2.15, (0.0, 0.92, 0.05))
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 2.0, 'jaw': 1.9, 'earL': 1.2, 'earR': 1.2, 'earbL': 1.2, 'earbR': 1.2, 'handL': 1.15, 'handR': 1.15}  # "the face takes a quarter of the page"

J = {  # joints at rest on the body as built (standing straight), metres; the limbs' the left's, the right the left mirrored
    'hips': (0.0, 0.885, -0.060), 'belly': (0.0, 1.02, -0.030), 'spine': (0.0, 1.15, -0.015), 'chest': (0.0, 1.28, -0.045), 'neck': (0.0, 1.495, -0.075),
    'head': (0.0, 1.62, 0.0), 'snout': (0.0, 1.63, 0.300), 'jaw': (0.006, 1.600, 0.095), 'chin': (0.006, 1.552, 0.255),
    'ear': (0.112, 1.800, 0.052), 'earb': (0.120, 1.870, 0.063), 'ear_tip': (0.130, 1.948, 0.072),
    'clav': (0.070, 1.470, -0.065), 'shoulder': (0.262, 1.420, -0.092), 'elbow': (0.428, 1.115, -0.122), 'wrist': (0.505, 0.925, 0.014),
    'knuckle': (0.535, 0.795, 0.082),
    'thigh': (0.118, 0.855, -0.062), 'knee': (0.172, 0.505, -0.024), 'hock': (0.152, 0.240, -0.222), 'fetlock': (0.200, 0.088, -0.110),
    'ball': (0.216, 0.030, -0.020), 'toe': (0.225, 0.012, 0.052),
}
DIGITS = {  # a finger's root, its middle joint and its claw's tip (the left hand's: 1 the first, 4 the little one)
    'f1': ((0.505, 0.795, 0.138), (0.487, 0.695, 0.148), (0.407, 0.645, 0.130)),
    'f2': ((0.532, 0.795, 0.103), (0.525, 0.685, 0.107), (0.449, 0.622, 0.084)),
    'f3': ((0.548, 0.795, 0.066), (0.537, 0.680, 0.068), (0.474, 0.620, 0.031)),
    'f4': ((0.558, 0.790, 0.022), (0.550, 0.685, 0.020), (0.481, 0.640, -0.012)),
    'th': ((0.452, 0.842, 0.098), (0.411, 0.765, 0.121), (0.400, 0.712, 0.129)),
}
OFF = np.array([0.0, 0.012, -0.016])  # the right hand's fingers lie so far from the left's mirrored
FINGERS = ('f1', 'f2', 'f3', 'f4', 'th')


def mx(p):
    return (-p[0], p[1], p[2])


def side(s):
    """A point of the left side's, carried to side `s`."""
    return (lambda p: tuple(p)) if s == 'L' else mx


def digit(name, s):
    """A finger's three points on side `s`."""
    if s == 'L':
        return DIGITS[name]
    return tuple(tuple(np.asarray(mx(p)) + OFF) for p in DIGITS[name])


class _Shaped:
    """The body built on (pickman_body.shaped), as tripo.clay reads one: its points."""

    @property
    def P(self):
        return made_by.shaped()[0]


SHAPED = _Shaped()


class Ghoul(tripo.Fitted):
    """His skeleton weighted to the body by region (pickman_body.weights)."""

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
    sk.bone('hips', 'root', J['hips'], J['belly'])
    sk.bone('belly', 'hips', J['belly'], J['spine'], kin=('chest',))
    sk.bone('spine', 'belly', J['spine'], J['chest'], kin=('hips',))
    sk.bone('chest', 'spine', J['chest'], J['neck'], kin=('belly',))
    sk.bone('neck', 'chest', J['neck'], J['head'])
    sk.bone('head', 'neck', J['head'], J['snout'], kin=('chest',))
    sk.bone('jaw', 'head', J['jaw'], J['chin'], kin=('neck',))
    for s in 'LR':
        f = side(s)
        sk.bone('ear' + s, 'head', f(J['ear']), f(J['earb']))
        sk.bone('earb' + s, 'ear' + s, f(J['earb']), f(J['ear_tip']), kin=('head',))
        sk.bone('clav' + s, 'chest', f(J['clav']), f(J['shoulder']), kin=('neck', 'spine'))
        sk.bone('arm' + s, 'clav' + s, f(J['shoulder']), f(J['elbow']), kin=('chest',))
        sk.bone('fore' + s, 'arm' + s, f(J['elbow']), f(J['wrist']))
        sk.bone('hand' + s, 'fore' + s, f(J['wrist']), f(J['knuckle']))
        for name in FINGERS:
            a, b, c = digit(name, s)
            sk.bone(f'{name}1{s}', 'hand' + s, a, b, kin=('fore' + s,))
            sk.bone(f'{name}2{s}', f'{name}1{s}', b, c, kin=('hand' + s,))
        sk.bone('thigh' + s, 'hips', f(J['thigh']), f(J['knee']), kin=('belly', 'spine'))
        sk.bone('shin' + s, 'thigh' + s, f(J['knee']), f(J['hock']), kin=('hips',))
        sk.bone('meta' + s, 'shin' + s, f(J['hock']), f(J['fetlock']), kin=('thigh' + s, 'hips'))  # (as he squats he sits on his hocks)
        sk.bone('foot' + s, 'meta' + s, f(J['fetlock']), f(J['ball']), kin=('shin' + s,))
        sk.bone('toe' + s, 'foot' + s, f(J['ball']), f(J['toe']), kin=('meta' + s,))
    grip, way = held(sk)
    import pickman_spear as iron
    sk.bone('spear', 'handR', tuple(grip), tuple(grip + way * iron.AHEAD),
            kin=('handL', *[f'{n}{k}L' for n in FINGERS for k in '12']))  # (the lever is struck with both his fists closed on it)
    sk.__class__ = Ghoul
    return sk


def held(sk):
    """Where the javelin lies in his right hand at rest, and the way its longer head points."""
    hand = pickman_rig.Hand(sk, 'R')
    return hand.grip, hand.w


def body():
    return made_by.shaped()


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules), the javelin its shaft."""
    import pickman_spear as iron
    sk = skeleton()
    c = tripo.clay(sk, SHAPED, skip=('spear',))
    grip, way = held(sk)
    c.cone('spear', grip - way * iron.BEHIND, grip + way * iron.AHEAD, 0.022, 0.022)
    return c


def extras(sk, body_p, body_t):
    import pickman_spear as iron
    return [iron.laid(*held(sk))]


def spare(sk, points, owner):
    """What the collapse keeps more of: his face most, the ears, the hands."""
    names = np.array(sk.names)[owner]
    keep = 0.28 * np.isin(names, [f'{n}{k}{s}' for n in FINGERS for k in '12' for s in 'LR'])
    keep += 0.30 * np.isin(names, ['head', 'jaw', 'earL', 'earR', 'earbL', 'earbR'])
    keep[np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.17)] = 0.75
    return keep


_EYES = (0.079, 1.711, 0.214), (-0.083, 1.709, 0.207)  # the front of the eyes the generator made, his head a little turned: bloodshot, not lit
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYES[0]), 'eyeR': ('head', _EYES[1]), 'nose': ('head', (0.0, 1.650, 0.306)), 'mouth': ('head', (0.004, 1.600, 0.292)),
    'fangs': ('jaw', (0.006, 1.588, 0.275)), 'crown': ('head', (0.0, 1.83, 0.06)), 'chest': ('chest', (0.0, 1.36, 0.165)), 'rump': ('hips', (0.0, 0.80, -0.200)),
}
for _s in 'LR':
    _f = side(_s)
    ANCHORS.update({
        'foot' + _s: ('foot' + _s, _f((0.215, 0.0, -0.045))),  # what he stands on (modelSteps.ts)
        'heel' + _s: ('foot' + _s, _f((0.205, 0.0, -0.140))), 'toe' + _s: ('toe' + _s, _f((0.222, 0.0, 0.030))),
        'claw' + _s: ('f22' + _s, digit('f2', _s)[2]), 'first' + _s: ('f12' + _s, digit('f1', _s)[2]),
        'knuckle' + _s: ('hand' + _s, _f((0.560, 0.795, 0.075))), 'palm' + _s: ('hand' + _s, _f((0.480, 0.830, 0.055))),
    })


def _javelin():
    """The javelin's own places at rest: its longer head's point and broad, its shorter head's."""
    import pickman_spear as iron
    grip, way = held(skeleton_bare())
    return {'spearTip': ('spear', tuple(grip + way * iron.AHEAD)), 'blade': ('spear', tuple(grip + way * iron.AHEAD * 0.86)),
            'spearButt': ('spear', tuple(grip - way * iron.BEHIND)), 'buttBlade': ('spear', tuple(grip - way * iron.BEHIND * 0.84)), 'grip': ('spear', tuple(grip))}


class skeleton_bare:
    """Only what `held` asks of a skeleton (his right hand's joints), before there is one."""

    def __init__(self):
        self.names, self.head, self.tail = [], [], {}
        for name, a, b in (('foreR', J['elbow'], J['wrist']), ('handR', J['wrist'], J['knuckle'])):
            self.names.append(name)
            self.head.append(np.asarray(mx(a), float))
            self.tail[name] = np.asarray(mx(b), float)
        for name in ('f1', 'f4'):
            self.names.append(name + '1R')
            self.head.append(np.asarray(digit(name, 'R')[0], float))

    def index(self, name):
        return self.names.index(name)


ANCHORS.update(_javelin())

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'pickman_butt': ('spearButt', 'buttBlade'), 'pickman_lever': ('spearTip', 'blade'), 'pickman_gnaw': ('spearTip', 'blade'), 'pickman_gnaw_2': ('clawL', 'knuckleL'),
    'pickman_gnaw_3': ('mouth', 'fangs'), 'pickman_thrust': ('spearTip', 'blade'),
}
LOOSES = {'pickman_javelin': 'spearTip'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
SCALES = ['spear']  # the javelin thrown, and another taken up (scales.py)

PARTS = {  # (named as the moves' `by` names them)
    'hips': ['hips', 'belly'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'earL': ['earL', 'earbL'], 'earR': ['earR', 'earbR'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'clawL': ['handL', *[f'{n}{k}L' for n in FINGERS for k in '12']], 'handR': ['handR', *[f'{n}{k}R' for n in FINGERS for k in '12']],
    'spear': ['spear'],  # (below his hand: a cut that takes the hand takes what it holds, modelGore.ts)
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL', 'metaL'], 'shinR': ['shinR', 'metaR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
SEVER = {'head': 'kill', 'earL': 'any', 'earR': 'any', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill',
         'clawL': 'kill', 'handR': 'kill', 'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill'}

CHAINS = [  # what never rests: his ears, and the jaw that hangs a little
    {'bones': ['earL', 'earbL'], 'stiff': 230.0, 'damp': 13.0, 'weight': 0.0, 'sway': [1.6, 0.9]},
    {'bones': ['earR', 'earbR'], 'stiff': 210.0, 'damp': 12.0, 'weight': 0.0, 'sway': [2.0, 0.7]},
    {'bones': ['jaw'], 'stiff': 120.0, 'damp': 9.0, 'weight': 0.25, 'sway': [1.0, 1.3]},
]
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.35)]
FOLLOW_SKIP = tuple(STRIKES)

# his slump: "a forward slumping, and a vaguely canine cast"; the head thrust out before it and held up to look at you
CARRY = {'hips': (0.0, -0.055, -0.045), 'hips_rot': (9.0, 0.0, 0.0), 'belly': (7.0, 0.0, 0.0), 'spine': (10.0, 0.0, 0.0), 'chest': (9.0, 0.0, 0.0),
         'neck': (-6.0, 0.0, 0.0), 'head': (-22.0, 0.0, 0.0)}

_RIGS = {}


def rig(sk) -> pickman_rig.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = pickman_rig.Rig(sk, CARRY)
    return _RIGS[id(sk)]


limbs = rig


def mirror(v, s):
    return np.asarray(v, float) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])


STAND = {'L': (0.205, 0.088, -0.050), 'R': (-0.195, 0.088, -0.150)}  # his fetlocks as he stands: a little apart, the right one back
SHUT = -4.0  # degrees: the jaw carried a little closer than he was made


def base(sk, mod=None, hang=True):
    """The carried pose: slumped, his arms hanging forward of him, the javelin trailed level in his right hand with its longer head ahead."""
    import pickman_hold as hold
    from keykit import Channels
    b = Channels(slump=(1.0,), jaw=(SHUT, 0.0, 0.0), scale_spear=(1.0,), onL=(0.0,), gripL=(0.0,), turnL=(1.0,), slide=(0.0,), leanL=(0.0,))
    for s in 'LR':
        b['foot' + s] = np.array(STAND[s])
        b[f'foot{s}_rot'] = np.array([0.0, 9.0 if s == 'L' else -13.0, 0.0])
        b['meta' + s] = np.array([42.0])
        b['knee' + s] = mirror((0.22, 0.15, 1.0), s)
        b['elbow' + s] = mirror((0.75, 0.1, -0.7), s)
        b[f'toe{s}_bend'] = np.array([0.0])
    b['handL'] = rig(sk).shoulder(b, 'L') + [0.115, -0.465, 0.200]
    b['handR'] = rig(sk).shoulder(b, 'R') + [-0.125, -0.500, 0.120]
    b['wristL'], b['wristR'], b['spin'] = np.array([6.0, 0.0, 12.0]), np.zeros(3), np.zeros(1)
    b['curlL'], b['thumbL'] = np.array([14.0]), np.array([8.0])
    b['curlR'], b['thumbR'] = np.array(hold.FIST[:1]), np.array(hold.FIST[1:])
    for s in 'LR':
        for k in range(1, 5):
            b[f'f{k}{s}'] = np.zeros(3)
    for name in ('hips', 'hips_rot', 'belly', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'earL', 'earR', 'earbL', 'earbR', 'root_rot'):
        b[name] = np.zeros(3)
    b['f1L'], b['f4L'] = np.array([-6.0, 0.0, 3.0]), np.array([5.0, 6.0, -4.0])  # (no two fingers hang alike)
    return hold.shaft(sk, b, (0.10, 0.20, 1.0)) if hang is not None else b


def solve(sk, ch):
    return rig(sk).solve(ch)


def clips(sk):
    import sys
    import pickman_clips
    return pickman_clips.clips(sk, sys.modules[__name__])
