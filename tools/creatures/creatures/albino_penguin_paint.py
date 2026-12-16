"""
The Blind Albino Penguin's page (docs/creature_models/albino_penguin.md, 256 px). Tripo's texture reprojected onto the baked mesh: matte
bone-white and pale cool-grey plumage held below 0.78 luminance so snow light and the investigator's lantern never blow it out to flat
white, with AO-deepened feather seams, faint damp soiled cool-grey staining near the lower belly, tail and ankles, pale fleshy-pink
webbed feet and sunken pale-pinkish atrophied eye-slits, pale horn-grey beak, and strictly ZERO emissive glow anywhere.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp
import albino_penguin_body as made_by

MEAN_LUMA = 0.33  # matte albino bone-white under the game's bloom & lantern curve (0.54 blew to bloomy white under the lantern)
KNEE = 0.36  # compress Tripo's baked highlights before exposure
SOFT = 0.32
MAX_LUMA = 0.45  # keeps even direct lantern light below bloom blowout
SOIL = np.array([0.22, 0.23, 0.25])  # damp cool cave-soiled grey near the lower belly, tail and ankles
BEAK_DARK = np.array([0.26, 0.25, 0.24])  # cool pale horn-grey beak tint


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    # Compress Tripo's bright highlights so snow/lantern light never clips to flat white
    lum = tp.luma(col)
    comp = np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum)
    col = col * (comp / np.maximum(lum, 1e-6))[..., None]
    # Deepen AO hollows so heavy feather clumps and the sunken eye-slits read cleanly at 400x225
    col *= (0.72 + 0.34 * surf.ao)[..., None]
    # Normalise mean luminance gently
    mean_l = max(float(tp.luma(col[m]).mean()), 1e-6)
    col *= MEAN_LUMA / mean_l
    # Damp cave-soiled pale grey near the lower tail, ankles and underbelly (sparing the pinkish webbed feet)
    is_pink = tp.reds(col)
    low_soil = m & (p[..., 1] < 0.34) & (is_pink < 0.25)
    soil_k = tp.ramp(0.34, 0.08, p[..., 1]) * 0.35 * (1.0 - is_pink)
    col = np.where(low_soil[..., None], col + (SOIL - col) * soil_k[..., None], col)
    # Cool horn-grey beak shading near nostrils and tip
    bone = np.array(sk.names)[surf.bone]
    beak = m & ((bone == 'head') | (bone == 'jaw')) & (p[..., 2] > 0.22)
    beak_k = tp.ramp(0.22, 0.36, p[..., 2]) * 0.28
    col = np.where(beak[..., None], col + (BEAK_DARK * (0.7 + 0.45 * surf.ao)[..., None] - col) * beak_k[..., None], col)
    # Enforce hard luminance ceiling below 0.78
    lum2 = tp.luma(col)
    over = lum2 > MAX_LUMA
    col = np.where(over[..., None], col * (MAX_LUMA / np.maximum(lum2, 1e-6))[..., None], col)
    glow = np.zeros(m.shape)  # strictly no eyeballs and no glow anywhere
    return np.clip(col, 0.0, 1.0) * m[..., None], glow
