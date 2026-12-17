"""
Colossus Beneath the Pyramids texture painter (`paint()` -> `rgb, glow`, 1024 px):
- Weathered ochre sandstone plates, cracked dark fissures, and coarse yellowish-brown lion-mane hair mats
  sampled from the Tripo body (`colossus_pyramids_body.py`) with sunken unlit dark eyes (`glow = 0` everywhere, ZERO eye glow or halo).
- Twin custom 5-headed hippo-sized forepaws (`pawL`, `pawR`) painted in cracked tomb sandstone, dark predator maws, and filthy dark-ochre darting tentacles.
"""

from __future__ import annotations

import numpy as np

import colossus_pyramids_body as bd
import tripo_paint as tp


def paint(surf, kit, skin, mod, sk):
    m, p, n = surf.mask, surf.pos, surf.nrm
    bone_m = surf.bone[m]
    paw_bones = {
        sk.index(b)
        for pname in ('pawL', 'pawR')
        for b in mod.PARTS[pname]
    }
    tent_bones = {
        sk.index(sp[k])
        for sp in bd.ALL_PAW_SPECS
        for k in ('ta_name', 'tb_name')
    }
    jaw_bones = {
        sk.index(sp['j_name'])
        for sp in bd.ALL_PAW_SPECS
    }
    on_paw_m = np.isin(bone_m, list(paw_bones))
    on_tent_m = np.isin(bone_m, list(tent_bones))
    on_pawjaw_m = np.isin(bone_m, list(jaw_bones))

    sx, sy, sz = bd.scales()
    raw_q = np.stack([p[m, 0] / sx, p[m, 1] / sy, p[m, 2] / sz], -1)
    tri_rgb = bd.whole().colour(raw_q)

    vein = kit.noise(1.8, seed=19, octaves=3)[m]
    grit = kit.noise(6.5, seed=37, octaves=2)[m]
    lum = tp.luma(tri_rgb)

    # Shift Tripo ochre slightly weathered tomb sandstone + grime creases while keeping all hair/carving contrast
    base = tri_rgb * (0.88 + 0.20 * lum[:, None])
    crack = tp.ramp(0.32, 0.16, vein)
    base *= (1.0 - 0.32 * crack)[:, None]
    grime_tint = np.array([0.46, 0.39, 0.26])
    base = base + (grime_tint - base) * (0.18 * (1.0 - grit))[:, None]

    # Deepen eye sockets & inner mouth (unlit, dark tomb stone — ZERO glow, ZERO white/bright sclera)
    pm = p[m]
    in_mouth = (pm[:, 2] > 5.45) & (pm[:, 1] > 8.6) & (pm[:, 1] < 10.6) & (np.abs(pm[:, 0]) < 1.35)
    base[in_mouth] *= 0.42
    eye_L = (pm[:, 0] > 0.55) & (pm[:, 0] < 1.55) & (pm[:, 1] > 11.15) & (pm[:, 1] < 12.15) & (pm[:, 2] > 5.8)
    eye_R = (pm[:, 0] < -0.55) & (pm[:, 0] > -1.55) & (pm[:, 1] > 11.15) & (pm[:, 1] < 12.15) & (pm[:, 2] > 5.8)
    base[eye_L | eye_R] *= 0.38

    # Paint custom 5-headed monstrous hippo forepaws (`pawL`, `pawR`)
    if on_paw_m.any():
        ochre_hide = np.array([0.64, 0.51, 0.32])
        crevice = np.array([0.28, 0.22, 0.15])
        paw_col = crevice + (ochre_hide - crevice) * (0.35 + 0.45 * grit + 0.20 * surf.ao[m])[:, None]
        paw_col *= (0.86 + 0.22 * np.clip(n[m, 1], -0.4, 1.0))[:, None]
        if on_pawjaw_m.any():
            paw_col[on_pawjaw_m] *= 0.72
        if on_tent_m.any():
            tent_col = np.array([0.36, 0.27, 0.19]) * (0.78 + 0.40 * vein[on_tent_m])[:, None]
            paw_col[on_tent_m] = tent_col
        base[on_paw_m] = paw_col[on_paw_m]

    # Ambient occlusion weighting
    base *= (0.74 + 0.30 * surf.ao[m])[:, None]
    col = np.zeros(p.shape, float)
    col[m] = np.clip(base, 0.0, 1.0)
    glow = np.zeros(m.shape, float)  # ZERO unlit glow on Colossus eyes or body
    return col, glow
