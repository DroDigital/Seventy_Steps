"""
Dr Muñoz's page (docs/creature_models/dr_munoz.md): the tale's physician, "clad in somewhat formal dress of perfect cut and fit", with
"a short iron-grey full beard" and "an old-fashioned pince-nez", his "lividly inclined complexion" ("Cool Air"); the painted frames' grey
three-piece suit and wild grey hair. Remade 2026-12-09: the texture Tripo AI painted on the body it made from the sheet's words (the
mid-grey worsted, the darker waistcoat, the white collar and cuffs, the black tie and shoes, the grey hair and beard, the dark glass before
his eyes), found again on the baked mesh. Tripo painted his face lilac and his hands violet; the sheet's skin is "pale, livid in the
hollows and at the fingertips; never an anomaly hue", so every colour with a mauve's cast is taken to it (`LIVID` in its darks,
`SKIN` in its lights), its lightness kept. The whole page is then brought to the frames' own mean (`MATTER`, what his realm tone is
measured on) by one share, as the clay body's was, and its pale end eased (`PALE`) so the white shirt does not burn. Nothing keeps its own
light.

Since 2026-12-28 he wears the generator's own picture (mends/dr_munoz.py), where the lilac is taken out of his skin, and of this page
nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

SKIN = np.array([0xb8, 0xb2, 0xa8]) / 255  # pale, a corpse's held by the cold (the sheet)
LIVID = np.array([0x8a, 0x86, 0x8c]) / 255  # livid in the hollows and at the ends (the sheet): a grey-mauve, not a violet
CAST = 0.9  # how far a mauve colour is taken to them
MATTER = np.array([0.394, 0.391, 0.384])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 0.98  # the page's mean brought to this share of it (the clay body's)
PALE = 0.6  # how much of its lightness above the page's mean is kept, once levelled: the shirt's white stays the palest, not burnt


def mauve(col):
    """How strongly a colour has a mauve's or a violet's cast (red and blue over green): 0..1."""
    return tp.ramp(0.012, 0.05, (col[..., 0] + col[..., 2]) / 2 - col[..., 1])


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    col = np.zeros(surf.pos.shape)
    col[m] = body.colour(surf.pos[m])
    lum = tp.luma(col)
    tone = LIVID + (SKIN - LIVID) * tp.ramp(0.25, 0.5, lum)[..., None]
    skin = tone * (lum / tp.luma(tone))[..., None]
    col = col + (skin - col) * (CAST * mauve(col) * m)[..., None]
    col *= (0.82 + 0.24 * surf.ao)[..., None]  # shade in the folds, as a texture of its time carries
    mean = tp.luma(col[m]).mean()
    col = col * (tp.luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    lum, mid = tp.luma(col), tp.luma(MATTER) * EXPOSURE
    col = col * np.where(lum > mid, (mid + (lum - mid) * PALE) / np.maximum(lum, 1e-6), 1.0)[..., None]
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
