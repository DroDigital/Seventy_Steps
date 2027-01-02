"""
The K'n-yan Dweller's page (docs/creature_models/kn_yan_dweller.md): the texture Tripo AI painted on the body it made from the sheet's
words (the blue-black patterned robe, its narrow gold edging, the gold fillet, the bare hands and face), found again on the baked mesh.
The sheet asks the cloth's pattern a little lighter at the sleeves, so the eyes-to-brow gesture reads against it in the blue light, and
the sharpest gilt for the sword's guard; the blade is a dull steel, the grip dark leather. Tripo's baked highlights are drawn in.

Since 2026-12-28 he wears the generator's own picture (mends/kn_yan_dweller.py), where the robe is let up. Of this page only the short
sword is seen (kn_yan_dweller_wear.py); the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

KNEE = 0.5  # lumas above this drawn in
SOFT = 0.55
GILT = np.array([0xd8, 0xb0, 0x52]) / 255  # the guard and the pommel
STEEL = np.array([0x9a, 0x9e, 0xa4]) / 255
GRIP = np.array([0x2e, 0x22, 0x1a]) / 255


def paint(surf, kit, skin, mod, sk):
    import kn_yan_dweller_sword as sword
    body = mod.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    fore = np.isin(surf.bone, [sk.index('foreL'), sk.index('foreR')])
    cloth = tp.luma(col) < 0.2
    col = np.where((m & fore & cloth)[..., None], col * 1.18 + 0.012, col)  # the sleeves a little lighter
    blade = m & (surf.bone == sk.index('sword'))
    what = sword.part(p)
    for k, tone in ((0, GRIP), (1, GILT), (2, STEEL)):
        col = np.where((blade & (what == k))[..., None], tone, col)
    col *= (0.82 + 0.24 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
