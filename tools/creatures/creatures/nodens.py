"""
Nodens, Lord of the Great Abyss (The Strange High House in the Mist: "upon dolphins' backs was balanced a vast crenulate shell wherein rode the grey
and awful form of primal Nodens"): his skeleton and what the game reads of his body. Sheet: docs/creature_models/nodens.md (Phase 21a).

The god, the shell, the dolphin and the lock of hair were generated apart with Tripo AI (the sheet has the tasks): nodens_pieces.py and
nodens_shell.py bring each down, nodens_locks.py lays the locks and stands the flames on them, nodens_whole.py joins them. His joints are
nodens_plan.py's, his skin's weights nodens_skin.py's, his page nodens_paint.py's. swim_rig.py turns a clip's channels into his bones and
nodens_solve.py lays the shell on the dolphins and stands him in it. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import sys
from types import SimpleNamespace

import numpy as np

import nodens_plan as plan
import nodens_solve
import nodens_whole as whole
import tripo
from nodens_morphs import MORPHS  # noqa: F401  (the build reads it here)
from rig import Skeleton

ID, PLAN = 'nodens', 'jointed'
HEIGHT, RADIUS = 2.88, 0.96  # data/bodies.ts (the sheet's H; R grown with the shell)
TRIS = (17000, 8200, 3500)  # a named horror's budget (docs/CREATURE_MODELS.md, Triangles)
PAGE = 1024
OWN_MATTER = True
SKINS = ['base']
VIEW = (3.6, (0.0, 1.40, 0.1))
HAIR = tuple(plan.LOCKS)
LOCK_BONES = [b for n in plan.LOCKS for b in plan.lock_bones(n)]
DOLPHIN = {s: [b + s for b in ('dol', 'dhd', *plan.DTAIL, 'dfa', 'dfb')] for s in 'LR'}
HANDS = {s: [d + s for d in ('hand', *plan.DIGITS)] for s in 'LR'}
DENSITY = {'head': 2.3, 'jaw': 2.3, 'neck': 1.2, 'chest': 1.1, 'legs1': 0.62, 'legs2': 0.45, 'shell': 0.60, **{b: 1.25 for b in LOCK_BONES},
           **{b: 1.7 for s in 'LR' for b in HANDS[s]}, **{b: 0.95 for s in 'LR' for b in DOLPHIN[s]}, **{'dhd' + s: 1.45 for s in 'LR'}}


class Nodens(tripo.Fitted):
    """His skeleton; each point's bones told by the piece it is on (nodens_whole.shares)."""

    MESHED = True

    def dense(self):
        if getattr(self, '_w', None) is None:
            self._P, tris = whole.few(0)
            self._w = whole.shares(self._P, tris, self.names)
        return self._w

    @property
    def body(self):
        self.dense()
        return SimpleNamespace(P=self._P)

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        w = whole.shares(points, faces, self.names)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_P')})


def skeleton() -> Skeleton:
    sk = plan.bones(Skeleton())
    sk.__class__ = Nodens
    return sk


def body():
    return whole.few(0)


def few(target):
    """The mesh the build takes: every piece where it stands, each a shell of its own, already at its own share."""
    P, T = whole.few(0)
    assert len(T) <= target, f'{len(T)} triangles of {target}'
    return P, T


twins, lighter = whole.twins, whole.lighter


def clay():
    """A capsule about what each bone holds (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body)


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


_G = lambda *p: _at(plan.man(p))  # noqa: E731
_D = lambda s, *p: _at(plan.dolphin(p, s))  # noqa: E731
_S = lambda x, y, z: _at((x, y + plan.SHELL_BOTTOM, z))  # noqa: E731
ANCHORS = {  # a named point on a bone, in the rest pose
    'head': ('head', _G(0.0, 2.28, 0.05)), 'crown': ('head', _G(0.0, 2.45, 0.0)), 'brow': ('head', _G(0.0, 2.33, 0.18)), 'mouth': ('head', _G(0.0, 2.155, 0.21)), 'chin': ('jaw', _G(0.0, 2.08, 0.18)),
    'cry': ('head', _G(0.0, 1.70, 2.70)),  # (his voice, two paces out from his lips)
    'chest': ('chest', _G(0.0, 1.75, 0.13)), 'back': ('chest', _G(0.0, 1.75, -0.25)), 'belly': ('hips', _G(0.0, 1.30, 0.17)), 'girdle': ('hips', _G(0.17, 1.33, 0.16)),
    'beard': ('brdC4', _at(plan.man(plan.LOCKS['brdC'])[-1])),
    'shell': ('shell', _S(0.0, 0.0, 0.15)), 'shellFore': ('shell', _S(0.0, 0.58, 1.05)), 'shellL': ('shell', _S(1.04, 0.62, 0.05)), 'shellR': ('shell', _S(-1.04, 0.62, 0.05)),
    'rimL': ('shell', _S(0.72, 0.62, 0.80)), 'rimR': ('shell', _S(-0.72, 0.62, 0.80)), 'rimFore': ('shell', _S(0.0, 0.60, 1.08)),
}
for _s, _m in (('L', 1.0), ('R', -1.0)):
    _h = plan.HANDS[_s]
    _palm = np.mean([np.array(plan.J['wrist']) * [_m, 1, 1], *[_h[f][0] for f in ('f1', 'f2', 'f3', 'f4')]], 0)
    ANCHORS.update({
        'shoulder' + _s: ('clav' + _s, _G(0.30 * _m, 1.96, -0.10)), 'elbow' + _s: ('fore' + _s, _G(0.565 * _m, 1.60, -0.20)), 'wrist' + _s: ('hand' + _s, _G(0.862 * _m, 1.335, 0.061)),
        'palm' + _s: ('hand' + _s, _at(plan.man(_palm))), 'tip' + _s: ('f2b' + _s, _G(*_h['f2'][2])), 'thumb' + _s: ('thb' + _s, _G(*_h['th'][2])),
        'dolphin' + _s: ('dhd' + _s, _D(_s, 0.0, 0.20, 1.00)), 'melon' + _s: ('dhd' + _s, _D(_s, 0.0, 0.40, 0.72)), 'dorsal' + _s: ('dol' + _s, _D(_s, 0.0, 0.66, -0.02)),
        'dback' + _s: ('dol' + _s, _D(_s, 0.0, 0.46, 0.25)), 'flukes' + _s: ('dt5' + _s, _D(_s, 0.0, 0.20, -1.0)),
    })
for _s in 'LR':
    ANCHORS['hand' + _s] = ANCHORS['palm' + _s]

STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'nodens_hand': ('handR', 'tipR'), 'nodens_palm': ('palmL', 'tipL'), 'nodens_dolphins': ('dolphinR',), 'nodens_dolphins_2': ('dolphinL',),
    'nodens_dolphins_3': ('shellFore', 'shell'), 'nodens_bellow': ('cry',),
}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'body': ['root', 'hips', 'spine'], 'chest': ['chest', 'clavL', 'clavR'], 'neck': ['neck'], 'head': ['head', 'jaw'], 'legs': ['legs1', 'legs2'],
    'armL': ['armL'], 'armR': ['armR'], 'forearmL': ['foreL'], 'forearmR': ['foreR'], 'handL': HANDS['L'], 'handR': HANDS['R'],
    'beard': [b for n in plan.LOCKS if n[:3] in ('brd', 'lip') for b in plan.lock_bones(n)],
    'hair': [b for n in plan.LOCKS if n[:3] in ('for', 'sid', 'bak') for b in plan.lock_bones(n)],
    'shell': ['shell'],
    **{f'dolphin{s}': ['dol' + s, 'dhd' + s, 'dfa' + s, 'dfb' + s] for s in 'LR'}, **{f'flukes{s}': [b + s for b in plan.DTAIL] for s in 'LR'},
}
LOOSE_PARTS = ('hair', 'beard')  # wet locks on a shoulder and a breast
CLOTH = ('legs',)  # the cloth wrapped about his hips, which a hand laid on it presses in
SEVER = {}  # (he does not fall: shell and god sink through the ground, and no body lies)

CHAINED = {**{n: plan.lock_bones(n) for n in plan.LOCKS}, **{'dtail' + s: [b + s for b in plan.DTAIL] for s in 'LR'}, **{'dhead' + s: ['dhd' + s] for s in 'LR'}}
_HANG = {'brd': ((2.6, 1.5), (1.0, 2.0), (12.0, 34.0)), 'lip': ((3.2, 2.2), (1.0, 1.8), (12.0, 30.0)), 'for': ((2.8, 1.6), (1.0, 2.0), (12.0, 32.0)),
         'sid': ((3.0, 1.9), (0.8, 1.6), (9.0, 24.0)), 'bak': ((2.5, 1.4), (1.0, 2.0), (11.0, 32.0))}
TRAIL = {  # how each hangs in the water (swim_trail.py)
    **{n: dict(zip(('hz', 'water', 'most'), _HANG[n[:3]]), ring=0.42) for n in plan.LOCKS},
    **{'dtail' + s: {'hz': (5.0, 2.8), 'ring': 0.55, 'water': (0.3, 1.2), 'most': (5.0, 18.0)} for s in 'LR'},
    **{'dhead' + s: {'hz': (5.0, 5.0), 'ring': 0.6, 'water': (0.2, 0.2), 'most': (6.0, 6.0)} for s in 'LR'},
}
CHAINS = [  # in the game, on top of what each clip swings: how it moves him stirs his locks
    {'bones': plan.lock_bones(n), 'stiff': 55.0, 'damp': 7.5, 'weight': 0.0, 'sway': [0.8, 0.27]} for n in plan.LOCKS if n[:3] != 'lip'
]
FOLLOW = [(('hips_rot', 'spine', 'chest', 'neck', 'head'), 3, 0.30)]
_RIGS = {}


def rig(sk) -> nodens_solve.Borne:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = nodens_solve.Borne(sk, plan.PALM, CHAINED, jaw=True)
    return _RIGS[id(sk)]


FREE = ('shell', 'shell_at', *[k + s for k in ('dol', 'dfa', 'dfb') for s in 'LR'], 'outL', 'outR', *['dol' + s + '_at' for s in 'LR'], 'stand', 'jaw')


def base(sk, mod=None):
    """The carried pose: he stands in the shell, a little back on his heels, the right hand held low and open as he held it out to Olney, the left
    on his girdle; the dolphins a little nose up under their load."""
    from swim_poses import rest
    b = rest(rig(sk).rest(), more=FREE)
    b.update({n: np.zeros(3 * len(bones)) for n, bones in CHAINED.items()})
    b['ride'], b['poise'] = np.array([1.0]), np.array([0.62])
    b['morph_flames'], b['morph_flick'], b['morph_maw'] = np.array([0.22]), np.array([0.0]), np.array([0.0])
    b['hips'] = np.array([0.0, -0.025, -0.03])
    b['hips_rot'], b['spine'], b['chest'] = np.array([-3.0, 0.0, 0.0]), np.array([1.0, 0.0, 0.0]), np.array([4.0, 0.0, 0.0])
    b['neck'], b['head'] = np.array([5.0, 0.0, 0.0]), np.array([1.0, 0.0, 0.0])
    b['hangR'], b['elbowR'] = np.array([-0.30, -0.66, 0.30]), np.array([-0.70, -0.1, -0.75])
    b['rollR'], b['wristR'] = np.array([10.0]), np.array([-12.0, 0.0, 0.0])
    b['curlR'], b['thumbR'], b['spreadR'] = np.array([6.0]), np.array([4.0]), np.array([4.0])
    b['hangL'], b['elbowL'] = np.array([0.090, -0.637, 0.459]), np.array([0.96, 0.09, -0.25])  # (the palm laid on the cloth over his hip, the fingers down and in)
    b['rollL'], b['wristL'] = np.array([31.7]), np.array([34.0, 18.0, 16.3])
    b['curlL'], b['thumbL'] = np.array([14.0]), np.array([8.0])
    for s in 'LR':
        b['dol' + s] = np.array([-4.0, 0.0, 0.0])
        b['dhead' + s] = np.array([5.0, 0.0, 0.0])
        b['dtail' + s] = np.array([2.0, 0.0, 0.0, 3.0, 0.0, 0.0, 4.0, 0.0, 0.0, 3.0, 0.0, 0.0, 0.0, 0.0, 0.0])
    return b


def solve(sk, ch):
    return rig(sk).solve(ch)


_CLIPS = {}


def clips(sk):
    import nodens_clips
    if id(sk) not in _CLIPS:  # (keyed once: check.py asks for them again and again)
        _CLIPS[id(sk)] = nodens_clips.clips(sk, sys.modules[__name__])
    return _CLIPS[id(sk)]


