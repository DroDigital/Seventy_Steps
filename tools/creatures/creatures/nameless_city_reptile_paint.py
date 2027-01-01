"""
The Nameless City Reptile's 256 px page (docs/creature_models/nameless_city_reptile.md, Phase 14a).
Pale ochre-sand and weathered olive-tan crocodile-seal scales (`MEAN_LUMA <= 0.34`, `MAX_LUMA <= 0.44`), darker charcoal-olive dorsal
scutes, pale buff underbelly, dull ivory alligator teeth and short horns, small slit-pupil amber reptile eyes (glint only, strictly ZERO
emissive glow), and decayed cream-and-plum ancient royal fabrics accented with tarnished green-oxidised gold & lapis medallions.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp
import nameless_city_reptile_body as made_by

MEAN_LUMA = 0.30
KNEE = 0.36
SOFT = 0.34
MAX_LUMA = 0.43

CREAM_LINEN = np.array([0.46, 0.41, 0.31])
PLUM_TRIM = np.array([0.24, 0.12, 0.20])
TARNISH_GOLD = np.array([0.38, 0.31, 0.14])
LAPIS = np.array([0.11, 0.18, 0.32])


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    # Compress bright highlights cleanly under the bloom ceiling
    lum = tp.luma(col)
    comp = np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum)
    col = col * (comp / np.maximum(lum, 1e-6))[..., None]
    col *= (0.72 + 0.36 * surf.ao)[..., None]

    bone = np.array(sk.names)[surf.bone]
    is_robe = m & np.isin(bone, ['robeL', 'robeR', 'hemB0', 'hemB1', 'sashL', 'sashR'])
    is_shard = m & (bone == 'shard')
    base_m = m & ~is_robe & ~is_shard
    if base_m.any():
        col[base_m] *= MEAN_LUMA / max(float(tp.luma(col[base_m]).mean()), 1e-6)

    # Darken dorsal ridge scutes slightly & give weathered ivory brow horns clear bone contrast
    dorsal = base_m & (p[..., 1] > 0.36) & (np.abs(p[..., 0]) < 0.10) & (p[..., 2] < 0.36)
    col = np.where(dorsal[..., None], col * 0.86, col)
    horns = base_m & (bone == 'head') & (p[..., 1] > 0.74) & (np.abs(p[..., 0]) > 0.075) & (p[..., 2] > 0.34) & (p[..., 2] < 0.60)
    if horns.any():
        h_tip = np.clip((0.55 - p[..., 2]) / 0.18, 0.0, 1.0)
        h_col = (np.array([0.16, 0.14, 0.11]) * (1.0 - h_tip[..., None]) + np.array([0.36, 0.32, 0.23]) * h_tip[..., None]) * (0.78 + 0.28 * surf.ao)[..., None]
        col = np.where(horns[..., None], h_col, col)

    # Stratified weathered sandstone shader on held shard prop (`shard`)
    if is_shard.any():
        strata = 0.86 + 0.16 * np.sin(p[..., 1] * 140.0 + p[..., 0] * 40.0)
        grit = 0.88 + 0.24 * kit.noise(48.0, seed=13, octaves=3)
        scol = np.array([0.36, 0.29, 0.19]) * strata[..., None] * grit[..., None] * (0.76 + 0.30 * surf.ao)[..., None]
        col = np.where(is_shard[..., None], scol, col)

    # Paint added tattered royal desert fabrics & gold/lapis trim on robe/hem/sash bones + chest clasps
    if is_robe.any():
        edge = np.abs(np.sin(p[..., 2] * 38.0 + p[..., 0] * 42.0)) > 0.55
        n = 0.86 + 0.24 * kit.noise(34.0, seed=7, octaves=3)
        rcol = np.where(edge[..., None], PLUM_TRIM, CREAM_LINEN) * n[..., None] * (0.74 + 0.34 * surf.ao)[..., None]
        border = np.abs(p[..., 0]) > 0.042
        is_hem = is_robe & np.isin(bone, ['hemB0', 'hemB1']) & border & (p[..., 2] > -0.25)
        rcol = np.where(is_hem[..., None], TARNISH_GOLD * (0.78 + 0.30 * surf.ao)[..., None], rcol)
        col = np.where(is_robe[..., None], rcol, col)

    # Tarnished gold & lapis dorsal clasps on chest flush atop upper spine
    clasp = m & (bone == 'chest') & (p[..., 1] > 0.60) & (p[..., 2] > 0.12) & (p[..., 2] < 0.25) & (
        (np.abs(p[..., 0]) < 0.048) | ((np.abs(p[..., 0]) > 0.11) & (np.abs(p[..., 0]) < 0.18))
    )
    if clasp.any():
        ring_d = np.hypot(p[..., 0], p[..., 2] - 0.18)
        gem = clasp & ((ring_d < 0.020) | (np.hypot(np.abs(p[..., 0]) - 0.17, p[..., 2] - 0.22) < 0.013))
        mcol = np.where(gem[..., None], LAPIS, TARNISH_GOLD) * (0.80 + 0.28 * surf.ao)[..., None]
        col = np.where(clasp[..., None], mcol, col)

    lum2 = tp.luma(col)
    over = lum2 > MAX_LUMA
    col = np.where(over[..., None], col * (MAX_LUMA / np.maximum(lum2, 1e-6))[..., None], col)
    glow = np.zeros(m.shape)  # strictly zero eye glow (`EYE_LIGHTS.nameless_city_reptile = null`, src/data/eyeLights.ts)
    return np.clip(col, 0.0, 1.0) * m[..., None], glow
