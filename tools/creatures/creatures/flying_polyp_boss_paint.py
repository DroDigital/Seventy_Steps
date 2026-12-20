"""Reproject Tripo's skin, gums and blind eyes onto each of the fused sacs."""

import numpy as np

import flying_polyp_boss_body as bd
import flying_polyp_kit as kit


def paint(surf, pkit, skin, mod, sk):
    m = surf.mask
    p = surf.pos[m]
    bone = surf.bone[m]
    mass = np.isin(bone, [sk.index(b) for b in ('base', 'core', 'mid', 'crown', 'siphon')])
    grain = pkit.noise(12, seed=41)[m]
    fold = pkit.noise(3.2, seed=17)[m]
    # The loose feelers, the striking limbs and the pads have the bruised tones of
    # the folds of the sacs, paling over the ridges.
    shade = .39*fold + .36*grain + .25*np.maximum(0, surf.nrm[m, 1])
    rgb = [.114, .064, .129] + shade[:, None]*[.50, .40, .43]
    _, source = bd.nearest(p[mass])
    pigment = bd.raw().colour(source)
    rgb[mass] = pigment * [1.01, .96, 1.03]
    rgb *= (.81 + .19*surf.ao[m])[:, None]
    col = np.zeros_like(surf.pos)
    col[m] = np.clip(rgb, 0, 1)
    return col, np.zeros_like(m, float)


def veils(ribs, page):
    return kit.paint_veils(ribs, page, seed=31)
