"""
What a creature's own painter (creatures/<id>_paint.py) has to say of a worn model (tools/creatures/wear.py): the generator's texture is worn as it was
made, and all that is still painted is what is none of the generator's, and what is lit of itself. Only those triangles are painted, each patch of them at
the grain it is to have, on a canvas no larger than they need.
"""

from __future__ import annotations

import importlib

import numpy as np
from PIL import Image, ImageDraw

import paint
from paint_surface import Surface
from wear_cut import welded
from wear_kept import Kept
from wear_sheet import boxes, rows

EDGE = 3  # texels a patch reaches past what is on it
WHOLE = 256  # texels a side of the whole body painted beside the patches: a painter that asks what is usual on it (how light its hide is) finds that there


def covered(at, size):
    """The texels of a page of `size` (w, h) that triangles at `at` ((T, 3, 2), texels right and down) lie on."""
    im = Image.new('L', tuple(size), 0)
    draw = ImageDraw.Draw(im)
    for t in at:
        draw.polygon([tuple(p) for p in t], fill=255, outline=255)
    return np.asarray(im) > 0


def painted(mod, sk, lod, corners, at, size, skins):
    """Triangles painted where they lie on a page of `size`: `corners` (T, 3) into `lod`, or a dict of their own arrays by corner; `at` (T, 3, 2) texels right
    and down; `lod` is the whole body they are of. Returns the patches ([(x, y, w, h)], and for each its colours in every skin) and which of them each
    triangle is on."""
    patches = boxes(covered(at, size), EDGE)
    mid, near = at.mean(1), np.full(len(at), np.inf)
    on = np.zeros(len(at), int)
    for k, (x, y, w, h) in enumerate(patches):  # (the one it lies on, or, for one that runs past the page's edge, the nearest)
        off = np.maximum(np.maximum(x - mid[:, 0], mid[:, 0] - x - w), np.maximum(y - mid[:, 1], mid[:, 1] - y - h))
        nearer = off < near
        near[nearer], on[nearer] = off[nearer], k
    side = int(np.ceil(np.sqrt(sum((w + 2) * (h + 2) for _, _, w, h in patches) + WHOLE * WHOLE) * 1.2))
    side = max(side, max(w + 2 for _, _, w, _ in patches))
    spots, tall = rows([(w + 2, h + 2) for _, _, w, h in patches] + [(WHOLE, WHOLE)], side)
    side = max(side, tall)
    by = np.array([(sx + 1 - x, sy + 1 - y) for (sx, sy), (x, y, _, _) in zip(spots, patches)], float)[on]
    body = lod['tris']
    there = np.concatenate([at + by[:, None], np.stack([lod['uv'][body][..., 0], 1.0 - lod['uv'][body][..., 1]], -1) * WHOLE + spots[-1]])
    its = {**lod, 'was': lod['uv']}  # (`was`: where a corner was on the shipped page)
    asked = {k: corners[k] if isinstance(corners, dict) else its[k][corners] for k in ('pos', 'nrm', 'ao', 'bi', 'bw', 'part', 'was')}
    flat = {k: np.concatenate([v, its[k][body]]).reshape((-1,) + its[k].shape[1:]) for k, v in asked.items()}
    n = len(there)
    canvas = {**flat, 'uv': np.stack([there[..., 0] / side, 1.0 - there[..., 1] / side], -1).reshape(-1, 2), 'tris': np.arange(3 * n).reshape(n, 3)}
    surf = Surface(canvas, side)
    painter, kit = mod if isinstance(mod, Kept) else importlib.import_module(f'{mod.ID}_paint'), paint.Kit(mod.ID, surf)
    inks = [{} for _ in patches]
    for skin in skins:
        rgb, glow = paint.pad_islands(*painter.paint(surf, kit, skin, mod, sk), surf.mask)
        ink = np.concatenate([np.clip(np.round(rgb * 255), 0, 255), np.clip(np.round(glow * 255), 0, 255)[..., None]], -1).astype(np.uint8)
        for k, ((sx, sy), (_, _, w, h)) in enumerate(zip(spots, patches)):
            inks[k][skin] = ink[sy + 1:sy + 1 + h, sx + 1:sx + 1 + w]
    return patches, inks, on


def lit(meta, blob, lod, skin):
    """The shipped triangles with anything lit of itself on the page of `skin`, and those about them."""
    b = bytes(blob)
    page = next((p for p in meta['pages'] if p['name'] == skin), None)
    if page is None:
        return np.zeros(len(lod['tris']), bool)
    alpha = np.frombuffer(b, np.uint8, page['colours'] * 4, page['palette']).reshape(-1, 4)[:, 3]
    out = np.zeros(len(lod['tris']), bool)
    if not alpha.any():
        return out
    size = page['size']
    glow = alpha[np.frombuffer(b, np.uint8, size * size, page['texels']).reshape(size, size)] > 5
    on = Surface(lod, size).tri[glow]
    out[on[on >= 0]] = True
    of = welded(lod['pos'])[1][lod['tris']]
    touched = np.zeros(int(of.max()) + 1, bool)
    touched[of[out]] = True
    return touched[of].any(1)
