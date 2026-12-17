"""
The Hybrid Mummy's 256 px page (docs/creature_models/hybrid_mummy.md, Phase 14a).
Tea-and-sand stained dirty linen bandages in banded warm buff, raw umber, and ochre (`MEAN_LUMA ~0.27`, `MAX_LUMA <= 0.43`),
charred bitumen-blackened neck/collar suture (`y = 1.58..1.66`), desiccated charcoal-olive crocodile skull scales with cracked
ivory teeth and faded gold pectoral plates, sunken dark empty pitch eye sockets (ZERO glow, `MODEL_EYES.hybrid_mummy = null`),
and frayed trailing linen wraps.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp
import hybrid_mummy_body as made_by

MEAN_LUMA = 0.27
KNEE = 0.32
SOFT = 0.32
MAX_LUMA = 0.42
WRAP_LINEN = np.array([0.42, 0.35, 0.22])
BITUMEN = np.array([0.06, 0.055, 0.05])
PITCH_EYE = np.array([0.03, 0.03, 0.03])


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    comp = np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum)
    col = col * (comp / np.maximum(lum, 1e-6))[..., None]
    col *= (0.72 + 0.36 * surf.ao)[..., None]

    bone = np.array(sk.names)[surf.bone]
    is_wrap = m & (np.char.startswith(bone, 'wrap'))
    is_urn = m & (bone == 'urn')
    base_m = m & ~is_wrap & ~is_urn
    if base_m.any():
        col[base_m] *= MEAN_LUMA / max(float(tp.luma(col[base_m]).mean()), 1e-6)

    # Darken the artificial asphaltum/bitumen stitching ring where crocodile head meets bandaged human neck
    seam = base_m & (p[..., 1] > 1.57) & (p[..., 1] < 1.66) & (np.abs(p[..., 0]) < 0.16)
    if seam.any():
        sk_f = 0.55 * (1.0 - np.abs(p[..., 1] - 1.615) / 0.045)
        col = np.where(seam[..., None], col * (1.0 - sk_f[..., None]) + BITUMEN * sk_f[..., None], col)

    # Ensure sunken crocodile eye sockets are matte pitch-black (no glowing or bright eyeballs)
    sockets = base_m & (p[..., 1] > 1.85) & (p[..., 1] < 1.94) & (p[..., 2] > 0.00) & (p[..., 2] < 0.15) & (np.abs(p[..., 0]) > 0.04) & (np.abs(p[..., 0]) < 0.12)
    if sockets.any():
        col = np.where(sockets[..., None], PITCH_EYE * (0.75 + 0.25 * surf.ao)[..., None], col)

    # Paint frayed trailing linen wraps in tea/sand stained ochre linen
    if is_wrap.any():
        stain = 0.80 + 0.32 * kit.noise(36.0, seed=19, octaves=3)
        band = 0.88 + 0.14 * np.sin(p[..., 1] * 72.0)
        wcol = WRAP_LINEN * stain[..., None] * band[..., None] * (0.74 + 0.32 * surf.ao)[..., None]
        col = np.where(is_wrap[..., None], wcol, col)

    # Sun-baked terracotta canopic offering jar with dark oxide bands & limestone stopper (`urn`)
    if is_urn.any():
        yu = p[..., 1]
        grit = 0.86 + 0.24 * kit.noise(44.0, seed=29, octaves=3)
        band = (np.abs(np.sin((yu - 1.50) * 58.0)) > 0.82) & (yu < 1.62)
        lid = yu > 1.63
        ucol = np.where(band[..., None], np.array([0.11, 0.09, 0.08]), np.array([0.34, 0.19, 0.13]))
        ucol = np.where(lid[..., None], np.array([0.36, 0.32, 0.24]), ucol)
        ucol *= grit[..., None] * (0.76 + 0.30 * surf.ao)[..., None]
        col = np.where(is_urn[..., None], ucol, col)

    lum2 = tp.luma(col)
    over = lum2 > MAX_LUMA
    col = np.where(over[..., None], col * (MAX_LUMA / np.maximum(lum2, 1e-6))[..., None], col)
    glow = np.zeros(m.shape)  # strictly zero glow (`MODEL_EYES.hybrid_mummy = null`)
    return np.clip(col, 0.0, 1.0) * m[..., None], glow
