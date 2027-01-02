"""
The zoog's page (docs/creature_models/zoog.md): the texture Tripo AI painted on the body it made, worn as it was made (tripo_page.py; the author,
2026-12-24): the wet warty hide, dark along the back, the creased throat and belly, the great amber eyes. The light painted into it is evened and its
highlights are held, so that nothing on the body comes near the eyes' value ("weird eyes" seen "long before one can discern their small, slippery brown
outlines"). Put right by those words: the hide goes a little toward a wet dark brown, for Tripo's back leans to violet, and the throat is a paler one
(the sheet), less orange. The eyes keep Tripo's iris and dark slit, laid on a full amber, the brightest paint on the page. No eye light (the sheet).

Since 2026-12-28 it wears the generator's own picture (mends/zoog.py), its eyes lit a little as they came (zoog_wear.py). Of this page only the rump is
seen, where the lizard's tail was; the rest is only what build.py lays on the undressed model, and wear.py takes off again. The light its eyes have had
since 2027-01-01 is the game's (docs/EYES.md).
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.135  # wet and dark: the eyes lead
BROWN = np.array([0x56, 0x38, 0x27]) / 255  # the wet brown
THROAT = np.array([0x8a, 0x6e, 0x58]) / 255  # the paler throat
EYES = ((0.058, 0.4, 0.231), (-0.058, 0.4, 0.231))  # each eyeball's middle (a sphere fitted to Tripo's amber)
EYE_R = 0.03
AMBER = np.array([0xff, 0xa8, 0x2a]) / 255  # the eyes' amber at its brightest: Tripo's iris and dark slit carried onto it by their
LUMA = 0.36  # own lightness (this and above: the whole amber), so that by the moon the eyes are what is seen first


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col, raw = page.worn(surf, lambda q, n: body.colour(q), MIDDLE, reach=0.08, share=0.4, knee=1.4, top=2.0)
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    throat = tp.ramp(0.355, 0.335, y) * tp.ramp(0.22, 0.27, y) * tp.ramp(0.15, 0.2, z) * tp.ramp(0.085, 0.05, np.abs(x))
    col = page.toward(col, BROWN, 0.4 * (1.0 - throat))
    col = page.toward(col, THROAT, 0.55 * throat) * (1.0 + 0.3 * throat)[..., None]
    col *= page.shade(surf)
    for c in EYES:
        ball = tp.ramp(EYE_R * 1.08, EYE_R * 0.92, np.linalg.norm(p - np.asarray(c), axis=-1)) * (z > c[2] - 0.006)
        col = page.mixed(col, AMBER * (np.clip(tp.luma(raw) / LUMA, 0.0, 1.0) ** 0.8)[..., None], ball)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
