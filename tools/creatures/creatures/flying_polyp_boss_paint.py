"""
Tripo's own skin, gums and blind eyes found again on each of the fused sacs, as they were made. The loose feelers, the striking limbs and the pads were made
here, not by Tripo: they take the colour the sacs lean to in their folds, all of them the one, paling over the ridges.

These are the colours of the original itself, which the creature wears (flying_polyp_boss_wear.py `MATCHED`): brought to what lies nearest it, as patches
otherwise are (wear_match.py), the lowest pair of limbs on its right went as pale as the under side of the sac beside them.
"""

import numpy as np

import flying_polyp_boss_body as bd
import flying_polyp_kit as kit
import tripo_page as page_
from tripo_colours import luma
from tripo_match import cast


def paint(surf, pkit, skin, mod, sk):
    m = surf.mask
    p = surf.pos[m]
    bone = surf.bone[m]
    mass = np.isin(bone, [sk.index(b) for b in ('base', 'core', 'mid', 'crown', 'siphon')])
    grain = pkit.noise(12, seed=41)[m]
    fold = pkit.noise(3.2, seed=17)[m]
    shade = .39*fold + .36*grain + .25*np.maximum(0, surf.nrm[m, 1])
    pigment = bd.raw().colour(bd.nearest(p[mass])[1])
    hide = luma(pigment) < np.quantile(luma(pigment), .6)  # (the eyes and the teeth left out)
    rgb = page_.toward(np.array([.114, .064, .129]) + shade[:, None]*[.50, .40, .43], cast(pigment[hide]), .90)
    rgb *= (.81 + .19*surf.ao[m])[:, None]
    rgb[mass] = pigment
    col = np.zeros_like(surf.pos)
    col[m] = np.clip(rgb, 0, 1)
    return col, np.zeros_like(m, float)


def veils(ribs, page):
    return kit.paint_veils(ribs, page, seed=31)
