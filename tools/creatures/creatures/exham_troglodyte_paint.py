"""
The Exham troglodyte's page (docs/creature_models/exham_troglodyte.md): one of the priory's drove, "fungous, flabby beasts" kept in
"stone pens" and "wallowing in filth" ("The Rats in the Walls"). Remade 2026-12-09: the texture Tripo AI painted on the body it made from
the sheet's words (a man's skin gone grey-white in the dark, grown over with grey-green and ochre on the back and shoulders, filthy on the
limbs), found again on the baked mesh as squared by hand (exham_troglodyte_body.py). Its hue is taken a share of the way to the painted
frames' (`MATTER`, what its realm tone is measured on: Tripo's is greyer and a little cooler), its baked highlights drawn in, the soles and
the knuckles it walks on blackened with the pens' filth, and the whole page brought to the clay page's share of the frames' mean
(`EXPOSURE`). Its small eyes are grey ("pale, grey-eyed", its field note), as Tripo made them. Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

MATTER = np.array([0.507, 0.432, 0.331])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER): what its realm tone is measured on
EXPOSURE = 0.78  # the page's mean brought to this share of it (0.92, the clay page's, then 0.85, the ghoul's, read white and haloed by the moon)
HUE = 0.6  # how far each channel is taken toward the frames' balance of colour (the pale skin stays pale, warmed toward a man's)
HORN = np.array([0x2c, 0x25, 0x1e]) / 255  # the soles and the knuckles it walks on
KNEE = 0.38  # Tripo baked its own light into the skin: lumas above this are drawn in (at 0.62, then 0.45, the moon read its back white)
SOFT = 0.3  # the share of each luma above the knee that is kept


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p, n = surf.mask, surf.pos, surf.nrm
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    have = col[m].mean(0)
    balance = (MATTER / tp.luma(MATTER)) / (have / tp.luma(have))
    col = col * (1.0 + (balance - 1.0) * HUE)
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    bone = np.array(sk.names)[surf.bone]
    fine = kit.noise(70.0, seed=7, octaves=1)
    sole = np.isin(bone, ['footL', 'footR', 'toeL', 'toeR']) & (n[..., 1] < -0.3)
    knuck = np.isin(bone, ['f1L', 'f1R', 'f2L', 'f2R']) & (n[..., 1] > 0.2)  # (the backs of the fingers it folds under and walks on)
    hard = (sole | knuck)[..., None]
    col = np.where(hard, col + (HORN * (0.85 + 0.3 * fine[..., None]) - col) * 0.8, col)
    col *= (0.82 + 0.24 * surf.ao)[..., None]  # shade in the folds, as a texture of its time carries
    col = col * (tp.luma(MATTER) * EXPOSURE / max(tp.luma(col[m]).mean(), 1e-6))
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
