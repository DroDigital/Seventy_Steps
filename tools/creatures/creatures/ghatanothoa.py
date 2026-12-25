"""
Ghatanothoa (`public/creatures/models/ghatanothoa.s7m`; Out of the Aeons: "gigantic—tentacled—proboscidian—octopus-eyed—semi-amorphous—
plastic—partly squamous and partly rugose"): its skeleton and what the game reads of its body. How it is posed: ghatanothoa_pose.py; how
it moves: ghatanothoa_clips.py, its blows ghatanothoa_blows.py, its coming, its change and its death ghatanothoa_fall.py. Sheet:
docs/creature_models/ghatanothoa.md (a hill of slumped flesh on a skirt of sixteen tentacles, three octopus' eyes low in front, one trunk
that lies coiled over its face and, from half its life, rears to the full twenty metres).

Its mound, a tentacle and the trunk were generated with Tripo AI (the sheet has the tasks) and brought unrigged; ghatanothoa_flesh.py joins
them into one skin and ghatanothoa_body.py weights it. The skeleton is the module's own: five masses one on another, eight lobes in the
flanks, the face with three eyes, their bars and lids, eight bones to a tentacle (ghatanothoa_limbs.py), seventeen to the trunk and one to
its lip. No part of it bends at a joint: a tentacle is posed as one curve of its own length, which it can be drawn out past, the trunk by
the shape it lies in (ghatanothoa_trunk.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import ghatanothoa_body as made_by
import ghatanothoa_flesh as flesh
import ghatanothoa_limbs as parts
import ghatanothoa_pieces as pieces
import ghatanothoa_pose as pose
import ghatanothoa_source as source
import tripo
from rig import Skeleton

ID = 'ghatanothoa'
PLAN = 'soft'
KIND = 'horror'
HEIGHT, RADIUS = 20.0, 6.0  # data/bodies.ts (the sheet's H / R)
OVER = 0.6
TRIS = (20000, 9500, 4000)  # the top of a horror's range, for sixteen tentacles and a trunk (the sheet, Page and paint)
EXTRA_TRIS = pieces.PIECES
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta
SKINS = ['base']
VIEW = (27.0, (0.0, 8.6, 1.5))
WAYS = {'unwrap': 'own'}  # each limb one strip, the heap in a few large pieces (ghatanothoa_uv.py)
RINGS = {'root': (8, 1.9), 'skirt': (8, 1.7), 'trunk': (12, 2.4)}  # points to a ring of a limb, and rings to a bone

MASSES = [b for b, _ in made_by.CHAIN]
LOBES = pose.LOBES
LIMB_BONES = [b for a in parts.NAMES for b in parts.bones(a)]
TRUNK = pose.TRUNK
EYES = pieces.EYES
DENSITY = {**{k + s: v for s in EYES for k, v in (('eye', 2.4), ('bar', 1.0), ('lid', 1.7), ('low', 1.7))}, 'face': 1.35, 'lip': 2.0, 'crown': 0.75, 'mass2': 0.85,
           **{b: 1.3 for b in TRUNK[11:]}, **{b: 1.15 for a in parts.ROOTS for b in parts.bones(a)}, **{b: 0.8 for a in parts.NAMES if parts.number(a) > 4 for b in parts.bones(a)}}


class _Shaped:
    """The skin as tripo.clay reads one: its points."""

    @property
    def P(self):
        return flesh.shaped()[0]


SHAPED = _Shaped()


class Heap(tripo.Fitted):
    """Its skeleton, weighted by place (ghatanothoa_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            self._w = made_by.weights(self.names, SHAPED.P)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4):
        w = made_by.weights(self.names, np.asarray(points, float).reshape(-1, 3))
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= np.maximum(top.sum(1, keepdims=True), 1e-9)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k != '_w'})


NEAR = ('body', 'mass0', 'mass1')  # what the first links of a tentacle grow out of


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    at = {b: h for b, h in made_by.CHAIN}
    tops = [h for _, h in made_by.CHAIN[1:]] + [made_by.TOP]
    for (b, h), top in zip(made_by.CHAIN, tops):
        sk.bone(b, pose.UPON[b], (0.0, at[b], 0.0), (0.0, top, 0.0))
    sk.bone('face', pose.UPON['face'], made_by.FACE, (0.0, made_by.FACE[1], 5.2), kin=('mass0', 'mass2'))
    for s in 'LR':
        for k, (_, on) in made_by.SWELLS.items():
            c = made_by.swell(s, k)
            sk.bone(f'swell{s}{k}', on, tuple(c), tuple(c * [1.25, 1.0, 1.25]))
    for s in EYES:
        c = source.eye(s)
        ahead = tuple(c + source.BALL[s] * source.looks(s))
        for k in ('eye', 'bar', 'lid', 'low'):
            sk.bone(k + s, 'face', tuple(c), ahead)
    for a in (*parts.NAMES, parts.TRUNK):
        j = parts.rest(a)
        on, kin = ('face', ('mass1', 'mass2', 'crown')) if a == parts.TRUNK else ('mass0', NEAR)
        for i, b in enumerate(parts.bones(a)):
            sk.bone(b, on if i == 0 else parts.bones(a)[i - 1], tuple(j[i]), tuple(j[i + 1]), kin=kin if i < 3 else ())
    end = parts.rest(parts.TRUNK)
    sk.bone('lip', TRUNK[-1], tuple(end[-1]), tuple(2 * end[-1] - end[-2]))
    sk.__class__ = Heap
    return sk


def body():
    """The mesh build.py collapses: the one skin."""
    return flesh.shaped()


def extras(sk, p, t):
    """What is made by hand: the eyes, their bars and lids, the trunk's mouth, the same in every level of detail."""
    return pieces.pieces()


def unwrap(points, tris):
    import ghatanothoa_uv
    return ghatanothoa_uv.unwrap(points, tris)


def clay():
    """A capsule about what each bone holds: the heap's fitted to its skin, a limb's of its girth there."""
    sk = skeleton()
    lids = tuple(k + s for s in EYES for k in ('eye', 'bar', 'lid', 'low'))
    c = tripo.clay(sk, SHAPED, skip=tuple(LIMB_BONES + TRUNK + ['root', 'lip']) + lids)
    for a in (*parts.NAMES, parts.TRUNK):
        j, n = parts.rest(a), len(parts.bones(a))
        for i, b in enumerate(parts.bones(a)):
            c.cone(b, j[i], j[i + 1], float(parts.girth(a, i / n)), float(parts.girth(a, (i + 1) / n)))
    for s in EYES:
        c.cone('eye' + s, source.eye(s), source.eye(s) + 0.01 * source.looks(s), source.BALL[s], source.BALL[s])
    return c


def _spare(p):
    """More of the triangles kept about the eyes and the brow over them, fewer on the back."""
    near = np.min([np.linalg.norm(p - source.eye(s), axis=1) - r for s, r in source.BALL.items()], 0)
    return 0.34 * (near < 0.75)


def few(target):
    """Its triangles, laid by its own hand (hose_mesh.py): even rings on the limbs, the heap collapsed. What lies on the ground as it is made
    is pressed flat on it (a tentacle's suckers and scales stand up to eleven centimetres out of its girth)."""
    import hose_mesh
    p, t = hose_mesh.few(flesh.limbs(), flesh.shaped(), flesh.off_body, lambda a: RINGS[a.rstrip('0123456789LR')], target, _spare,
                         hose_mesh.Cut(clear=0.55, near=0.40, off=0.20), hollow=(parts.TRUNK,))
    p[:, 1] = np.maximum(p[:, 1], -0.015)
    return p, t


# --- what the game reads ---

def _anchors():
    out = {'gaze': ('eyeM', tuple(source.eye('M') + source.BALL['M'] * source.looks('M')))}
    for s in EYES:
        out['eye' + s] = ('eye' + s, tuple(source.eye(s) + source.BALL[s] * source.looks(s)))
    end = parts.rest(parts.TRUNK)[-1]
    out['mouth'] = ('lip', tuple(end + [0.0, 0.0, 0.3]))
    out['trunk_mid'] = (TRUNK[8], tuple(parts.rest(parts.TRUNK)[8]))
    out['brow'] = ('face', (0.0, 7.6, 4.9))
    out['front'] = ('mass0', (0.0, 2.6, 5.3))  # the front of its mass, low: what the crush comes down on
    out['chin'] = ('body', (0.0, 0.4, 5.5))
    out['crown'] = ('crown', (0.0, 10.9, 0.0))
    for a in parts.NAMES:
        j, n = parts.rest(a), parts.BONES
        out[a + '_mid'] = (f'{a}_{n // 2}', tuple(np.round(j[n // 2], 5)))
        out[a + '_far'] = (f'{a}_{n - 2}', tuple(np.round(j[n - 2], 5)))
        out[a + '_tip'] = (f'{a}_{n - 1}', tuple(np.round(0.2 * j[n - 1] + 0.8 * j[n], 5)))
    return {k: (b, tuple(float(v) for v in at)) for k, (b, at) in out.items()}


ANCHORS = _anchors()  # a named point on a bone, in the rest pose
STRIKES = {  # what each blow strikes with, inside the game's hit sphere on every frame it is open (check.py)
    'ghatan_tentacles': tuple(f'{a}_{p}' for a in parts.NAMES for p in ('mid', 'far', 'tip')),
    'ghatan_crush': ('front', 'chin', 'brow'),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
PARTS = {
    'body': ['root', 'body'],
    'mass': ['mass0', 'mass1', 'mass2', 'crown'] + LOBES,
    'face': ['face'] + [k + s for s in EYES for k in ('lid', 'low')],
    **{'eye' + s: ['eye' + s, 'bar' + s] for s in EYES},
    'trunk': TRUNK + ['lip'],
    **{a: parts.bones(a) for a in parts.NAMES},
}
SOFT_PARTS = tuple(parts.NAMES) + ('trunk', 'mass', 'body', 'face')
SCALES = MASSES + LOBES + ['bar' + s for s in EYES] + ['lip']
SEVER = {}  # (his death is his own, data/bossDeathsDeep.ts: he goes down into the fortress whole; no blade parts him)
CHAINS = []


STAGES = {'phase': (0, 1), 'ghatan_rise': (1, 1), 'ghatan_roar': (1, 1), 'ghatan_vents': (1, 1), 'death': (1, 1)}  # played only from half its life on, or across it (src/data/modelStages.ts)


def base(sk=None, stage=0):
    return pose.base(stage)


solve = pose.solve


def clips(sk):
    import ghatanothoa_clips
    return ghatanothoa_clips.clips()
