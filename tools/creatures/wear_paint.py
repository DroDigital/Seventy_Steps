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
from wear_sheet import boxes, rows

EDGE = 3  # texels a patch reaches past what is on it
ASKED = ('pos', 'nrm', 'ao', 'bi', 'bw', 'part')  # what a painter is told of each corner
WHOLE = 256  # texels a side of the whole body painted beside the patches: a painter that asks what is usual on it (how light its hide is) finds that there


def covered(at, size):
    """The texels of a page of `size` (w, h) that triangles at `at` ((T, 3, 2), texels right and down) lie on."""
    im = Image.new('L', tuple(size), 0)
    draw = ImageDraw.Draw(im)
    for t in at:
        draw.polygon([tuple(p) for p in t], fill=255, outline=255)
    return np.asarray(im) > 0


def corners_of(worn, lod, some, asks=()):
    """What a painter is told of the corners of the triangles `some` of a worn level (wear_fit.py): each of its own place, for many are pieces cut from a
    larger triangle of the shipped one. `asks`: what else of a point the creature's painter wants."""
    share, of = worn.share[some], lod['tris'][worn.tri[some]]
    nearest = np.take_along_axis(of, share.argmax(2), 1)  # (a corner between others takes the bones of the one it is nearest)
    told = {'pos': worn.pos[some], 'nrm': worn.nrm[some], 'ao': np.einsum('tcv,tv->tc', share, lod['ao'][of]), 'was': worn.old[some],
            'last': worn.tri[some] - len(lod['tris'])}
    return {**told, **{k: lod[k][nearest] for k in ('bi', 'bw', 'part', *asks) if k not in told}}


def painted(mod, sk, lod, corners, at, size, skins):
    """Triangles painted where they lie on a page of `size`: `corners` (T, 3) into `lod`, or a dict of their own arrays by corner; `at` (T, 3, 2) texels right
    and down; `lod` is the whole body they are of. `corners` may name the `last` of each triangle: how far from the end of its shipped level the one it was cut
    from comes (paint_surface.py); and its `level`: all levels of a part have one place on the page, and it is painted as the finest of them has it, not as the
    few flat triangles are that stand for it far off. Returns the patches ([(x, y, w, h)], and for each its colours in every skin) and which of them each triangle is on."""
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
    asked = {k: corners[k] if isinstance(corners, dict) else its[k][corners] for k in (*ASKED, 'was', *getattr(mod, 'ASKS', ()))}
    flat = {k: np.concatenate([v, its[k][body]]).reshape((-1,) + its[k].shape[1:]) for k, v in asked.items()}
    n = len(there)
    canvas = {**flat, 'uv': np.stack([there[..., 0] / side, 1.0 - there[..., 1] / side], -1).reshape(-1, 2), 'tris': np.arange(3 * n).reshape(n, 3)}
    level = corners.get('level') if isinstance(corners, dict) else None
    order = None if level is None else np.concatenate([np.argsort(-level, kind='stable'), np.arange(len(at), n)])  # (the finest last)
    surf = Surface(canvas, side, order)
    surf.first = len(at)  # (how fine it is, is asked of the patches, not of the body beside them)
    last = corners['last'] if isinstance(corners, dict) else np.full(len(at), -len(body))
    surf.back = np.concatenate([last, np.arange(-len(body), 0)])
    painter, kit = mod if hasattr(mod, 'paint') else importlib.import_module(f'{mod.ID}_paint'), paint.Kit(mod.ID, surf)
    inks = [{} for _ in patches]
    for skin in skins:
        rgb, glow = paint.pad_islands(*painter.paint(surf, kit, skin, mod, sk), surf.mask)
        ink = np.concatenate([np.clip(np.round(rgb * 255), 0, 255), np.clip(np.round(glow * 255), 0, 255)[..., None]], -1).astype(np.uint8)
        for k, ((sx, sy), (_, _, w, h)) in enumerate(zip(spots, patches)):
            inks[k][skin] = ink[sy + 1:sy + 1 + h, sx + 1:sx + 1 + w]
    return patches, inks, on


def glow_of(meta, blob, skin):
    """How far each texel of the shipped page of `skin` is lit of itself (bytes); None if it has no such page."""
    page = next((p for p in meta['pages'] if p['name'] == skin), None)
    if page is None:
        return None
    b, size = bytes(blob), page['size']
    alpha = np.frombuffer(b, np.uint8, page['colours'] * 4, page['palette']).reshape(-1, 4)[:, 3]
    return alpha[np.frombuffer(b, np.uint8, size * size, page['texels']).reshape(size, size)]


def glow_anew(mod, sk, lod, skin, size):
    """The same as its painter has it now, on a page of `size`: for a model whose eyes have been set right since its page was made (wear.py, `moved`)."""
    surf = Surface(lod, size)
    painter = mod if hasattr(mod, 'paint') else importlib.import_module(f'{mod.ID}_paint')
    return np.clip(np.round(painter.paint(surf, paint.Kit(mod.ID, surf), skin, mod, sk)[1] * 255), 0, 255).astype(np.uint8)


def lit(glow, lod):
    """The shipped triangles with anything lit of itself on a page's `glow`, and those about them."""
    out = np.zeros(len(lod['tris']), bool)
    if glow is None or not glow.any():
        return out
    on = Surface(lod, len(glow)).tri[glow > 5]
    out[on[on >= 0]] = True
    of = welded(lod['pos'])[1][lod['tris']]
    touched = np.zeros(int(of.max()) + 1, bool)
    touched[of[out]] = True
    return touched[of].any(1)
