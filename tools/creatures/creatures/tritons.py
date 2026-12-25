"""
The tritons of Nodens' court (The Strange High House in the Mist: "sportive tritons and fantastic nereids"; "the conches of the tritons gave
weird blasts"): the skeleton and what the game reads of the body. Sheet: docs/creature_models/tritons.md (Phase 21a).

The body and the conch were generated with Tripo AI (the sheet has the tasks) and brought unrigged: tritons_body.py evens the hip, widens the
fluke and weights it, tritons_conch.py lays the shell in the right hand. The skeleton is this module's own: a man's trunk, arms and hands; from
the hips down ten bones of tail and three to each lobe of the fluke; and his curls loose in four locks. He never stands: the game draws him
`HOVER` above his ground (data: `params.hover`) and he hangs upright in the air as in water, the tail in an S under him. swim_rig.py turns a
clip's channels into his bones, swim_trail.py swings what trails. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo
from rig import Skeleton
from swim_rig import FINGERS, Rig

import tritons_body as made_by
import tritons_conch as conch

ID = 'tritons'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.98, 0.396  # data/bodies.ts (the sheet's H / R)
HOVER = 0.25  # metres the game draws him above his ground (data/entities/allies.ts): check.py holds what strikes there
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
VIEW = (2.5, (0.0, 1.0, 0.1))
TAIL = [f'tail{k}' for k in range(1, made_by.TAILS + 1)]
FLUKE = {s: [f'fluke{s}{k}' for k in (1, 2, 3)] for s in 'LR'}
HAIR = [f'hair{k}' for k in 'FBLR']
DIGITS = [f + p for f in (*FINGERS, 'th') for p in 'ab']
DENSITY = {'head': 2.0, 'neck': 1.2, **{n: 1.7 for n in HAIR}, 'conch': 1.15, 'handL': 1.15, 'handR': 1.15, **{d + s: 1.1 for d in DIGITS for s in 'LR'}}
SPARE_FIRST = 2.6
EXTRA_TRIS = conch.TRIS

J = {
    'hips': (0.0, 1.190, 0.0), 'spine': (0.0, 1.330, 0.0), 'chest': (0.0, 1.470, -0.010), 'neck': (0.0, 1.690, -0.035), 'head': (0.0, 1.785, -0.010),
    'crown': (0.0, 1.965, 0.0), 'clav': (0.030, 1.655, -0.005), 'shoulder': (0.178, 1.660, -0.048), 'elbow': (0.420, 1.671, -0.072),
    'wrist': (0.638, 1.705, -0.014),
}
PALM = (0.05, -1.0, 0.10)  # the way the left palm faces at rest: down
LOCKS = {'F': ((0.0, 1.935, 0.055), (0.0, 1.972, 0.095)), 'B': ((0.0, 1.900, -0.080), (0.0, 1.830, -0.120)),
         'L': ((0.070, 1.915, -0.005), (0.100, 1.850, -0.020)), 'R': ((-0.070, 1.915, -0.005), (-0.100, 1.850, -0.020))}


def mx(p):
    return (-p[0], p[1], p[2])


class _Shaped:
    """The body built on, as tripo.clay reads one: its points."""

    @property
    def P(self):
        return body()[0]


SHAPED = _Shaped()


class Triton(tripo.Fitted):
    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self, SHAPED.P)
            self._near = cKDTree(SHAPED.P)
        return self._w

    @property
    def body(self):
        return SHAPED

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py; the body's weights stay behind)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_near')})


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    sk.bone('neck', 'chest', J['neck'], J['head'], kin=('spine',))
    sk.bone('head', 'neck', J['head'], J['crown'], kin=('chest',))
    for k, (a, b) in LOCKS.items():
        sk.bone('hair' + k, 'head', a, b, kin=('neck', *HAIR[:HAIR.index('hair' + k)]))
    for s, f in (('L', lambda p: p), ('R', mx)):
        sk.bone('clav' + s, 'chest', f(J['clav']), f(J['shoulder']), kin=('spine', 'neck', 'head'))
        sk.bone('arm' + s, 'clav' + s, f(J['shoulder']), f(J['elbow']), kin=('chest', 'neck'))
        sk.bone('fore' + s, 'arm' + s, f(J['elbow']), f(J['wrist']))
        sk.bone('hand' + s, 'fore' + s, f(J['wrist']), f(tuple(np.mean([v[0] for v in made_by.FINGERS.values()], 0))))
        for d, (a, b, c) in (*made_by.FINGERS.items(), ('th', made_by.THUMB)):
            sk.bone(f'{d}a{s}', 'hand' + s, f(a), f(b))
            sk.bone(f'{d}b{s}', f'{d}a{s}', f(b), f(c), kin=('hand' + s,))
    at = [(0.0, y, z) for y, z in made_by.TAIL]
    for k, n in enumerate(TAIL):
        sk.bone(n, 'hips' if k == 0 else TAIL[k - 1], at[k], at[k + 1], kin=('spine',) if k == 0 else (TAIL[k - 2] if k > 1 else 'hips',))
    for s, f in (('L', lambda p: p), ('R', mx)):
        for k, n in enumerate(FLUKE[s]):
            sk.bone(n, TAIL[-1] if k == 0 else FLUKE[s][k - 1], f(made_by.LOBE[k]), f(made_by.LOBE[k + 1]),
                    kin=(TAIL[-2], *(['flukeL1', 'flukeL2'] if s == 'R' else [])))
    sk.bone('conch', 'handR', conch.at(conch.HOLD), conch.at(conch.POINT), kin=tuple(d + 'R' for d in DIGITS))
    sk.__class__ = Triton
    return sk


def body():
    return made_by.shaped()


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    return tripo.clay(skeleton(), SHAPED, skip=('conch',))


def extras(sk, body_p, body_t):
    """The conch, rigid on its own bone."""
    p, t = conch.laid()
    return [{'points': p, 'tris': t, 'bones': ['conch'] * len(p)}]


def spare(sk, points, owner):
    """What the collapse keeps more of: the face and the hands most, then the curls and the fluke's edges."""
    names = np.array(sk.names)[owner]
    keep = np.zeros(len(points))
    for bones, share in ((['head'], 0.75), (HAIR, 0.45), ([d + s for d in ('hand', *DIGITS) for s in 'LR'], 0.55), (FLUKE['L'] + FLUKE['R'], 0.2),
                         (['clavL', 'clavR', 'armL', 'armR'], 0.30)):
        keep[np.isin(names, bones)] = share
    keep[(names == 'head') & (points[:, 2] > 0.04)] = 0.95
    return keep


def _held(bones, w, names):
    return (w * np.isin(bones, names)).sum(1)


def _breath(p, n, bones, w):
    """The chest filled: the ribs out and up."""
    share = _held(bones, w, ['spine', 'chest']) * rs.smooth(1.30, 1.45, p[:, 1]) * rs.smooth(1.68, 1.56, p[:, 1])
    return (n * [0.8, 0.3, 1.0] + [0.0, 0.25, 0.0]) * (0.020 * share)[:, None]


def _cheeks(p, n, bones, w):
    """The cheeks blown out round the conch's point."""
    out = np.zeros(len(p))
    for m in (1.0, -1.0):
        out = np.maximum(out, rs.smooth(1.0, 0.15, np.linalg.norm((p - [0.047 * m, 1.790, 0.062]) / [0.032, 0.034, 0.045], axis=1)))
    return n * (0.017 * out * _held(bones, w, ['head']))[:, None]


MORPHS = {'breath': _breath, 'cheeks': _cheeks}

ANCHORS = {  # a named point on a bone, in the rest pose
    'head': ('head', (0.0, 1.87, 0.02)), 'brow': ('head', (0.0, 1.90, 0.105)), 'mouth': ('head', (0.0, 1.785, 0.112)), 'chest': ('chest', (0.0, 1.55, 0.11)),
    'crown': ('head', (0.0, 1.975, 0.0)), 'back': ('chest', (0.0, 1.55, -0.13)), 'belly': ('hips', (0.0, 1.22, 0.11)),
    'fluke': (TAIL[-1], (0.0, 0.25, 0.0)), 'flukeNotch': (TAIL[-1], (0.0, 0.17, -0.02)),
    'conch': ('conch', conch.at(conch.HOLD)), 'conchMouth': ('conch', conch.at(conch.MOUTH)), 'conchPoint': ('conch', conch.at(conch.POINT)),
    'conchBelly': ('conch', conch.at(conch.BELLY)), 'conchLip': ('conch', conch.at(conch.LIP)), 'conchFoot': ('conch', conch.at(conch.FOOT)),
    'conchCore': ('conch', conch.at(conch.CORE)),
}
for _s, _f in (('L', lambda p: p), ('R', mx)):
    ANCHORS.update({
        'shoulder' + _s: ('clav' + _s, _f((0.185, 1.70, -0.03))), 'elbow' + _s: ('fore' + _s, _f((0.42, 1.665, -0.115))),
        'palm' + _s: ('hand' + _s, _f((0.698, 1.690, 0.0))), 'wrist' + _s: ('hand' + _s, _f(J['wrist'])),
        'tip' + _s: ('f2b' + _s, _f(made_by.FINGERS['f2'][2])), 'thumb' + _s: ('thb' + _s, _f(made_by.THUMB[2])),
        'fluke' + _s: (FLUKE[_s][1], _f((0.19, 0.18, -0.02))), 'flukeTip' + _s: (FLUKE[_s][2], _f(made_by.LOBE[3])),
        'ear' + _s: ('head', _f((0.085, 1.84, 0.0))),
    })

_FLUKES = ('fluke', 'flukeL', 'flukeR', 'flukeNotch')
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'triton_fluke': _FLUKES, 'triton_sport': _FLUKES, 'triton_sport_2': _FLUKES, 'triton_sport_3': _FLUKES,
    'triton_conch': ('conchPoint', 'conch', 'conchBelly'),
    'triton_dart': ('shoulderL', 'shoulderR', 'crown', 'head'),
    'triton_tune': ('conchMouth', 'conchLip', 'conchFoot'),
}
LOOSES = {'triton_blast': 'conchMouth'}  # what leaves him, on the frame the simulation looses it
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['root', 'hips', 'spine'], 'chest': ['chest', 'clavL', 'clavR'], 'neck': ['neck'], 'head': ['head', *HAIR],
    'armL': ['armL'], 'armR': ['armR'], 'forearmL': ['foreL'], 'forearmR': ['foreR'],
    'handL': [d + 'L' for d in ('hand', *DIGITS)], 'handR': [d + 'R' for d in ('hand', *DIGITS)],
    'tail1': TAIL[:4], 'tail2': TAIL[4:7], 'tail3': TAIL[7:], 'fluke': FLUKE['L'] + FLUKE['R'],
    'conch': ['conch'],
}
SEVER = {'neck': 'kill', 'handL': 'kill', 'handR': 'kill', 'tail2': 'kill'}  # the sheet: cap the neck, the wrists and the tail

CHAINED = {'tail': TAIL, 'flukeL': FLUKE['L'], 'flukeR': FLUKE['R'], **{n: [n] for n in HAIR}}
TRAIL = {  # how each hangs in the water (swim_trail.py)
    'tail': {'hz': (5.2, 2.6), 'ring': 0.55, 'water': (0.4, 1.7), 'most': (5.0, 24.0)},
    **{'fluke' + s: {'hz': (2.6, 2.1), 'ring': 0.5, 'water': (1.4, 2.4), 'most': (16.0, 34.0)} for s in 'LR'},
    **{n: {'hz': (3.4, 3.4), 'ring': 0.3, 'water': (1.6, 1.6), 'most': (13.0, 13.0)} for n in HAIR},
}
CHAINS = [  # in the game, on top of what each clip swings: how it moves him bends the end of his tail and stirs his hair
    {'bones': TAIL[6:], 'stiff': 90.0, 'damp': 9.0, 'weight': 0.0, 'sway': [0.6, 0.23]},
]
FOLLOW = [(('hips_rot', 'spine', 'chest', 'neck', 'head'), 3, 0.30)]
_RIGS = {}


def rig(sk) -> Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = Rig(sk, PALM, CHAINED)
    return _RIGS[id(sk)]


def base(sk, mod=None):
    """The carried pose: upright in the water, the hips a little ahead, the tail in an S and the fluke let out behind; the left arm loose
    and out for balance, the conch carried low before him in the right."""
    from swim_poses import rest
    from tritons_poses import tail
    b = rest(rig(sk).rest())
    b['hips'] = np.array([0.0, 0.035, 0.0])
    b['hips_rot'] = np.array([-5.0, 0.0, 0.0])
    b['spine'], b['chest'] = np.array([1.0, 0.0, 0.0]), np.array([4.0, 0.0, 0.0])
    b['neck'], b['head'] = np.array([1.0, 0.0, 0.0]), np.array([-1.0, 0.0, 0.0])
    b['tail'] = tail(-14.0, 52.0, -30.0)
    b['flukeL'], b['flukeR'] = np.zeros(9), np.zeros(9)
    b['hangL'], b['elbowL'] = np.array([0.215, -0.335, 0.130]), np.array([0.75, -0.1, -0.70])
    b['hangR'], b['elbowR'] = np.array([-0.110, -0.265, 0.270]), np.array([-0.80, -0.35, -0.45])
    b['curlL'], b['thumbL'] = np.array([16.0]), np.array([10.0])
    b['curlR'], b['thumbR'] = np.array([48.0]), np.array([34.0])
    b['rollL'], b['wristL'] = np.array([20.0]), np.array([4.0, 0.0, 0.0])
    return b


def solve(sk, ch):
    return rig(sk).solve(ch)


_CLIPS = {}


def clips(sk):
    import sys
    import tritons_clips
    if id(sk) not in _CLIPS:  # (keyed once: check.py asks for them again and again)
        _CLIPS[id(sk)] = tritons_clips.clips(sk, sys.modules[__name__])
    return _CLIPS[id(sk)]
