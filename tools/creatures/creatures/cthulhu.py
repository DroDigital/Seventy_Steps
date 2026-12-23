"""
Cthulhu (`public/creatures/models/cthulhu.s7m`; The Call of Cthulhu: "A mountain walked or stumbled"; the idol: "a monster of vaguely
anthropoid outline, but with an octopus-like head whose face was a mass of feelers, a scaly, rubbery-looking body, prodigious claws on hind
and fore feet, and long, narrow wings behind"): his skeleton and what the game reads of his body. Sheet: docs/creature_models/cthulhu.md.

His body was generated with Tripo AI from views of a picture drawn for him (cthulhu_source.py) and made one skin (cthulhu_flesh.py); his
feelers, wings and eyes, the weed on him and the flaps his head bursts into are made by hand (cthulhu_pieces.py). The
skeleton is the module's own: a bent spine, two arms and two legs with their claws, seven heaps of flesh that come after them, ten bones to
each of twelve feelers, sixteen to a wing. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import cthulhu_body as made_by
import cthulhu_burst as burst
import cthulhu_eyes as eyes
import cthulhu_feelers as feelers
import cthulhu_flesh as flesh
import cthulhu_limbs as parts
import cthulhu_morphs
import cthulhu_pieces as pieces
import cthulhu_pose as pose
import cthulhu_source as source
import cthulhu_weed as weed
import cthulhu_wings as wings
import tripo
from rig import Skeleton

ID = 'cthulhu'
PLAN = 'colossus'
KIND = 'horror'
HEIGHT, RADIUS = 40.0, 12.0  # data/bodies.ts (the sheet's H / R): drawn up to his height; hunched as he is carried he comes to thirty-two
OVER = 0.0
TRIS = (34000, 20000, 14000)  # a colossus's (docs/CREATURE_MODELS.md, Triangles)
EXTRA_TRIS = pieces.PIECES
PAGE = 2048
OWN_MATTER = True  # its page's own colour measured into the meta
SKINS = ['base']
VIEW = (44.0, (0.0, 16.5, 0.0))
WAYS = {'unwrap': 'own'}  # the body cut at its parts, each feeler one strip (cthulhu_uv.py)

FEELERS = [b for a in parts.NAMES for b in parts.bones(a)]
WINGS = {s: wings.names(s) for s in 'LR'}
WEED = {s: weed.names(s) for s in 'LR'}
PETALS = [f'petal{i}{k}' for i in range(burst.COUNT) for k in 'ab']
EYES = eyes.NAMES
HANDS = {s: [f'{k}{i}{s}' for i in range(len(source.DIGITS)) for k in ('dig', 'tip')] for s in 'LR'}
TOES = {s: [f'toe{i}{s}' for i in range(len(source.TOES))] for s in 'LR'}
DENSITY = {**{'eye' + s: 5.0 for s in EYES}, **{'lid' + s: 2.4 for s in EYES}, 'head': 1.35, 'mantle1': 1.15, **{b: 1.2 for s in 'LR' for b in HANDS[s]},
           **{b: 0.85 for s in 'LR' for b in WINGS[s]}, **{b: 1.25 for b in FEELERS}, 'rump': 0.8, 'sag': 0.7, **{b: 0.8 for b in PETALS}}


class _Shaped:
    """The skin as tripo.clay reads one: its points."""

    @property
    def P(self):
        return flesh.shaped()[0]


SHAPED = _Shaped()


class Vast(tripo.Fitted):
    """His skeleton, weighted by place (cthulhu_body.weights; what is made by hand as its own module says)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            self._w = made_by.weights(self.names, SHAPED.P)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4):
        p = np.asarray(points, float).reshape(-1, 3)
        w = made_by.weights(self.names, p)
        at, held = _made_by_hand()
        d, i = at.query(p, distance_upper_bound=1e-3)
        on = np.isfinite(d)
        w[on] = 0.0
        for k in np.flatnonzero(on):
            for b, v in held[i[k]]:
                w[k, self.names.index(b)] = v
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= np.maximum(top.sum(1, keepdims=True), 1e-9)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k != '_w'})


_HELD = []


def _made_by_hand():
    """The points of his feelers and his wings in a tree, and what holds each."""
    if not _HELD:
        from scipy.spatial import cKDTree
        P, held = [], []
        for s, kind, p, _, at, _ in wings.meshes():
            two = wings.shares(kind, at, s)
            P.append(p)
            held += [[(b, float(v[i])) for b, v in two.items() if v[i] > 0.0] for i in range(len(p))]
        for e in feelers.pieces():
            P.append(e['points'])
            held += e['blend']
        _HELD.append((cKDTree(np.concatenate(P)), held))
    return _HELD[0]


def skeleton() -> Skeleton:
    sk = Skeleton()
    body = pose.core()
    for i, b in enumerate(body.names):
        up = body.parent[i]
        sk.bone(b, None if up < 0 else body.names[up], tuple(body.head[i]), tuple(body.tail[b]) if b in body.tail else None)
    for s in 'LR':
        for i, (a, b, c) in enumerate(source.DIGITS):
            sk.bone(f'dig{i}{s}', 'hand' + s, tuple(source.sided(a, s)), tuple(source.sided(b, s)))
            sk.bone(f'tip{i}{s}', f'dig{i}{s}', tuple(source.sided(b, s)), tuple(source.sided(c, s)))
        for i, (a, b) in enumerate(source.TOES):
            sk.bone(f'toe{i}{s}', 'foot' + s, tuple(source.sided(a, s)), tuple(source.sided(b, s)))
    middle = source.grown((0.0, 0.62, -0.08))
    for b, (c, _, _) in made_by.heaps().items():
        c = source.grown(c)
        sk.bone(b, made_by.UPON[b], tuple(c), tuple(c + 0.25 * (c - middle)))
    for s in 'LR':
        sk.kin['clav' + s].add('flank' + s)  # (the skin of his side runs up into his armpit: it is the shoulder's neighbour, as a man's breast is)
    for name, c, r, way in source.eyes():
        for k in ('eye', 'lid'):
            sk.bone(k + name, 'head', tuple(c), tuple(c + r * way))
    for a in parts.NAMES:
        j = parts.rest(a)
        for i, b in enumerate(parts.bones(a)):
            sk.bone(b, 'head' if i == 0 else parts.bones(a)[i - 1], tuple(j[i]), tuple(j[i + 1]))
    for s in 'LR':
        for b, (o, e) in wings.joints(s).items():
            k = b[5:]
            up = {'A': 'chest', 'B': f'wing{s}A', 'H': f'wing{s}B', 'K': f'wing{s}H'}.get(k) or (f'wing{s}H' if k[1] == 'a' else f'wing{s}{k[0]}{chr(ord(k[1]) - 1)}')
            sk.bone(b, up, tuple(o), tuple(e))
        for b, (o, e, host) in weed.joints(s).items():
            sk.bone(b, host, tuple(o), tuple(e))
    for b, (o, e) in burst.joints().items():
        sk.bone(b, 'head' if b[-1] == 'a' else b[:-1] + 'a', tuple(o), tuple(e))
    assert len(sk.names) <= 256, len(sk.names)
    sk.__class__ = Vast
    return sk


def body():
    """The mesh build.py collapses: the one skin."""
    return flesh.shaped()


def extras(sk, p, t):
    """What is made by hand, the same in every level of detail."""
    return pieces.pieces()


def twins(points, tris):
    return pieces.twins(tris)


def unwrap(points, tris):
    import cthulhu_uv
    return cthulhu_uv.unwrap(points, tris)


BY_HAND = tuple(k + s for s in EYES for k in ('eye', 'lid')) + tuple(b for s in 'LR' for b in (*WINGS[s], *WEED[s])) + tuple(PETALS)


def clay():
    """A capsule about what each bone holds: the body's fitted to its skin, a feeler's and a wing's of their girth there."""
    sk = skeleton()
    c = tripo.clay(sk, SHAPED, skip=tuple(['root', *FEELERS]) + BY_HAND)
    for a in parts.NAMES:
        j, at = parts.rest(a), parts.steps(a)[1]
        for i, b in enumerate(parts.bones(a)):
            c.cone(b, j[i], j[i + 1], float(parts.girth(a, at[i])), float(parts.girth(a, at[i + 1])))
    for name, e, r, way in source.eyes():
        c.cone('eye' + name, e, e + 0.01 * way, r, r)
    for s in 'LR':
        for b, (o, e) in wings.joints(s).items():
            r = {'A': 0.9, 'B': 0.65, 'H': 0.4, 'K': 0.25}.get(b[5:], {'a': 0.27, 'b': 0.24, 'c': 0.18}.get(b[-1]))
            c.cone(b, o, e, r, 0.8 * r)
        for b, (o, e, _) in weed.joints(s).items():
            c.cone(b, o, e, 0.4, 0.2)
    for b, (o, e) in burst.joints().items():
        c.cone(b, o, e, 0.3, 0.3)
    return c


def _spare(p):
    """More of the triangles kept about the eyes and the brow and in the hands, fewer on his seat."""
    u = p / source.S - [0.0, 0.0, source.AHEAD]
    near = np.min([np.linalg.norm(p - c, axis=1) - r for _, c, r, _ in source.eyes()], 0)
    hand = (u[:, 1] < 0.36) & (u[:, 2] > 0.03) & (np.abs(u[:, 0]) > 0.215)
    face = (u[:, 1] > 0.69) & (u[:, 1] < 0.80) & (u[:, 2] > 0.19) & (np.abs(u[:, 0]) < 0.11)
    return 0.34 * (near < 0.9) + 0.10 * hand + 0.14 * face


def few(target):
    """His skin brought to its triangles."""
    from hose_mesh import _whole
    from mesh_ops import decimate
    p, q = flesh.shaped()
    p, t = _whole(p, np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]))
    p, t = _whole(*decimate(p, t, target, spare=_spare(p), first=2.0))
    p[:, 1] = np.maximum(p[:, 1], 0.0)
    return p, t


# --- what the game reads ---

def _anchors():
    out = {}
    for name, c, r, way in source.eyes():
        out['eye' + name] = ('eye' + name, c + r * way)
    out['mouth'] = ('head', source.grown((0.0, 0.690, 0.270)))  # behind the feelers: where his voice leaves
    out['brow'] = ('head', source.grown((0.0, 0.790, 0.285)))
    out['mantle'] = ('mantle1', source.grown((0.0, 0.905, 0.150)))  # what the bow of a ship goes into
    out['crown'] = ('mantle2', source.grown((0.0, 0.970, 0.030)))
    out['breast'] = ('spine2', source.grown((0.0, 0.600, 0.120)))
    out['belly'] = ('belly', source.grown((0.0, 0.480, 0.090)))
    for s in 'LR':
        out['palm' + s] = ('hand' + s, source.sided((0.335, 0.300, 0.150), s))
        for i, (_, b, c) in enumerate(source.DIGITS):
            out[f'claw{i}{s}'] = (f'tip{i}{s}', source.sided(0.25 * np.array(b) + 0.75 * np.array(c), s))
        out['heel' + s] = ('foot' + s, source.sided((0.160, 0.0, -0.200), s))
        out['ball' + s] = ('foot' + s, source.sided((0.195, 0.0, -0.050), s))  # (what a foot rolls over: cthulhu_clips.py JOINTS)
        out['wrist' + s] = (f'wing{s}H', wings.joints(s)[f'wing{s}H'][0])
        for i in range(1, 5):
            out[f'web{i}{s}'] = (f'wing{s}{i}c', np.mean(wings.joints(s)[f'wing{s}{i}c'], 0))
    for a in parts.NAMES:
        j, n = parts.rest(a), parts.BONES
        out[a + '_mid'], out[a + '_far'] = (f'{a}_{n // 2}', j[n // 2]), (f'{a}_{n - 2}', j[n - 2])
        out[a + '_tip'] = (f'{a}_{n - 1}', 0.2 * j[n - 1] + 0.8 * j[n])
    return {k: (b, tuple(round(float(v), 5) for v in at)) for k, (b, at) in out.items()}


ANCHORS = _anchors()  # a named point on a bone, in the rest pose
_CLAWS = {s: tuple(f'claw{i}{s}' for i in range(5)) + ('palm' + s,) for s in 'LR'}
_LASH = tuple(a + end for a in parts.NAMES for end in ('_mid', '_far', '_tip'))
STRIKES = {
    'cthulhu_feelers': _LASH, 'cthulhu_claw': _CLAWS['L'], 'cthulhu_claw_2': _CLAWS['R'], 'cthulhu_seize': _CLAWS['L'] + _CLAWS['R'], 'cthulhu_fall': ('mouth', 'brow', 'mantle', 'breast') + _CLAWS['L'] + _CLAWS['R'],
    'cthulhu_wings': tuple(f'web{i}{s}' for i in range(1, 5) for s in 'LR') + _LASH,  # (the gust: his wings, and what it carries before it)
    'cthulhu_drown_burst': ('mouth', 'breast', *_CLAWS['L'], *_CLAWS['R']),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
PARTS = {
    'stalk': ['root', 'hips', 'spine1', 'sag', 'rump', 'belly'],  # (his trunk: a part named `stalk...` is one the game keeps the player out of, systems/stance.ts: sunk to the breast it is what stands in the court)
    'breast': ['spine2', 'chest', 'flankL', 'flankR'],
    'head': ['neck', 'head', 'mantle1', 'mantle2'] + ['lid' + s for s in EYES],
    'eyes': ['eye' + s for s in EYES],
    **{b + s: v for s in 'LR' for b, v in (('arm', ['clav' + s, 'arm' + s]), ('fore', ['fore' + s]), ('paw', ['hand' + s, *HANDS[s]]),
                                           ('thigh', ['thigh' + s]), ('shin', ['shin' + s]), ('foot', ['foot' + s, *TOES[s]]), ('wing', WINGS[s]), ('weed', WEED[s]))},
    'feelers': FEELERS,
    'flaps': PETALS,
}
SOFT_PARTS = ('stalk', 'breast', 'head')
OWN_MEASURE = True  # (forty metres of him: the self-hit gate's limits are in his own measure, selfhit.own_measure)
CLOTH = ('weedL', 'weedR', 'wingL', 'wingR')
LOOSE_PARTS = ('feelers', 'flaps', 'weedL', 'weedR')  # (feelers whose passing into each other cannot be seen in play, the author, 2026-12-20; rags; and what is not there but in one clip)
MORPHS, SHADES = cthulhu_morphs.MORPHS, cthulhu_morphs.SHADES
EASED = [*FEELERS, *(b for s in 'LR' for b in WEED[s])]  # (what hangs from him: a turn too sudden for it shared out over the frames about it, easeturns.py)
SCALES = [*made_by.UPON, 'chest', 'neck', *PETALS]
SEVER = {}
CHAINS = []
STAGES = {'phase': (0, 1), 'phase@2': (1, 2), 'cthulhu_rise': (1, 1), 'cthulhu_wings': (1, 1), 'cthulhu_drown': (2, 2), 'cthulhu_drown_burst': (2, 2), 'burst': (2, 2), 'death': (2, 2)}  # which phases of his fight a clip that is not the first's begins and ends in


def base(sk=None, stage=0):
    return pose.base(stage)


solve = pose.solve


def clips(sk):
    import cthulhu_clips
    return cthulhu_clips.clips()
