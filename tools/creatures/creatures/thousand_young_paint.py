"""
The Thousand Young's page (docs/creature_models/thousand_young.md). The base: the texture Tripo AI painted on the body it made from the
sheet's words (a wet black rubbery hide with dark bark-like folds, the pale spots on the brow), found again on the baked mesh as grown
(thousand_young_body.py). Tripo baked its own light into the hide, which reads grey by the moon: the lumas above the knee are drawn in and
the page brought to the sheet's black, a faint wet sheen kept on the folds' crowns; the hollows shade. The six pale spots across the brow
are laid again small at their anchors, in their curved row, so the collapse never loses them (the sheet's; invented, fitting), and the
maw's slit is darkened.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

HIDE = 0.075  # the page's mean luma: black, rubbery
KNEE = 0.16  # lumas above this are drawn in (Tripo's baked light)
SOFT = 0.35
SPOT = np.array([0xc9, 0xc4, 0xb0]) / 255  # a lidless pale spot, wet and a little yellowed
RIM = np.array([0x08, 0x07, 0x07]) / 255
EYE = 0.024  # each spot's radius (m): about two texels at the front's density
MAW = np.array([0x05, 0x03, 0x04]) / 255


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    grey = tp.luma(col)[..., None]
    col = col + (grey - col) * 0.6  # its colour drawn toward a cold black (Tripo's hide had a blue cast)
    col *= (0.7 + 0.36 * surf.ao)[..., None]  # shade in the folds
    col = col * (HIDE / max(float(tp.luma(col[m]).mean()), 1e-6))
    slit = m & (np.abs(p[..., 1] - mod.made_by.SLIT) < 0.012) & (p[..., 2] > 0.85) & (np.abs(p[..., 0]) < 0.22)
    col = np.where(slit[..., None], MAW, col)
    for k in range(6):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[f'eye{k}'][1]), axis=-1)
        col = np.where((m & (r < EYE * 1.5))[..., None], col + (RIM - col) * tp.ramp(EYE * 1.5, EYE, r)[..., None], col)
        col = np.where((m & (r < EYE))[..., None], SPOT * (1.0 - 0.25 * tp.ramp(0.0, EYE, r))[..., None], col)
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
