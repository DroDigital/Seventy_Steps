"""
The Thousand Young's page (docs/creature_models/thousand_young.md). The base: the texture Tripo AI painted on the body it made from the
sheet's words (a wet black rubbery hide with dark bark-like folds, the pale spots on the brow), found again on the baked mesh as grown
(thousand_young_body.py). Tripo baked its own light into the hide, which reads grey by the moon: the lumas above the knee are drawn in and
the page brought to the sheet's black, a faint wet sheen kept on the folds' crowns; the hollows shade. The six pale spots across the brow
are laid again at their anchors, in their curved row, large enough to read from a distance and faintly aglow (the sheet's "faint pale
wet sheen; eldritch glow if ever added": invented, fitting), so the collapse never loses them; the maw's slit is darkened from corner to
corner round the blunt front, and its fangs (thousand_young_maw) are a stained ivory.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import thousand_young_maw as maw

HIDE = 0.075  # the page's mean luma: black, rubbery
KNEE = 0.16  # lumas above this are drawn in (Tripo's baked light)
SOFT = 0.35
SPOT = np.array([0xe8, 0xe2, 0xc8]) / 255  # a lidless pale spot, wet and a little yellowed
RIM = np.array([0x08, 0x07, 0x07]) / 255
EYE = 0.036  # each spot's radius (m): about six texels across at the front's density
SHEEN = 0.45  # how far each spot glows (its middle)
MAW = np.array([0x05, 0x03, 0x04]) / 255
LIPS = 0.016  # the slit's half-height ahead (m), narrowing to two-thirds at the corners
TOOTH = np.array([0xd6, 0xcc, 0xa8]) / 255  # stained ivory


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
    fang = m & (surf.tri >= len(surf.lod['tris']) - maw.TRIS)  # (the added pieces' triangles come after the body's)
    a = np.degrees(np.arctan2(p[..., 0], p[..., 2] - maw.MIDDLE))
    lips = LIPS * (1.0 - np.clip(np.abs(a) / maw.WIDE, 0.0, 1.0) ** 2 / 3)
    slit = m & ~fang & (np.abs(p[..., 1] - mod.made_by.SLIT) < lips) & (p[..., 2] > maw.MIDDLE) & (np.abs(a) < maw.WIDE + 4)
    col = np.where(slit[..., None], MAW, col)
    col = np.where(fang[..., None], TOOTH * (0.7 + 0.35 * surf.ao)[..., None], col)
    glow = np.zeros(m.shape)
    for k in range(6):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[f'eye{k}'][1]), axis=-1)
        col = np.where((m & (r < EYE * 1.3))[..., None], col + (RIM - col) * tp.ramp(EYE * 1.3, EYE, r)[..., None], col)
        col = np.where((m & (r < EYE))[..., None], SPOT * (1.0 - 0.2 * tp.ramp(0.0, EYE, r))[..., None], col)
        glow = np.where(m & (r < EYE), np.maximum(glow, SHEEN * (1.0 - tp.ramp(EYE * 0.5, EYE, r))), glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
