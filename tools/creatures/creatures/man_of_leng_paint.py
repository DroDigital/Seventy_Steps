"""
The Man of Leng's page (docs/creature_models/man_of_leng.md): the texture Tripo AI painted on the body it made from the sheet's words
(the grey skin, the dark turban and robe, the robe's rust edge, the short black shoes), found again on the baked mesh; the spear and
the torch from their own textures (man_of_leng_arms.py). The sheet asks the mouth a long dark line from cheek to cheek, the iron dark
grey, its point taking the torch's orange only as reflected light; the torch's wrapped head smoulders (its glow), whatever light
there is. Tripo's baked highlights are drawn in.

Since 2026-12-28 he wears the generator's own pictures (man_of_leng_wear.py), the spear's and the torch's with them, highlights and
all. Of this page only the embers in the torch's head are seen; the rest is only what build.py lays on the undressed model, and
wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

KNEE = 0.5  # lumas above this drawn in
SOFT = 0.55
IRON = 0.85  # the spear's iron darkened by this
EMBER = np.array([0xd8, 0x6a, 0x22]) / 255  # the smoulder in the torch's head


def paint(surf, kit, skin, mod, sk):
    import man_of_leng_arms as arms
    body = mod.made()
    m, p = surf.mask, surf.pos
    spear, torch = m & (surf.bone == sk.index('spear')), m & (surf.bone == sk.index('torch'))
    own = m & ~spear & ~torch
    col = np.zeros(p.shape)
    col[own] = body.colour(p[own])
    for part, kind in ((spear, 'spear'), (torch, 'torch')):
        col[part] = arms.source(kind).colour(arms.back(p[part], kind, mod.J))
    col[spear] *= IRON
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    col *= (0.82 + 0.24 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    head = np.zeros(m.shape, bool)
    head[torch] = arms.along(p[torch], 'torch', mod.J) > arms.TORCH_LONG * (0.74 - arms.TORCH_GRIP)
    dark = tp.luma(col) < 0.12
    ember = head & dark
    col = np.where(ember[..., None], col * 0.4 + EMBER * 0.6, col)
    glow[ember] = 0.55
    return np.clip(col, 0, 1) * m[..., None], glow * m
