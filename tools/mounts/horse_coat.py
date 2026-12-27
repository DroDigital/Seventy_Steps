"""
The draft horse's surface (docs/MOUNTS.md "The surface"): it wears the Studio's own picture as it came, on the sculpt's own unwrap, and nothing here
paints on it. What is made here is its light: the sculpt's finer muscles and the hairs in the picture pressed into the page of forms, and how glossy
each is. Its harness is painted, in the same leather and brass as the wagon's (wear.py).
"""
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

import horse_shape as hs
import horse_tack as ht
import mesh_ops as mo
import wear
from relief import noise

EYE, HOOF = .034, .10  # metres: about an eye's middle; the height of a hoof
MATTER = {ht.LEATHER: wear.BLACK, ht.COLLAR: wear.STUFFED, ht.PAD: wear.STUFFED, ht.BRASS: wear.BRASS, ht.IRON: wear.IRON, ht.ROPE: wear.ROPE}


def finer(sculpt, points, normals):
    """The way the sculpt's own surface looks at each place, where it is the same surface: it has ten times the body's faces."""
    p = hs.stood(sculpt.P)
    whole, first, back = np.unique(np.round(p / 1e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    p, t = p[first], back.reshape(-1)[sculpt.T]
    n = mo.normals(p, t)
    far, at = cKDTree(p).query(points, k=4, workers=-1)
    w = 1 / np.maximum(far, 1e-4) ** 2 * ((n[at] * normals[:, None]).sum(2) > .3)
    out = (n[at] * w[..., None]).sum(1) + normals * 40
    return out / np.linalg.norm(out, axis=1, keepdims=True)


def grain(relief, of, light):
    """How far each of the texels `of` is lighter than what lies about it: the hairs."""
    page, much = np.zeros((relief.size, relief.size)), np.zeros((relief.size, relief.size))
    row, col = relief.at[0][of], relief.at[1][of]
    page[row, col], much[row, col] = light, 1
    about = gaussian_filter(page, 5) / np.maximum(gaussian_filter(much, 5), 1e-6)
    return light - about[row, col]


def coat(relief, picture, sculpt, strands, open_, eyes):
    """How each texel of the skin looks and how glossy it is, by the Studio's `picture` of it."""
    rgb, pos = picture[relief.at] / 255, relief.pos
    luma = rgb @ wear.LUMA
    hairs = np.clip(grain(relief, np.arange(len(pos)), np.log(luma + .02)), -.6, .6)
    flax = np.maximum(hs.flaxen(rgb), hs.ramp(.5, .9, strands) * hs.ramp(.16, .3, luma))
    white = hs.ramp(.60, .74, rgb[:, 2] / np.maximum(rgb[:, 0], 1e-3)) * hs.ramp(.30, .45, luma) * (1 - hs.ramp(.5, .9, strands))
    flax = flax * (1 - white)
    gloss = .50 * (1 - flax) * (1 - white) * hs.ramp(.45, .80, pos[:, 1]) * (.75 + .5 * noise(pos, .03, 11)) + .34 * flax + .20 * white
    gloss[pos[:, 1] < HOOF] = .30
    gloss = gloss * (.4 + .6 * open_)
    for e in eyes:
        gloss = np.maximum(gloss, .70 * hs.ramp(EYE, EYE * .5, np.linalg.norm(pos - e, axis=1)) * hs.ramp(.16, .08, luma))
    return relief.leaned(finer(sculpt, pos, relief.nrm), hairs * (1 + .8 * flax)), np.clip(gloss, 0, 1)


def harness(relief, swatches, kind, u, edge, piece, open_):
    """Every texel's colour on the harness, the way it looks and its gloss."""
    matter = np.select([kind == k for k in MATTER], list(MATTER.values()), wear.GLASS)
    rgb, gloss, height = wear.painted(swatches, matter, u, edge, piece, relief.pos, relief.nrm, open_, relief.texel)
    return rgb, relief.leaned(relief.nrm, height), gloss
