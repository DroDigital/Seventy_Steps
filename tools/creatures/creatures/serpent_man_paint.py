"""
The standing serpent man's page (docs/creature_models/serpent_man.md): the texture Tripo AI painted on the body it made from the sheet's
words ("close-set olive scales, pale throat and abdomen ... A short dark cloth wraps the hips"), found again on the baked mesh. Tripo's
baked highlights are drawn in; the scales are brought a little toward the frames' old olive in broad bands that survive the first
reduction, the pale throat and belly kept; the wrap kept duller than the claws; the forked tongue a dull red
(serpent_man_tongue.py).

Since 2026-12-28 he wears the generator's own picture (mends/serpent_man.py), where its olive is now. Of this page only the tongue is
seen (serpent_man_wear.py); the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

KNEE = 0.48
SOFT = 0.5
OLIVE = np.array([0x6a, 0x6c, 0x3c]) / 255  # the old olive the scales are drawn toward


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    pale = tp.ramp(0.4, 0.55, tp.luma(col))  # the throat and the belly: kept
    band = 0.5 + 0.5 * np.sin(p[..., 1] * 9.0)  # broad bands down the body
    pull = (0.22 + 0.12 * band) * (1.0 - pale)
    toned = tp.luma(col)[..., None] * OLIVE / max(float(tp.luma(OLIVE)), 1e-6)
    col = col + (toned - col) * pull[..., None]
    wrap = (p[..., 1] > 0.85) & (p[..., 1] < 1.2) & (tp.luma(col) < 0.16)
    col = np.where((m & wrap)[..., None], col * 0.85, col)
    import serpent_man_tongue as tongue
    col = np.where((m & (surf.bone == sk.index('tongue')))[..., None], np.array(tongue.RED) / 255, col)
    col *= (0.82 + 0.24 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
