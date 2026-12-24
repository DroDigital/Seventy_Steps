"""
What Nodens and the tritons wear (Phase 21a): the textures Tripo AI painted, themselves, baked onto the page (the author's rule of 2026-12-24: the
original textures on every model, not a page painted over them). Nothing here chooses a colour:

  own      a piece's own colour at each place, read on the side of it that faces the same way (a shell's inside is not its outside)
  cast     what brings one piece's hue to that of the rest, and takes no light from it
  raised   what keeps a piece's darks off the black of a night, its lights as they are
  Wide     the light Tripo painted in, read wide. It stays (the author, 2026-12-24: "I actually liked all the highlights"): only a wide patch so light
           that the moon would burn it white is brought down, all of it together (`burnt`)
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


class Wide:
    """The light painted into a body's texture, read wide (`shade` metres)."""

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

    def burnt(self, p, most):
        """The gain that lets a wide patch lighter than `most` down to it; what is light and dark within the patch keeps its share."""
        return np.minimum(1.0, most / np.maximum(self.wide(p), 1e-3))[:, None]


def raised(col, foot, hue):
    """What is dark in a piece raised toward `foot`, by a light of this hue; its lights as they were."""
    lum = np.maximum(luma(col), 1e-3)
    more = np.hypot(lum, foot * np.exp(-lum / foot)) - lum
    return col + more[:, None] * np.asarray(hue, float) / luma(np.asarray(hue, float)[None])[0]


def cast(col, want, share):
    """The gain that swings a piece's middle this share of the way to a hue (three channels, any lightness), as light as it was."""
    mid = np.maximum(np.median(col, 0), 1e-3)
    want = np.asarray(want, float) / luma(np.asarray(want, float)[None])[0]
    gain = (want * luma(mid[None])[0] / mid) ** share
    return gain * luma(mid[None])[0] / luma((mid * gain)[None])[0]
