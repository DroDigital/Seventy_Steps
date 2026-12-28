"""
The draft horse's surface (docs/MOUNTS.md "The surface"): it wears the Studio's own picture as it came, on the sculpt's own unwrap, and nothing here
paints on it. What is made here is its light: the sculpt's finer muscles and the hairs in the picture pressed into the page of forms, and how glossy
each is. Its harness is painted, in the same leather and brass as the wagon's (wear.py).
"""
import numpy as np

import horse_shape as hs
import horse_tack as ht
import wear
from relief import finer, noise

EYE, HOOF = .034, .10  # metres: about an eye's middle; the height of a hoof
MATTER = {ht.LEATHER: wear.BLACK, ht.COLLAR: wear.STUFFED, ht.PAD: wear.STUFFED, ht.BRASS: wear.BRASS, ht.IRON: wear.IRON, ht.ROPE: wear.ROPE}


def coat(relief, picture, sculpt, strands, open_, eyes):
    """How each texel of the skin looks and how glossy it is, by the Studio's `picture` of it."""
    rgb, pos = picture[relief.at] / 255, relief.pos
    luma = rgb @ wear.LUMA
    hairs = np.clip(relief.grain(np.log(luma + .02)), -.6, .6)
    flax = np.maximum(hs.flaxen(rgb), hs.ramp(.5, .9, strands) * hs.ramp(.16, .3, luma))
    white = hs.ramp(.60, .74, rgb[:, 2] / np.maximum(rgb[:, 0], 1e-3)) * hs.ramp(.30, .45, luma) * (1 - hs.ramp(.5, .9, strands))
    flax = flax * (1 - white)
    gloss = .50 * (1 - flax) * (1 - white) * hs.ramp(.45, .80, pos[:, 1]) * (.75 + .5 * noise(pos, .03, 11)) + .34 * flax + .20 * white
    gloss[pos[:, 1] < HOOF] = .30
    gloss = gloss * (.4 + .6 * open_)
    for e in eyes:
        gloss = np.maximum(gloss, .70 * hs.ramp(EYE, EYE * .5, np.linalg.norm(pos - e, axis=1)) * hs.ramp(.16, .08, luma))
    return relief.leaned(finer(hs.stood(sculpt.P), sculpt.T, pos, relief.nrm), hairs * (1 + .8 * flax)), np.clip(gloss, 0, 1)


def harness(relief, swatches, kind, u, edge, piece, open_):
    """Every texel's colour on the harness, the way it looks and its gloss."""
    matter = np.select([kind == k for k in MATTER], list(MATTER.values()), wear.GLASS)
    rgb, gloss, height = wear.painted(swatches, matter, u, edge, piece, relief.pos, relief.nrm, open_, relief.texel)
    return rgb, relief.leaned(relief.nrm, height), gloss
