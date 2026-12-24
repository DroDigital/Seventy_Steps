"""
Nasht and Kaman-Thah (The Dream-Quest of Unknown Kadath: "the bearded priests Nasht and Kaman-Thah, whose cavern-temple with its pillar of flame lies
not far from the gates of the waking world"; "And the priests shook their pshent-bearing heads"): two men in one body, their skeletons and what the game
reads of them. Sheet: docs/creature_models/nasht_kaman_thah.md (Phase 21c).

Each man and the crown were generated apart with Tripo AI (the sheet has the tasks): priests_pieces.py makes them ready, priests_whole.py joins them,
priests_plan.py has their joints and priests_skin.py their weights; each is solved by himself (priests_rig.py) and his robe hung as cloth (drape.py).
Nasht, in the cream robe and the long white beard, stands to their left (+x) and half a step behind; Kaman-Thah, in the brown, with the short grey one,
to their right. They face +z; metres.
"""

from __future__ import annotations

import sys
from types import SimpleNamespace

import numpy as np

import drape
import priests_plan as plan
import priests_rig
import priests_whole as whole
import tripo
from priests_plan import J, MEN, beards, hand, put, robe, side
from rig import Skeleton

ID, PLAN = 'nasht_kaman_thah', 'jointed'
HEIGHT, RADIUS = 2.160, 0.480  # data/bodies.ts (the sheet's H / R)
TRIS = (5000, 2500, 1150)
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
SHADED_CARRIED = True  # (build.py: their arms hang at rest, and are carried folded)
VIEW = (2.45, (0.0, 1.06, 0.0))
DENSITY = {**{f'{m}_{b}': v for m in MEN for b, v in (('head', 2.3), ('jaw', 2.2), ('crown', 1.15), ('beard1', 1.3), ('beard2', 1.2), ('neck', 1.2))},
           **{b: 1.35 for m in MEN for s in 'LR' for b in hand(m, s)}, **{f'{m}_{b}{s}': 0.8 for m in MEN for b in ('shin', 'foot', 'toe') for s in 'LR'},
           **{b: 0.85 for m in MEN for b in robe(m)}}


class Priests(tripo.Fitted):
    """Their skeleton; each point's bones told by the piece it is on (priests_whole.shares)."""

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
    sk.__class__ = Priests
    return sk


def body():
    return whole.few(0)


def few(target):
    """The mesh the build takes: every piece where it stands, each a shell of its own, already at its own share."""
    P, T = whole.few(0)
    assert len(T) <= target, f'{len(T)} triangles of {target}'
    return P, T


twins, lighter = whole.twins, whole.lighter

LEGS = tuple(f'{n}{s}' for n in ('thigh', 'shin', 'foot', 'toe') for s in 'LR')
TRUNK = {'n': {'hips': (0.80, 0.165), 'spine': (1.06, 0.150), 'chest': (1.22, 0.150)}, 'k': {'hips': (0.80, 0.210), 'spine': (1.04, 0.180), 'chest': (1.20, 0.175)}}
# each trunk bone's capsule: from how low, how broad (his robe's half depth and breadth between them, measured on him)


def clay():
    """A capsule about what each bone holds (build.py reads them as its parts' capsules); the legs, which the robes hide, a lean man's within them: what
    keeps the cloth out (modelDrape.ts)."""
    sk = skeleton()
    skip = tuple(b for m in MEN for b in (*robe(m), *(f'{m}_{n}' for n in LEGS)))
    c = tripo.clay(sk, sk.body, skip=skip)
    for m in MEN:
        for s in 'LR':
            hip, knee, ankle, ball, toe = (put(m, side(m, k, s)) for k in ('thigh', 'knee', 'ankle', 'ball', 'toe'))
            c.cone(f'{m}_thigh{s}', hip, knee, 0.072, 0.052)
            c.cone(f'{m}_shin{s}', knee, ankle, 0.048, 0.038)
            c.cone(f'{m}_foot{s}', ankle, ball, 0.042, 0.036)
            c.cone(f'{m}_toe{s}', ball, toe, 0.030, 0.024)
    for p in c.prims:
        low, wide = TRUNK[p.bone[0]].get(p.bone[2:], (None, None))
        if wide is not None:
            p.a, p.ra, p.rb = np.array([p.a[0], low, p.a[2]]), wide, wide
    return c


def _at(m, p):
    return tuple(float(round(v, 4)) for v in put(m, p))


ANCHORS = {  # a named point on a bone, in the rest pose
    'nasht': ('n_chest', _at('n', (0.0, 1.34, 0.12))), 'kaman': ('k_chest', _at('k', (0.0, 1.31, 0.15))),
    'mouth': ('n_head', _at('n', (0.0, 1.60, 0.13))), 'mouthK': ('k_head', _at('k', (0.0, 1.57, 0.14))),
    'head': ('n_head', _at('n', (0.0, 1.69, 0.03))), 'headK': ('k_head', _at('k', (0.0, 1.655, 0.045))),
    'crown': ('n_crown', _at('n', (0.0, 2.05, 0.0))), 'crownK': ('k_crown', _at('k', (0.0, 2.02, 0.01))),
    'chest': ('k_chest', _at('k', (0.0, 1.31, 0.15))), 'back': ('n_chest', _at('n', (0.0, 1.30, -0.13))),
    'beard': ('n_beard2', _at('n', (0.0, 1.30, 0.165))), 'beardK': ('k_beard1', _at('k', (0.0, 1.48, 0.165))),
    'gust': ('n_chest', (0.0, 1.36, 2.20)),  # (what the four palms put back: two paces out before the two of them)
}
FEET = [m + s for m in 'nk' for s in 'LR']
for _m in MEN:
    for _s in 'LR':
        _x = 1.0 if _s == 'L' else -1.0
        _w, _k, _a, _b, _t = (np.array(side(_m, _n, _s)) for _n in ('wrist', 'knuckle', 'ankle', 'ball', 'toe'))
        _name = _m.upper() + _s
        ANCHORS.update({
            'hand' + _name: (f'{_m}_hand{_s}', _at(_m, _w + (_k - _w) * 0.6)), 'palm' + _name: (f'{_m}_hand{_s}', _at(_m, _w + (_k - _w) * 0.62 + [-0.018 * _x, 0.0, 0.0])),
            'tip' + _name: (f'{_m}_fa2{_s}', _at(_m, plan.digit(_m, 'fa', _s)[2])),
            'foot' + _name: (f'{_m}_foot{_s}', _at(_m, (_a[0] * 0.5 + _b[0] * 0.5, 0.0, (_a[2] + _b[2]) / 2))),
            'heel' + _name: (f'{_m}_foot{_s}', _at(_m, (_a[0], 0.0, _a[2] - 0.035))), 'ball' + _name: (f'{_m}_foot{_s}', _at(_m, (_b[0], 0.0, _b[2]))),
        })
ANCHORS['palmNasht'], ANCHORS['palms'] = ANCHORS['palmNR'], ANCHORS['palmKL']  # (the hand the flame goes from; the two inner ones, side by side)

STRIKES = {'nasht_ward': ('palmNL', 'palmNR', 'palmKL', 'palmKR'), 'nasht_palms': ('gust',)}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {}
for _m, _who, _k in (('n', 'nasht', '1'), ('k', 'kaman', '2')):
    PARTS.update({
        _who: [f'{_m}_{_b}' for _b in ('hips', 'spine', 'chest', 'clavL', 'clavR')], 'head' + _k: [f'{_m}_{_b}' for _b in ('neck', 'head', 'jaw')],
        'crown' + _k: [_m + '_crown'], 'beard' + _k: beards(_m), 'robe' + _k: robe(_m),
        **{'arm' + _s + _k: [f'{_m}_arm{_s}'] for _s in 'LR'}, **{'sleeve' + _s + _k: [f'{_m}_fore{_s}', f'{_m}_sleeve{_s}'] for _s in 'LR'},
        **{'palm' + _s + _k: hand(_m, _s) for _s in 'LR'}, **{'leg' + _s + _k: [f'{_m}_{_b}{_s}' for _b in ('thigh', 'shin', 'foot', 'toe')] for _s in 'LR'},
    })
PARTS['nasht'] += ['n_root', 'root']  # (the game asks one root of a body: what both stand on is told as Nasht's, and Kaman-Thah's own standing as his)
PARTS['kaman'] += ['k_root']
CLOTH = ('robe1', 'robe2', *('sleeve' + s + k for s in 'LR' for k in '12'))
LOOSE_PARTS = ('beard1', 'beard2')
SEVER = {}  # (no blood is drawn of them: data/gore.ts; they kneel, and the flame takes them)

CHAINS = [  # what never rests: their beards
    {'bones': ['n_beard1', 'n_beard2'], 'stiff': 85.0, 'damp': 9.0, 'weight': 0.25, 'sway': [1.2, 0.32]},
    {'bones': ['k_beard1'], 'stiff': 140.0, 'damp': 11.0, 'weight': 0.2, 'sway': [0.8, 0.41]},
]


def _hung(m, stiff, weight, sway):
    """What the game's cloth solver reads for man `m`'s robe (drape.record's, for his bones and where he stands)."""
    r = drape.record(plan.ROWS[m], plan.ROBE_Z[m], stiff=stiff, weight=weight, sway=sway)
    return {**r, 'columns': [[f'{m}_{b}' for b in c] for c in r['columns']], 'legs': [f'{m}_{b}' for b in r['legs']],
            'hems': [[round(float(v), 5) for v in put(m, h)] for h in r['hems']]}


DRAPE = [_hung('n', 42.0, 1.1, (0.7, 0.17)), _hung('k', 46.0, 1.25, (0.6, 0.14))]
FOLLOW = [((f'{m}_chest', f'{m}_neck', f'{m}_head', f'{m}_crown'), 3, 0.30) for m in MEN]
_RIGS = {}


def rig(sk) -> priests_rig.Pair:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = priests_rig.Pair(sk)
    return _RIGS[id(sk)]


def base(sk, mod=None):
    """The carried pose: side by side, each turned a little to the other, their hands in their sleeves."""
    from priests_pose import stood
    return stood()


def solve(sk, ch):
    return rig(sk).solve(ch)


_CLIPS = {}


def clips(sk):
    import priests_clips
    if id(sk) not in _CLIPS:
        _CLIPS[id(sk)] = priests_clips.clips(sk, sys.modules[__name__])
    return _CLIPS[id(sk)]
