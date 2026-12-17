"""
Colossus Beneath the Pyramids texture painter (`paint()` -> `rgb, glow`, 1024 px):
- Weathered ochre sandstone plates, cracked dark fissures, and coarse yellowish-brown lion-mane hair mats
  sampled from the Tripo body (`colossus_pyramids_body.py`) with sunken unlit dark eyes (`glow = 0` everywhere, ZERO eye glow or halo).
- Twin custom 5-headed hippo-sized forepaws (`pawL`, `pawR`) painted in cracked tomb sandstone, dark predator maws, and filthy dark-ochre darting tentacles.
"""

from __future__ import annotations

import numpy as np

import colossus_pyramids_body as bd
import colossus_pyramids_parts as parts
import tripo_paint as tp


def _fang_mask(pm: np.ndarray):
    """Identify vertices lying on any of the 60 forepaw ivory fangs."""
    if not parts.FANG_SPECS or len(pm) == 0:
        return np.zeros(len(pm), dtype=bool)
    hit = np.zeros(len(pm), dtype=bool)
    for fb, ft, rb in parts.FANG_SPECS:
        ab = ft - fb
        ab2 = max(float(ab @ ab), 1e-8)
        t = np.clip(((pm - fb) @ ab) / ab2, 0.0, 1.0)
        closest = fb[None, :] + t[:, None] * ab[None, :]
        r_lim = rb * (1.28 - 0.85 * t) + 0.012
        d2 = np.sum((pm - closest) ** 2, axis=1)
        hit |= d2 <= (r_lim ** 2)
    return hit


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
    hair = kit.noise(14.0, seed=61, octaves=2)[m]
    lum = tp.luma(tri_rgb)

    # Shift Tripo ochre slightly weathered tomb sandstone + grime creases while keeping all hair/carving contrast
    base = tri_rgb * (0.86 + 0.22 * lum[:, None])
    crack = tp.ramp(0.32, 0.16, vein)
    base *= (1.0 - 0.34 * crack)[:, None]
    grime_tint = np.array([0.45, 0.38, 0.25])
    base = base + (grime_tint - base) * (0.18 * (1.0 - grit))[:, None]

    # Deepen sunken eye sockets & inner mouth softly (smooth radial falloff; ZERO blocky forehead patches or glow)
    pm = p[m]
    d_m = np.sqrt((pm[:, 0] / 0.75) ** 2 + ((pm[:, 1] - 9.55) / 0.78) ** 2 + ((pm[:, 2] - 5.15) / 0.65) ** 2)
    mouth_w = tp.ramp(1.15, 0.45, d_m) * tp.ramp(4.55, 4.95, pm[:, 2])
    base = base * (1.0 - 0.58 * mouth_w[:, None]) + np.array([0.04, 0.025, 0.015]) * mouth_w[:, None]
    d_eL = np.linalg.norm(pm - np.array([0.48, 10.65, 4.82]), axis=1)
    d_eR = np.linalg.norm(pm - np.array([-0.48, 10.65, 4.82]), axis=1)
    eye_w = np.maximum(tp.ramp(0.28, 0.06, d_eL), tp.ramp(0.28, 0.06, d_eR)) * tp.ramp(4.45, 4.75, pm[:, 2])
    base = base * (1.0 - 0.52 * eye_w[:, None])

    # Paint custom 5-headed monstrous hippo forepaws (`pawL`, `pawR`)
    if on_paw_m.any():
        tan_hair = np.array([0.69, 0.56, 0.34])
        ochre_hide = np.array([0.56, 0.44, 0.27])
        crevice = np.array([0.20, 0.15, 0.10])
        streak = 0.5 + 0.5 * np.sin(pm[:, 2] * 7.5 + pm[:, 0] * 6.0 + 3.0 * hair)
        paw_col = crevice + (ochre_hide - crevice) * (0.35 + 0.45 * grit + 0.20 * surf.ao[m])[:, None]
        paw_col = paw_col + (tan_hair - paw_col) * (0.48 * streak * np.clip(n[m, 1] + 0.35, 0.0, 1.0))[:, None]
        if on_pawjaw_m.any():
            paw_col[on_pawjaw_m] = paw_col[on_pawjaw_m] * 0.62 + np.array([0.06, 0.04, 0.03])
        if on_tent_m.any():
            ring = 0.5 + 0.5 * np.sin(pm[on_tent_m, 2] * 11.0 + hair[on_tent_m] * 2.5)
            tent_col = np.array([0.42, 0.31, 0.18]) * (0.72 + 0.42 * vein[on_tent_m])[:, None]
            tent_col = tent_col * (0.78 + 0.36 * ring)[:, None]
            paw_col[on_tent_m] = tent_col
        on_fang = on_paw_m.copy()
        on_fang[on_paw_m] = _fang_mask(pm[on_paw_m])
        if on_fang.any():
            ivory = np.array([0.79, 0.72, 0.55])
            paw_col[on_fang] = ivory * (0.85 + 0.18 * grit[on_fang])[:, None]
        base[on_paw_m] = paw_col[on_paw_m]

    # Ambient occlusion weighting
    base *= (0.74 + 0.30 * surf.ao[m])[:, None]
    col = np.zeros(p.shape, float)
    col[m] = np.clip(base, 0.0, 1.0)
    glow = np.zeros(m.shape, float)  # ZERO unlit glow on Colossus eyes or body
    return col, glow
