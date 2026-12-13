"""
The Dunwich Horror's soft body (morphs.py): offsets of the egg's skin from its rest, weighted by the clips. The legs and the trunks are
not moved by any of them (their bones move them). "nothin' solid abaout it - all like jelly, an' made o' sep'rit wrigglin' ropes pushed
clost together": two patterns of writhing along its ropes (`quiver`, `quiver2`), weighted a quarter turn apart so the squirm travels
(the first also run on by the shader's own quiver, SOFT_QUIVER); the jelly slumping forward over its front (`slump`, the stoop); drawn in
and up (`gather`) and spread out low (`spread`), the heave of its whole bulk; its round mouth under the half face opened (`gape`); and
its death, the ropes parting from each other and sinking as it is "split up into what it was originally made of" (`split`).
"""

from __future__ import annotations

import numpy as np

from dunwich_horror_body import CORE, FACE_BONES

EGG = set(CORE) | set(FACE_BONES) | {'root'}
MOUTH = np.array([0.0, 7.4, 1.92])  # the round mouth under the half face, on the egg's surface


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


def quiver(p, n, bones, w):
    return n * (QUIVER * _ropes(p, 7.0, 2.3, 1.1) * _egg(bones, w))[:, None]


def quiver2(p, n, bones, w):
    return n * (QUIVER * _ropes(p, 7.0, 2.3, 1.1, np.pi / 2) * _egg(bones, w))[:, None]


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
    """The round mouth under the half face opened wide: its rim drawn out from its middle, its depth pushed in."""
    d = p - MOUTH
    r = np.linalg.norm(d[:, :2], axis=1)
    near = np.clip(1.0 - r / 0.75, 0.0, 1.0) * (p[:, 2] > 1.0)
    out = np.zeros_like(p)
    out[:, 0] = d[:, 0] / np.maximum(r, 1e-6) * 0.28 * near * (1.0 - near)
    out[:, 1] = d[:, 1] / np.maximum(r, 1e-6) * 0.28 * near * (1.0 - near)
    out[:, 2] = -0.35 * near * near
    return out * _egg(bones, w)[:, None]


def split(p, n, bones, w):
    """Its death: the ropes part, each band of them pushed out along its own way and sinking toward the ground, the egg come apart into
    what it was made of (the whole of it, the legs and trunks with it, is laid down by its bones)."""
    band = _ropes(p, 7.0, 2.3, 1.1)
    out = n * np.array([1.0, 0.2, 1.0]) * (0.55 + 0.45 * band)[:, None] * 0.9  # (out, not down through the ground under it)
    out[:, 1] -= 1.6 * np.clip((p[:, 1] - 2.0) / 7.0, 0.0, 1.0) * (0.7 + 0.3 * band)
    return out * _egg(bones, w)[:, None]


MORPHS = {'quiver': quiver, 'quiver2': quiver2, 'slump': slump, 'gather': gather, 'spread': spread, 'gape': gape, 'split': split}
