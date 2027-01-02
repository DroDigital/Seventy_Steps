"""
The Y'm-bhi's page (docs/creature_models/ym_bhi.md): the texture Tripo AI painted on the body it made from the sheet's words ("dull
grey-pink skin ... A ragged dark cloth wraps the waist"), found again on the baked mesh. Tripo's baked highlights are drawn in so that the
dead skin reads dull; the sheet's warmer pink is carried across the shoulders, so their first movement catches the light; the rag is
kept matte and darker than the skin, its hem apart from the hand's shadow; and the graft reads by the grey a little cooler on the hand's
side of its seam round the left forearm (where Tripo laid its ring).

Since 2026-12-28 it wears the generator's own picture (wear.py) as it came, and of this page nothing is seen: it is only what build.py
lays on the undressed model, and wear.py takes off again. The graft it shows is the generator's ring, round the right forearm.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

KNEE = 0.46  # Tripo baked its own light into the skin: lumas above this are drawn in
SOFT = 0.5  # the share of each luma above the knee that is kept
PINK = np.array([0xa8, 0x7a, 0x74]) / 255  # the warmer pink over the shoulders
COOL = np.array([0x86, 0x84, 0x88]) / 255  # the grafted hand's grey, a shade cooler


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    sh = np.array(mod.J['shoulder'])
    for s in (1.0, -1.0):  # the warmer pink across each shoulder
        r = np.linalg.norm(p - sh * [s, 1.0, 1.0], axis=-1)
        col = col + (PINK - col) * (0.3 * tp.ramp(0.16, 0.04, r))[..., None]
    el, wr = np.array(mod.J['elbow']), np.array(mod.J['wrist'])
    d = (wr - el) / np.linalg.norm(wr - el)
    along = (p - el) @ d
    near = np.linalg.norm(p - el - along[..., None] * d, axis=-1) < 0.09
    graft = near & (along > 0.6 * np.linalg.norm(wr - el))  # the left forearm past its seam: the grafted hand's side
    col = np.where((m & graft)[..., None], col + (COOL - col) * 0.25, col)
    rag = (p[..., 1] > 0.5) & (p[..., 1] < 1.0) & (tp.luma(col) < 0.22)  # the dark rag: matte, a shade darker
    col = np.where((m & rag)[..., None], col * 0.88, col)
    col *= (0.82 + 0.24 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
