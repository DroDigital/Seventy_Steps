"""
The Whisperer in Akeley's Chair, its second body (the eldritch variant's own asset, `whisperer_eldritch`: decided 6; the sheet:
docs/creature_models/whisperer.md): the thing a failing mind sees under the gown, in the Mi-Go's tale-words, the face and hands clamped
on. Its body is whisperer_eldritch_body.py (the thing Tripo AI made, the first body's chair, gown, face, hands and feet grafted on). Its
skeleton is the first body's (whisperer.py) and two wings: every bone, part and anchor it shares with the first held where the first
holds them, so it plays the same clips to the same markers; the trunk's bones, which held the gown's breast and the hood, hold the
thing's bulk here (a part of its own, `thing`), its wings folded close up its back (`wingL`, `wingR`). At its fall the thing unclamps
from the face and hands, spreads its wings and rises out of the chair, fading (the game's rise: data/bossDeathsWaking.ts); the chair,
the gown, the face, the hands, the bandages and the table stay (`model.keeps`, decided 8). Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from rig import Skeleton
from sdf import Clay

import whisperer as first
import whisperer_eldritch_body as made_by
import whisperer_table as table

ID = 'whisperer_eldritch'
PLAN, KIND = first.PLAN, first.KIND
HEIGHT, RADIUS = first.HEIGHT, first.RADIUS
TRIS, EXTRA_TRIS, PAGE, SKINS, VIEW = first.TRIS, first.EXTRA_TRIS, first.PAGE, first.SKINS, first.VIEW
DENSITY = {'face': 1.4, **{f'{b}{s}': 1.3 for b in ('hand', 'index', 'fingers', 'thumb') for s in 'LR'}}  # (the head here is the thing's
# top, no more looked at than its body; the face eased so no triangle is past double the median)
ACROSS_SEAMS = CLOSED = (2,)  # the far level collapsed as a bare mesh, the thing's knotted rings' loops closed first (mesh_close.py): they
# leave Blender's collapse nothing to give at 3,000 triangles
ARC, TRACK = first.ARC, first.TRACK
WING = {'L': ((0.17, 1.03, -0.12), (0.2, 0.75, -0.12)), 'R': ((-0.17, 1.03, -0.12), (-0.2, 0.75, -0.12))}  # each folded wing's root and its fold's foot


class Eldritch(tripo.Fitted):
    """The first body's skeleton and two wings, its skin the grafted body's as weighted there."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, self)
            self._near = cKDTree(made_by.made(self).P)
        return self._w

    @property
    def body(self):
        return made_by.made(self)


def skeleton() -> Skeleton:
    sk = first.skeleton()
    for s in 'LR':
        sk.bone(f'wing{s}', 'chest', *WING[s])
    sk.__class__ = Eldritch
    return sk


def body():
    return made_by.made(skeleton()).welded()


THING = ['belly', 'chest', 'neck', 'head']  # (the bones that held the gown's breast and the hood hold the thing's bulk)
CAPS = {k: v for k, v in first.CAPS.items() if k not in THING + ['upperArmL', 'upperArmR', *first.SCARF]}
CAPS.update({
    'belly': ((0.0, 0.58, -0.06), (0.0, 0.8, -0.06), 0.16), 'chest': ((0.0, 0.8, -0.06), (0.0, 0.98, -0.06), 0.16),
    'neck': ((0.0, 0.99, -0.06), (0.0, 1.07, -0.06), 0.14), 'head': ((0.0, 1.1, -0.05), (0.0, 1.24, -0.05), 0.12),
    'wingL': (WING['L'][0], WING['L'][1], 0.04), 'wingR': (WING['R'][0], WING['R'][1], 0.04),
})


def clay():
    """No clay to grow: each bone's capsule laid by hand (CAPS), the thing's bulk where the man's trunk and head were."""
    c = Clay()
    for bone, (a, b, r) in CAPS.items():
        c.cone(bone, np.asarray(a, float), np.asarray(b, float), r, r)
    return c


def extras(sk, body_p, body_t):
    return table.pieces()


def spare(sk, points, owner):
    """More of the budget on the face, the hands and the thing's knotted head; less on the chair's back."""
    names = np.array(sk.names)[owner]
    return (0.25 * np.isin(names, ['face']) + 0.12 * np.isin(names, ['head'] + [f'{b}{s}' for b in first.HAND for s in first.SIDES])
            - 0.08 * np.isin(names, ['chairBack', 'chairWingL', 'chairWingR']) - 0.05 * np.isin(names, ['root']))


ANCHORS = {**first.ANCHORS, 'mouth': ('face', (0.0, 1.135, 0.11)), 'crownTop': ('head', (0.0, 1.34, -0.08))}  # (the still lips on the clamped face)
STRIKES, LOOSES, BORROWS = first.STRIKES, first.LOOSES, first.BORROWS

PARTS = {
    'chair': first.CHAIR,
    'body': ['hips', 'upperArmL', 'foreArmL', 'upperArmR', 'foreArmR', 'thighL', 'shinL', 'thighR', 'shinR', *first.GOWN, *first.SCARF],
    'thing': THING, 'wingL': ['wingL'], 'wingR': ['wingR'],
    'face': ['face'], 'handL': first.PARTS['handL'], 'handR': first.PARTS['handR'], 'feet': ['footL', 'footR'],
    'table': ['table', 'lens', 'discTop'],
}
SEVER = {}
KEEPS = [p for p in PARTS if p not in ('thing', 'wingL', 'wingR')]  # (data/entities/named.ts: the eldritch variant's `model.keeps`)
CLOTH = ('body',)
CHAINS = [c for c in first.CHAINS if c['bones'][0].startswith('gown')]  # (no scarf here: the hood and scarf are what fell away)


def _quiver(p, n, bones, w):
    """The vibration's shiver over the thing's bulk, most at its breast (as the first body's at the scarf's knot)."""
    k = first._share(bones, w, ['chest', 'neck', 'belly']) * np.clip((p[:, 1] - 0.6) / 0.25, 0.0, 1.0)
    wave = np.sin(61.0 * p[:, 1] + 23.0 * p[:, 0]) * np.sin(47.0 * p[:, 0] - 31.0 * p[:, 1] + 1.3)
    return n * (0.006 * wave * k)[:, None]


def _empty(p, n, bones, w):
    """The gown sagging as the thing leaves it (its fall): the first body's sag, on the gown alone (the thing rises)."""
    keep = 1.0 - first._share(bones, w, THING + ['wingL', 'wingR'])
    return first._empty(p, n, bones, w) * keep[:, None]


def _spread(p, n, bones, w):
    """Its wings opened again to their whole span (its fall): each wing point back where the thing was made with it."""
    side = first._share(bones, w, ['wingL']) - first._share(bones, w, ['wingR'])
    wing = np.where(np.abs(side) > 0.5, np.sign(side), 0.0)
    return made_by.unfolded(p, wing) - p


MORPHS = {'quiver': _quiver, 'empty': _empty, 'spread': _spread}
base = first.base
MOVED = first.MOVED
solve = first.solve


def own_hurt_front(sk, mod):
    """The thing sits against the chair's back: a blow from before jolts it less far back than the man's head (the chair stops it)."""
    import whisperer_clips
    return whisperer_clips.jerk('hurt_front', (-6, 0, 0), (-2, 0, 0), 0.7)(sk, mod)


def own_stagger(sk, mod):
    import whisperer_fall
    return whisperer_fall.stagger(sk, mod, give=0.5)


def own_death(sk, mod):
    import whisperer_eldritch_fall
    return whisperer_eldritch_fall.death(sk, mod)


def clips(sk):
    import sys
    import whisperer_clips
    return whisperer_clips.clips(sk, sys.modules[__name__])
