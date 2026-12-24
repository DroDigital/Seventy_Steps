"""
What Nodens and the tritons wear (Phase 21a): the textures Tripo AI painted, themselves, baked onto the page (the author's rule of 2026-12-24: the
original textures on every model, not a page painted over them). Nothing here chooses a colour:

  own      a piece's own colour at each place, read on the side of it that faces the same way (a shell's inside is not its outside)
  Even     takes out the light Tripo painted in: what one side has over the other, what a wide patch has over its kind, and a skin's wet sheen
  levels   what brings one piece to the look of the rest: a gain for each channel, the same over the whole piece
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

from tripo import _closest
from tripo_paint import luma

AWAY = 0.06  # how much farther a face counts that looks the other way


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def _found(body):
    """A body's triangles, their middles in a tree, and the way each faces: made once."""
    if not hasattr(body, 'swim_found'):
        tris = body.P[body.T]
        body.swim_found = (tris, cKDTree(tris.mean(1)), unit(np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])))
    return body.swim_found


def _at(body, p, n):
    """The texture at the place of the body nearest each point, of the faces that look its way."""
    tris, tree, faces = _found(body)
    near = tree.query(p, k=10)[1]
    best, uv = np.full(len(p), np.inf), np.zeros((len(p), 2))
    for j in range(near.shape[1]):
        t = near[:, j]
        bary = _closest(p, tris[t])
        d = np.linalg.norm(np.einsum('nk,nkd->nd', bary, tris[t]) - p, axis=1)
        d = d + AWAY * (np.einsum('ij,ij->i', faces[t], n) < 0.0)
        better = d < best
        best[better] = d[better]
        uv[better] = np.einsum('nk,nkd->nd', bary, body.UV[t])[better]
    h, w = body.tex.shape[:2]
    x = np.clip((uv[:, 0] * w).astype(int), 0, w - 1)
    y = np.clip(((1.0 - uv[:, 1]) * h).astype(int), 0, h - 1)
    return body.tex[y, x, :3].astype(float) / 255


def own(body, P, N, speck):
    """A piece's own colour at each place: the mean of nine about it, as far off as a texel of the page is wide."""
    N = unit(N)
    across = unit(np.cross(N, np.where(np.abs(N[:, 1:2]) < 0.8, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]])))
    up = np.cross(N, across)
    out = _at(body, P, N)
    for k in range(8):
        a = np.pi * k / 4
        out = out + _at(body, P + speck * (1.0 if k % 2 else 0.6) * (np.cos(a) * across + np.sin(a) * up), N)
    return out / 9.0


class Even:
    """The light painted into a body's texture, read wide: `sides` evens its two sides, `patches` a wide patch with all of its kind."""

    def __init__(self, body, shade, points=60000):
        step = max(1, len(body.P) // points)
        first = np.unique(body.T[:, 0])[::step]
        corner = np.zeros(len(body.P), int)
        corner[body.T[:, 0]] = np.arange(len(body.T))
        uv = body.UV[corner[first], 0]
        h, w = body.tex.shape[:2]
        self.at = body.P[first]
        self.rgb = body.tex[np.clip(((1.0 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
        self.lum = luma(self.rgb)
        self.tree, self.shade = cKDTree(self.at), shade

    def wide(self, p):
        d, i = self.tree.query(p, k=160)
        w = np.exp(-(d / self.shade) ** 2) + 1e-9
        return (self.lum[i] * w).sum(1) / w.sum(1)

    def sides(self, p):
        here, there = self.wide(p), self.wide(p * [-1.0, 1.0, 1.0])
        return np.clip(0.5 * (here + there) / np.maximum(here, 1e-3), 0.55, 1.8)[:, None]

    def patches(self, p, kinds, strength):
        """`kinds`: a mask for each stuff of the body, evened within itself."""
        here, out = self.wide(p), np.ones(len(p))
        for kind in kinds:
            if kind.any():
                out[kind] = np.clip(np.median(here[kind]) / np.maximum(here[kind], 1e-3), 0.5, 2.0) ** strength
        return out[:, None]


    def matt(self, p, col, dull, bright):
        """Takes a wet sheen off a coloured skin: where it is this dull and this much over the middle's light, the mean colour of the skin about it."""
        lum = luma(col)
        k = 1.0 - (col.min(1) / np.maximum(col.max(1), 1e-3))
        on = np.clip((dull[1] - k) / (dull[1] - dull[0]), 0, 1) * np.clip((lum / np.median(lum) - bright[0]) / (bright[1] - bright[0]), 0, 1)
        d, i = self.tree.query(p, k=160)
        less = np.exp(-(d / self.shade) ** 2) * (self.lum[i] < bright[0] * np.median(lum)) + 1e-9
        about = (self.rgb[i] * less[..., None]).sum(1) / less.sum(1)[:, None]
        return col + (about - col) * on[:, None]


def levels(col, light, cast=None, share=1.0):
    """The gain that brings a piece's middle to this lightness, and its cast (a hue's three channels, any lightness) this share of the way."""
    mid = np.median(col, 0)
    gain = np.ones(3)
    if cast is not None:
        want = np.asarray(cast, float) / luma(np.asarray(cast, float)[None])[0]
        have = mid / max(luma(mid[None])[0], 1e-3)
        gain = (want / np.maximum(have, 1e-3)) ** share
    return gain * light / max(luma((mid * gain)[None])[0], 1e-3)
