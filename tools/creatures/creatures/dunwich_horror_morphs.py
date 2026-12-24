"""
The Dunwich Horror's soft body (morphs.py): offsets of the egg's skin from its rest, weighted by the clips. The legs and the trunks are
not moved by any of them (their bones move them). "nothin' solid abaout it - all like jelly, an' made o' sep'rit wrigglin' ropes pushed
clost together": two patterns of writhing along its ropes (`quiver`, `quiver2`), weighted a quarter turn apart so the squirm travels
(the first also run on by the shader's own quiver, SOFT_QUIVER); the jelly slumping forward over its front (`slump`, the stoop); drawn in
and up (`gather`) and spread out low (`spread`), the heave of its whole bulk; the half face's mouth opened (`gape`); and
its death, the ropes parting from each other and sinking as it is "split up into what it was originally made of" (`split`).
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

from dunwich_horror_rig import CORE_AT, EGG_AT, EGG_TALL, FACE_AT, MOUTH, egg_r

EGG = set(CORE_AT) | set(FACE_AT) | {'root'}


def _egg(bones, w):
    """How much of each point is the egg's (not a leg's or a trunk's)."""
    on = np.isin(bones, list(EGG))
    return (w * on).sum(1)


def _ropes(p, a, b, c, turn=0.0):
    """A pattern of ropes winding round the egg: bands that twist about its axis as they climb, broken by a slower cross-wave; `turn`
    shifts both a share of a wave (a quarter: the same ropes, the squirm moved along them)."""
    ang = np.arctan2(p[:, 0], p[:, 2])
    return np.sin(a * ang + b * p[:, 1] + turn) * (0.65 + 0.35 * np.sin(c * p[:, 1] - 2.0 * ang + turn))


QUIVER = 0.075  # metres the ropes writhe out and in
FACE = 0.22  # what of it the half face takes: it is flesh, and must stay a face


def _squirm(p, n, bones, w, turn):
    face = (w * np.isin(bones, list(FACE_AT))).sum(1)
    return n * (QUIVER * _ropes(p, 7.0, 2.3, 1.1, turn) * (_egg(bones, w) - (1.0 - FACE) * face))[:, None]


def quiver(p, n, bones, w):
    return _squirm(p, n, bones, w, 0.0)


def quiver2(p, n, bones, w):
    return _squirm(p, n, bones, w, np.pi / 2)


def slump(p, n, bones, w):
    """The upper egg sagging forward and down over its front, as jelly does (the stoop: the half face brought low)."""
    t = np.clip((p[:, 1] - 3.6) / 5.4, 0.0, 1.0)
    out = np.zeros_like(p)
    out[:, 2] = 0.9 * t * t
    out[:, 1] = -1.1 * t ** 1.5
    out[:, 0] = -0.12 * p[:, 0] * t  # (its sides drawn in a little as it folds forward)
    return out * _egg(bones, w)[:, None]


def gather(p, n, bones, w):
    """Drawn in and up: narrower and taller (the heave before it throws its weight)."""
    t = np.clip((p[:, 1] - 2.35) / 6.65, 0.0, 1.0)
    out = np.zeros_like(p)
    out[:, 0], out[:, 2] = -0.12 * p[:, 0], -0.12 * p[:, 2]
    out[:, 1] = 0.45 * t * t
    return out * _egg(bones, w)[:, None]


def spread(p, n, bones, w):
    """Spread out low: wider at its middle and sunk (the heave let go)."""
    t = np.clip((p[:, 1] - 2.35) / 6.65, 0.0, 1.0)
    bulge = np.sin(np.pi * np.clip(t * 1.3, 0.0, 1.0))
    out = np.zeros_like(p)
    out[:, 0], out[:, 2] = 0.14 * p[:, 0] * bulge, 0.14 * p[:, 2] * bulge
    out[:, 1] = -0.5 * t * t
    return out * _egg(bones, w)[:, None]


def gape(p, n, bones, w):
    """The half face's mouth opened wide: its lips drawn apart from its middle, its corners in a little."""
    d = p - np.asarray(MOUTH)
    near = np.clip(1.0 - np.hypot(d[:, 0] / 0.75, d[:, 1] / 0.55), 0.0, 1.0) * (d[:, 2] > -0.9) * (w * np.isin(bones, list(FACE_AT))).sum(1)
    out = np.zeros_like(p)
    out[:, 1] = np.sign(d[:, 1]) * 0.16 * near * np.where(d[:, 1] > 0.0, 0.4, 1.0) * np.clip(np.abs(d[:, 1]) / 0.05, 0.0, 1.0)
    out[:, 0] = -0.12 * d[:, 0] * near
    return out


def split(p, n, bones, w):
    """Its death: the ropes part, each band of them pushed out along its own way and sinking toward the ground, the egg come apart into
    what it was made of (the whole of it, the legs and trunks with it, is laid down by its bones)."""
    band = _ropes(p, 7.0, 2.3, 1.1)
    out = n * np.array([1.0, 0.2, 1.0]) * (0.55 + 0.45 * band)[:, None] * 0.9  # (out, not down through the ground under it)
    out[:, 1] -= 1.6 * np.clip((p[:, 1] - 2.0) / 7.0, 0.0, 1.0) * (0.7 + 0.3 * band)
    return out * _egg(bones, w)[:, None]


BULK = {'slump': slump, 'gather': gather, 'spread': spread, 'split': split}


def bulk(ch):
    """How much of each morph of its whole bulk the pose `ch` has."""
    return tuple(float(np.ravel(ch.get(f'morph_{name}', 0.0))[0]) for name in BULK)


def seated(at, out, much):
    """How far the egg's skin is moved at the places `at` (N, 3; their ways out of the egg `out`) by the morphs of its bulk, `much` of each: a trunk or a
    rope that comes out of it there goes with it, or it would hang in the air where the egg was."""
    p, n = np.atleast_2d(np.asarray(at, float)), np.atleast_2d(np.asarray(out, float))
    bones, w = np.full((len(p), 1), 'chest'), np.ones((len(p), 1))
    moved = np.zeros_like(p)
    for of, share in zip(BULK.values(), much):
        if share:
            moved += of(p, n, bones, w) * share
    return moved


@lru_cache(maxsize=4096)
def outline(much):
    """The egg's radius by its height with its bulk moved so (heights, radii): what the trunks and the ropes are kept off."""
    y = np.linspace(EGG_AT, EGG_AT + EGG_TALL, 90)
    p = np.stack([egg_r(y), y, np.zeros(len(y))], 1)
    p = p + seated(p, np.tile([1.0, 0.0, 0.0], (len(p), 1)), much)
    p = p[np.argsort(p[:, 1])]
    r = p[:, 0]
    return p[:, 1], (np.concatenate([r[:1], r[:-1]]) + r + np.concatenate([r[1:], r[-1:]])) / 3.0


MORPHS = {'quiver': quiver, 'quiver2': quiver2, 'slump': slump, 'gather': gather, 'spread': spread, 'gape': gape, 'split': split}
