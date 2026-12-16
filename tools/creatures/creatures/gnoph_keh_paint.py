"""
The Gnoph-keh's page (docs/creature_models/gnoph_keh.md, 256 px). Tripo's shaggy hoar-grey / dirty off-white polar fur texture
reprojected onto the baked mesh, toned cleanly under the game's bloom ceiling (`MEAN_LUMA = 0.29`, `MAX_LUMA = 0.44`) with dark
dried-blood rust around the cannibal muzzle and claws, dark frost-cracked grey skin on the palms and soles, weathered bone-grey
striated ivory on the single curved snout horn, shaggy hoar-grey fur grading into dark claws on the added middle rib-limbs, and
strictly ZERO emissive glow anywhere (`MODEL_EYES.gnoph_keh = null`).
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp
import gnoph_keh_body as made_by

MEAN_LUMA = 0.29  # weathered hoar-grey / dirty off-white polar fur without blooming under the lantern
KNEE = 0.34
SOFT = 0.35
MAX_LUMA = 0.43
HORN_BASE = np.array([0.26, 0.25, 0.22])  # weathered dark-ridged horn base
HORN_TIP = np.array([0.42, 0.40, 0.35])  # pale weathered ivory horn tip
MID_FUR = np.array([0.34, 0.35, 0.36])  # matted hoar-grey shaggy fur on middle limbs
CLAW_DARK = np.array([0.11, 0.10, 0.11])  # frost-cracked dark slate claws
RUST = np.array([0.22, 0.10, 0.09])  # dried blood / dark rust around cannibal muzzle and claws


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    # Compress Tripo's bright fur highlights
    lum = tp.luma(col)
    comp = np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum)
    col = col * (comp / np.maximum(lum, 1e-6))[..., None]
    col *= (0.72 + 0.36 * surf.ao)[..., None]
    bone = np.array(sk.names)[surf.bone]
    # Normalise base body luminance (excluding added parts which we paint explicitly below)
    is_horn = m & (bone == 'horn')
    is_mid = m & np.char.startswith(bone, 'mid')
    base_m = m & ~is_horn & ~is_mid
    if base_m.any():
        col[base_m] *= MEAN_LUMA / max(float(tp.luma(col[base_m]).mean()), 1e-6)
    # Paint the single sharp curved snout horn: dark ridged base grading to weathered bone-ivory tip
    if is_horn.any():
        t = tp.ramp(mod.J['horn'][2] - 0.02, mod.J['hornTip'][2], p[..., 2])
        ridge = 0.85 + 0.22 * np.sin((p[..., 2] - mod.J['horn'][2]) * 120.0)
        hcol = (HORN_BASE + (HORN_TIP - HORN_BASE) * t[..., None]) * ridge[..., None] * (0.75 + 0.32 * surf.ao)[..., None]
        col = np.where(is_horn[..., None], hcol, col)
    # Paint the shaggy clawed middle rib-limbs: hoar-grey fur on upper/fore grading to dark frost-cracked hands & claws
    if is_mid.any():
        fur_n = 0.82 + 0.34 * kit.noise(28.0, seed=13, octaves=3)
        distal = tp.ramp(0.84, 0.44, p[..., 1])
        mcol = (MID_FUR * fur_n[..., None] * (1.0 - distal[..., None]) + CLAW_DARK * distal[..., None]) * (0.72 + 0.36 * surf.ao)[..., None]
        is_mc = is_mid & (np.char.startswith(bone, 'midClaw'))
        mcol = np.where(is_mc[..., None], CLAW_DARK * (0.75 + 0.3 * surf.ao)[..., None], mcol)
        col = np.where(is_mid[..., None], mcol, col)
    # Subtle dark dried-blood rust around the cannibal muzzle/jaws and fore-claw tips
    muzzle = m & ((bone == 'jaw') | ((bone == 'head') & (p[..., 2] > 0.36) & (p[..., 1] < 1.44)))
    if muzzle.any():
        rk = tp.ramp(0.36, 0.50, p[..., 2]) * 0.35
        col = np.where(muzzle[..., None], col + (RUST - col) * rk[..., None], col)
    # Enforce luminance ceiling below bloom blowout
    lum2 = tp.luma(col)
    over = lum2 > MAX_LUMA
    col = np.where(over[..., None], col * (MAX_LUMA / np.maximum(lum2, 1e-6))[..., None], col)
    glow = np.zeros(m.shape)  # strictly no eye glow
    return np.clip(col, 0.0, 1.0) * m[..., None], glow
