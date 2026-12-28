"""
The page of a body whose texture Tripo AI made, worn as it was made (the author, 2026-12-24: "Please apply the original textures to all existing 3D
models ... Ensure color consistency across components ... that light interactions are accurate"): `worn` finds the generated colour of every texel again
(tripo.Body.colour, or whatever a creature's module finds it with), and puts right in it only what is not the creature's: the light the generator painted
in is evened, its highlights are held under what a lantern would burn white, and its middle brightness is set. No hue of it is changed.
For a new page leave the highlights alone (`knee` and `top` above the brightest texel, little `share`): the author wants them, and holding them down lost
the form of fifty-seven models that had to be put back (docs/DECISIONS.md, 2026-12-24, "The highlights stay"). The defaults are those of the pages kept.

A creature's `<id>_paint.py` calls it for its base, and lays over that only what its tale asks and the texture has not (a glow, an eye the generator left
blind, tar on a sole), saying which words ask it. `shade` lays the creases' shade on; `toward` puts a hue the tale contradicts right, by the share named; `calm`
lets down the pinks the night's grade would take for an unearthly light.
"""

from __future__ import annotations

import numpy as np

from tripo_colours import evened, held, luma
from tripo_paint import ramp

SHADE = 0.66  # what the deepest crease keeps of its light (the baked occlusion does the rest in the game)


def worn(surf, find, middle, reach=0.30, share=0.7, knee=1.45, top=2.1, rich=1.0, where=None):
    """(the generated colours of the page's texels, evened, held and brought to `middle` (S, S, 3); the same as they were generated). `find(points,
    normals)` gives the colours at places on the body (N, 3); `where` (S, S): only there. `reach` metres: how broad the painted-in light is."""
    m = surf.mask if where is None else surf.mask & where
    p, n = surf.pos[m], surf.nrm[m]
    if not len(p):  # (a patch of a page with nothing of this on it: wear_paint.py)
        return np.zeros(surf.pos.shape), np.zeros(surf.pos.shape)
    raw = np.asarray(find(p, n), float)
    even = evened((p, n, raw), reach, share)
    c = even * (middle / max(float(np.median(luma(even))), 1e-3))
    if rich != 1.0:
        grey = luma(c)[:, None]
        c = np.clip(grey + (c - grey) * rich, 0.0, None)
    c = held(c, knee * middle, top * middle)
    out, was = np.zeros(surf.pos.shape), np.zeros(surf.pos.shape)
    out[m], was[m] = c, raw
    return out, was


def shade(surf, least=SHADE):
    """What each texel keeps of its light by how deep in a crease it lies (S, S, 1)."""
    return (least + (1.0 - least) * surf.ao)[..., None]


def toward(col, to, share):
    """Colours swung `share` (one number, or (S, S)) of the way to the colour `to`, each as light as it was."""
    to = np.asarray(to, float) / luma(to)
    share = np.asarray(share, float)
    lum = luma(col)[..., None]
    return col + (to * lum - col) * (share[..., None] if share.ndim else share)


def mixed(col, on, share):
    """`on` (a colour, or a page) laid over `col` by `share` (S, S)."""
    return col + (np.asarray(on, float) - col) * np.clip(share, 0.0, 1.0)[..., None]


def calm(col, most):
    """Colours whose hue lies by magenta let down to the saturation `most`, each as light as it was."""
    high, low, grey = col.max(-1), col.min(-1), luma(col)[..., None]
    span = np.maximum(high - low, 1e-6)
    blue = (high == col[..., 0]) * (col[..., 2] - col[..., 1]) / span  # (how far a red goes over to magenta, nought at red, less at orange)
    near = ramp(-0.15, 0.05, blue) + (high == col[..., 2])
    over = 1.0 + (np.maximum(span / np.maximum(high, 1e-6) / most, 1.0) - 1.0) * np.clip(near, 0.0, 1.0)
    return grey + (col - grey) / over[..., None]
