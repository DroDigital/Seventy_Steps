"""
The other skin of a body that has two: an eldritch form's, or the one a change of phase turns to (`SKINS`, `TURN` in its module). The generator made its
picture of one of them. The other is that same picture with what the creature's own painter changes from the one page to the other laid on it, texel by texel
at the picture's own grain: the mould that has crept over a coat, black hair gone white. Only so much of a picture as changes is kept a second time
(public/creatures/textures/<picture>_<skin>.jpg), and lies over the first where that skin is worn.

What a creature's `<id>_wear.py` may say of it: `SHOWN`, the skin the generator's picture has, if not the first (Bokrug's is the living beast, not the idol);
`REPAINTED`, the skins that are another matter altogether, whose painter draws the whole of them anew on the picture's light and dark (the idol's stone);
`WHOLLY`, for a skin, how much of each place takes the painter's colour whole, by the picture's colour there, the painter's, and which picture it is (flesh its
painter had greyed already on the first page, where the generator's is alive: a carcass's is dead all over, not only where the two pages differ);
`OVER`, for a skin, what is laid on its picture besides, at the picture's own grain: a function of the picture (h, w, 3 of 0..1), of which of its texels lie
on the body (h, w), and of where each of those lies and the way it faces (n, 3), which gives the picture back (light in the cracks that are on it).
"""

from __future__ import annotations

import os
from functools import partial

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

import wear_lit
import wear_paint
import wear_sheet

CHANGED = 0.006, 0.025  # of white to black: how far apart the painter's two colours of a place are where it begins to change, and where it has: little, for its
# first colour may be halfway to the second already where the generator's is not (flesh its painter had greyed before it had it rot)
PAD = 6  # texels of the painter's picture that what is on an island is carried past its edge, and into what is lit
LEAST = 0.002  # of what a body wears of a picture: under so much of it changed, there is nothing to keep a second time
DARK = 0.03  # added to both lights, so that what is all but black is not raised by a speck
LIGHT = 0.6, 1.9  # how many times darker or lighter than its painter's page a picture may make a place that has changed
SHADE = (0.035, 0.08), (0.6, 1.1)  # how far a place's hue and (in the logarithm) its light may go from the first colour to the second and it still be only a
# shadow or a gleam that has fallen on it, a hollow cheek or a crease: from the one to the other of each it becomes a thing of its own colour
BLOCK = 16  # texels: a picture is cut at whole blocks of a JPEG's
WITHIN = np.array([(1, 1, 1), (4, 1, 1), (1, 4, 1), (1, 1, 4), (4, 4, 1), (1, 4, 4), (4, 1, 4)], float)
WITHIN /= WITHIN.sum(1, keepdims=True)  # the places in a triangle that tell whether a nearer level wears what it lies on
STRANDS = 90, 0.015, 0.7, (0.62, 1.30)  # of what turns wholly: one part of how many of the picture's side is "about" a texel, how much light is added to both, how much of their share is kept, and between which


def _painted(mod, sk, lod, corners, at, size, skins):
    """The painter's colours of those triangles on a picture of `size` (w, h), for each skin (h, w, 4 of 0..1), and which texels it has painted."""
    patches, inks, _ = wear_paint.painted(mod, sk, lod, corners, at, size, skins)
    out, on = {s: np.zeros((size[1], size[0], 4), np.float32) for s in skins}, np.zeros((size[1], size[0]), bool)
    for (x, y, w, h), ink in zip(patches, inks):
        for s in skins:
            out[s][y:y + h, x:x + w] = ink[s] / 255.0
        on[y:y + h, x:x + w] = True
    return out, on


def _besides(at, on):
    """Which triangles at `at` ((T, 3, 2), texels right and down) lie in part where `on` (h, w) is not set."""
    x, y = np.moveaxis(np.einsum('sk,tkd->tsd', WITHIN, at), -1, 0).astype(int)
    return ~on[np.clip(y, 0, on.shape[0] - 1), np.clip(x, 0, on.shape[1] - 1)].all(1)


def _by_levels(mod, sk, lods, worn, some, at, size, skins):
    """As `_painted`, of the triangles `some[k]` of every level k, at `at[k]`: a farther level is painted only where no nearer one wears the picture, for what is laid
    anew of it (wear_anew.py), and what is cut otherwise, lies in places of its own. Returns the colours, the texels painted, those the body wears, and which triangles of each level it took."""
    asks = getattr(mod, 'ASKS', ())
    out, on, used, taken = None, None, np.zeros((size[1], size[0]), bool), []
    for w, l, mine, here in zip(worn, lods, some, at):
        few = np.flatnonzero(_besides(here, used))
        taken.append(few)
        if not len(few):
            continue
        inks, where = _painted(mod, sk, l, wear_paint.corners_of(w, l, mine[few], asks), here[few], size, skins)
        wears = wear_paint.covered(here[few], size)
        if out is None:
            out, on = inks, where
        else:
            far = distance_transform_edt(~wears)
            new = where & (far <= PAD) & (far < distance_transform_edt(~used))
            for s in skins:
                out[s][new] = inks[s][new]
            on = on | new
        used |= wears
    return out, on, used, taken


def _larger(a, size):
    """A map of numbers, or of colours, at the size of the picture it is for."""
    bands = a[..., None] if a.ndim == 2 else a
    out = np.stack([np.asarray(Image.fromarray(bands[..., i].astype(np.float32)).resize(size, Image.BILINEAR)) for i in range(bands.shape[-1])], -1)
    return out[..., 0] if a.ndim == 2 else out


def _hue(c):
    return (c + DARK) / (c + DARK).mean(-1, keepdims=True)


def _ramp(lo, hi, v):
    t = np.clip((v - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def turned(was, first, other, used, wholly=None):
    """A picture `was` (0..1) as the other skin has it: `first`, `other` the painter's colours of the two at any one size, `used` the texels the body wears. Where
    they are apart it takes the painter's colour, in the light the picture has there against the first of them: its wrinkles, its stains and its gleams stay. What
    has only grown darker or lighter does so by as much, and keeps the picture's own colour. `wholly`: see `WHOLLY`."""
    a, b = first[..., :3], other[..., :3]
    used = used & (np.maximum(first[..., 3], other[..., 3]) < 0.02)  # (what is lit of itself is laid over the picture by wear_lit.py: about it the picture is as beside it)
    whole = wholly(_larger(was, a.shape[1::-1]), b) if wholly else np.zeros(a.shape[:2], np.float32)
    share = np.maximum(_ramp(*CHANGED, np.abs(a - b).max(-1)), whole) * used
    if (share > 0.5).sum() < LEAST * used.sum():
        return None
    size, luma = was.shape[1::-1], np.array([0.299, 0.587, 0.114], np.float32)
    far, near = distance_transform_edt(~used, return_indices=True)
    share, whole, a, b = (np.where((far <= PAD)[(...,) + (None,) * (v.ndim - 2)], v[tuple(near)], v) for v in (share, whole, a, b))
    times = (b + DARK) / (a + DARK)
    shade = (1.0 - _ramp(*SHADE[0], np.abs(_hue(a) - _hue(b)).max(-1))) * (1.0 - _ramp(*SHADE[1], np.abs(np.log(times @ luma)))) * (1.0 - whole)
    share, shade, times, a, b = (_larger(v, size) for v in (share, shade, times, a, b))
    light = np.clip((was @ luma + DARK) / (a @ luma + DARK), *LIGHT)[..., None]
    if whole.any():  # (black turned white has next to no light of its own to go by: it keeps its strands, each against what is about it)
        whole, wide = _larger(whole, size)[..., None], size[0] / STRANDS[0]
        about = lambda v: gaussian_filter(v * whole, (wide, wide, 0)) / np.maximum(gaussian_filter(whole, (wide, wide, 0)), 1e-3)  # noqa: E731
        lum = was @ luma[:, None]
        b = b + (about(b) - b) * whole
        light = light + (np.clip(((lum + STRANDS[1]) / (about(lum) + STRANDS[1])) ** STRANDS[2], *STRANDS[3]) - light) * whole
    own, by = np.clip(b * light, 0.0, 0.97), np.clip(was * times, 0.0, 1.0)
    return was + (own + (by - own) * shade[..., None] - was) * share[..., None], share > 0


def _box(where):
    """The least part of a picture, in whole blocks, that holds what is set in `where`: (x, y, w, h)."""
    ys, xs = np.flatnonzero(where.any(1)), np.flatnonzero(where.any(0))
    x0, y0 = xs[0] // BLOCK * BLOCK, ys[0] // BLOCK * BLOCK
    x1, y1 = min(-(-(xs[-1] + 1) // BLOCK) * BLOCK, where.shape[1]), min(-(-(ys[-1] + 1) // BLOCK) * BLOCK, where.shape[0])
    return int(x0), int(y0), int(x1 - x0), int(y1 - y0)


def second(mod, sk, lods, worn, places, sheet, piece, skins, says):
    """Lays the other skins' pictures on `sheet`; `piece`: which of its pieces each source is; `says`: the creature's `<id>_wear.py`. Returns what was made."""
    shown, repainted, made = getattr(says, 'SHOWN', skins[0]), getattr(says, 'REPAINTED', ()), []
    whose = [np.where(w.source < 0, -1, np.where(w.apart, len(sheet.pieces) - 1, piece[np.maximum(w.source, 0)])) for w in worn]
    for k, p in enumerate(list(sheet.pieces)):
        some = [np.flatnonzero(of == k) for of in whose]
        if not sum(len(mine) for mine in some):
            continue
        for skin in [s for s in skins if s != shown]:
            whole = skin in repainted
            size = tuple(p['size']) if whole else tuple(int(v) // 2 for v in p['size'])
            at = [(here[mine] - p['at']) * (size[0] / p['size'][0]) for here, mine in zip(places, some)]
            inks, on, used, taken = _by_levels(mod, sk, lods, worn, some, at, size, [skin] if whole else [shown, skin])
            if whole:
                out, where = inks[skin][..., :3], on
            else:
                was = np.asarray(wear_sheet.picture(p['texture']), np.float32) / 255
                wholly = getattr(says, 'WHOLLY', {}).get(skin)
                got = turned(was, inks[shown], inks[skin], on & used, wholly and partial(wholly, of=p['texture']))
                over = getattr(says, 'OVER', {}).get(skin)
                if got is None and over is None:
                    continue
                out, where = got or (was, np.zeros(was.shape[:2], bool))
                if over:
                    had, few = out, [mine[those] for mine, those in zip(some, taken)]
                    pos, nrm, lies = (np.concatenate([v[those] for v, those in zip(all_of, few)]) for all_of in ([w.pos for w in worn], [w.nrm for w in worn], places))
                    out = over(out, *wear_lit._lying(pos, nrm, lies - p['at'], tuple(p['size'])))
                    where = where | (np.abs(out - had).max(-1) > 1 / 255)
            x, y, bw, bh = _box(where)
            name = f'{p["texture"]}_{skin}'
            ink = Image.fromarray(np.round(np.clip(out[y:y + bh, x:x + bw], 0, 1) * 255).astype(np.uint8))
            ink.save(os.path.join(wear_sheet.TEXTURES, f'{name}.jpg'), quality=95, subsampling=0, optimize=True)
            wear_sheet._pictures.pop(name, None)
            sheet.pieces.append({'texture': name, 'at': [p['at'][0] + x, p['at'][1] + y], 'size': [bw, bh], 'skins': [skin]})
            made.append(name)
    return made
