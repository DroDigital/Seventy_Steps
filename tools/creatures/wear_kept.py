"""
A creature whose own painter cannot be run, for something it was painted from is not kept with the repository (Cthulhu's wings are read off a picture): what
its code made keeps the page it was shipped with. That page stands here for the painter (wear_paint.painted): each texel is asked for where it was.
A creature says so in its `<id>_wear.py`: KEPT = True.
"""

from __future__ import annotations

import numpy as np


def pages(meta, blob):
    """A shipped model's pages at full size: name -> RGBA, 0 to 1."""
    b, out = bytes(blob), {}
    for p in meta['pages']:
        palette = np.frombuffer(b, np.uint8, p['colours'] * 4, p['palette']).reshape(-1, 4)
        out[p['name']] = palette[np.frombuffer(b, np.uint8, p['size'] ** 2, p['texels']).reshape(p['size'], p['size'])] / 255.0
    return out


def read(page, uv):
    """A page's colours at places on it (u right, v up), between its texels' own; what is lit there as the nearest texel has it."""
    n = len(page)
    at = np.stack([uv[:, 0], 1.0 - uv[:, 1]], 1) * n
    low = np.floor(at - 0.5).astype(int)
    k = at - 0.5 - low
    got = lambda dx, dy: page[np.clip(low[:, 1] + dy, 0, n - 1), np.clip(low[:, 0] + dx, 0, n - 1), :3]  # noqa: E731
    x, y = k[:, :1], k[:, 1:]
    rgb = (got(0, 0) * (1 - x) + got(1, 0) * x) * (1 - y) + (got(0, 1) * (1 - x) + got(1, 1) * x) * y
    near = np.clip(at.astype(int), 0, n - 1)
    return rgb, page[near[:, 1], near[:, 0], 3]


class Kept:
    """What wear.py asks of a creature's module, of its shipped model."""

    def __init__(self, name, meta, blob):
        self.ID, self.HEIGHT = name, meta['height']
        self.pages = pages(meta, blob)
        self.SKINS = [p['name'] for p in meta['pages'] if p['name'] in meta['skins']]

    def paint(self, surf, kit, skin, mod, sk):
        """The page of `skin` where each texel of `surf` was on it (its body's `was`)."""
        on = surf.tri >= 0
        t = surf.lod['tris'][surf.tri[on]]
        p, was = surf.lod['pos'][t], surf.lod['was'][t]
        e, f, d = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0], surf.pos[on] - p[:, 0]
        dot = lambda a, b: np.einsum('nk,nk->n', a, b)  # noqa: E731
        ee, ef, ff, de, df = dot(e, e), dot(e, f), dot(f, f), dot(d, e), dot(d, f)
        whole = np.maximum(ee * ff - ef * ef, 1e-18)
        v, w = np.clip((ff * de - ef * df) / whole, 0.0, 1.0)[:, None], np.clip((ee * df - ef * de) / whole, 0.0, 1.0)[:, None]
        rgb, glow = np.zeros(surf.pos.shape), np.zeros(surf.mask.shape)
        rgb[on], glow[on] = read(self.pages[skin], was[:, 0] + v * (was[:, 1] - was[:, 0]) + w * (was[:, 2] - was[:, 0]))
        return rgb, glow
