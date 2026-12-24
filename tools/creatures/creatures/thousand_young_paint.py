"""
The Thousand Young's page (docs/creature_models/thousand_young.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as
it was made (tripo_page.py; the author, 2026-12-24): the wet rubbery hide, its dark bark-like folds, the slime that glistens on them. It is laid dark,
and the light painted into it is evened, its highlights held. Put right: Tripo's black has a strong blue in it, and goes most of the way to a cold
black ("black, rubbery"). Painted still: the six pale spots across the brow, laid again at their anchors in their curved row, large enough to read
from a distance and faintly aglow (the sheet's "faint pale wet sheen; eldritch glow if ever added": invented, fitting), so that the collapse never
loses them; the maw's slit, darkened from corner to corner round the blunt front; and its fangs, made in code (thousand_young_maw), a stained ivory.
"""

from __future__ import annotations

import numpy as np

import thousand_young_maw as maw
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.082  # black, and not so black that its folds are lost by night
BLACK = np.array([0.40, 0.42, 0.44])  # a cold black: the grey its blue is taken toward
SPOT = np.array([0xc0, 0xba, 0xa2]) / 255  # a lidless pale spot, wet and a little yellowed
RIM = np.array([0x08, 0x07, 0x07]) / 255
EYE = 0.036  # each spot's radius (m): about six texels across at the front's density
SHEEN = 0.45  # how far each spot glows (its middle)
MAW = np.array([0x05, 0x03, 0x04]) / 255
LIPS = 0.016  # the slit's half-height ahead (m), narrowing to two-thirds at the corners
TOOTH = np.array([0x90, 0x88, 0x6c]) / 255  # stained ivory


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col, _ = page.worn(surf, lambda q, n: body.colour(q), MIDDLE, reach=0.35, share=0.5, knee=1.25, top=1.8)
    col = page.toward(col, BLACK, 0.7)
    fang = m & (surf.tri >= len(surf.lod['tris']) - maw.TRIS)  # (the added pieces' triangles come after the body's)
    a = np.degrees(np.arctan2(p[..., 0], p[..., 2] - maw.MIDDLE))
    lips = LIPS * (1.0 - np.clip(np.abs(a) / maw.WIDE, 0.0, 1.0) ** 2 / 3)
    slit = m & ~fang & (np.abs(p[..., 1] - mod.made_by.SLIT) < lips) & (p[..., 2] > maw.MIDDLE) & (np.abs(a) < maw.WIDE + 4)
    col = np.where(slit[..., None], MAW, col)
    col = np.where(fang[..., None], TOOTH, col) * page.shade(surf)
    glow = np.zeros(m.shape)
    for k in range(6):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[f'eye{k}'][1]), axis=-1)
        col = page.mixed(col, RIM, m * tp.ramp(EYE * 1.3, EYE, r))
        col = np.where((m & (r < EYE))[..., None], SPOT * (1.0 - 0.2 * tp.ramp(0.0, EYE, r))[..., None], col)
        glow = np.where(m & (r < EYE), np.maximum(glow, SHEEN * (1.0 - tp.ramp(EYE * 0.5, EYE, r))), glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
