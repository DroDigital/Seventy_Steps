"""
The Thousand Young's page (docs/creature_models/thousand_young.md). The base: the texture Tripo AI painted on the body it made from the
sheet's words (a wet black rubbery hide with dark bark-like folds, the pale spots on the brow), found again on the baked mesh as grown
(thousand_young_body.py). Tripo baked its own light into the hide, which reads grey by the moon: the lumas above the knee are drawn in and
the page brought to the sheet's black, a faint wet sheen kept on the folds' crowns; the hollows shade. The six pale spots across the brow
are laid again at their anchors, in their curved row, large enough to read from a distance and faintly aglow (the sheet's "faint pale
wet sheen; eldritch glow if ever added": invented, fitting), so the collapse never loses them; the maw's slit is darkened from corner to
corner round the blunt front, and its fangs (thousand_young_maw) are a stained ivory.

Since 2026-12-28 it wears the generator's own picture, and the spots on its brow are that picture's (mends/thousand_young.py,
thousand_young_wear.py). Of this page only the fangs are seen; the rest is only what build.py lays on the undressed model, and wear.py
takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import tripo_paint as tp

import thousand_young_maw as maw

HIDE = 0.075  # the page's mean luma: black, rubbery
KNEE = 0.16  # lumas above this are drawn in (Tripo's baked light)
SOFT = 0.35
SPOT = np.array([0xe8, 0xe2, 0xc8]) / 255  # a lidless pale spot, wet and a little yellowed
RIM = np.array([0x08, 0x07, 0x07]) / 255
EYE = 0.036  # each spot's radius (m): about six texels across at the front's density
SHEEN = 0.45  # how far each spot glows (its middle)
MAW = np.array([0x05, 0x03, 0x04]) / 255
LIPS = 0.016  # the slit's half-height ahead (m), narrowing to two-thirds at the corners
TOOTH = np.array([0xd6, 0xcc, 0xa8]) / 255  # stained ivory
STAIN = np.array([0x7c, 0x62, 0x3e]) / 255


def _fangs(p, m):
    """Which texels lie on the fangs of the maw, and how far each is from the root to the point (0..1)."""
    spots, far = [], []
    for piece in maw.teeth():
        a, b = np.meshgrid(np.linspace(0, 1, 9), np.linspace(0, 1, 25))
        ring, tip = piece['points'][:3], piece['points'][3]
        for k in range(3):
            side = ring[k] + (ring[(k + 1) % 3] - ring[k]) * a[..., None]
            spots.append((side + (tip - side) * b[..., None]).reshape(-1, 3))
            far.append(b.reshape(-1))
    on, t = np.zeros(m.shape, bool), np.zeros(m.shape)
    d, k = cKDTree(np.concatenate(spots)).query(p[m], distance_upper_bound=0.0035)
    there = np.isfinite(d)
    on[m] = there
    t[m] = np.where(there, np.concatenate(far)[np.where(there, k, 0)], 0.0)
    return on, t


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    grey = tp.luma(col)[..., None]
    col = col + (grey - col) * 0.6  # its colour drawn toward a cold black (Tripo's hide had a blue cast)
    col *= (0.7 + 0.36 * surf.ao)[..., None]  # shade in the folds
    col = col * (HIDE / max(float(tp.luma(col[m]).mean()), 1e-6))
    fang, tip = _fangs(p, m)
    a = np.degrees(np.arctan2(p[..., 0], p[..., 2] - maw.MIDDLE))
    lips = LIPS * (1.0 - np.clip(np.abs(a) / maw.WIDE, 0.0, 1.0) ** 2 / 3)
    slit = m & ~fang & (np.abs(p[..., 1] - mod.made_by.SLIT) < lips) & (p[..., 2] > maw.MIDDLE) & (np.abs(a) < maw.WIDE + 4)
    col = np.where(slit[..., None], MAW, col)
    stain = STAIN + (TOOTH - STAIN) * tp.ramp(0.0, 0.32, tip + 0.12 * (kit.noise(140.0, 7) - 0.5))[..., None]  # brown in the gum, old ivory from there to the point
    col = np.where(fang[..., None], stain * (0.8 + 0.3 * kit.noise(420.0, 3))[..., None], col)
    glow = np.zeros(m.shape)
    for k in range(6):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[f'eye{k}'][1]), axis=-1)
        col = np.where((m & (r < EYE * 1.3))[..., None], col + (RIM - col) * tp.ramp(EYE * 1.3, EYE, r)[..., None], col)
        col = np.where((m & (r < EYE))[..., None], SPOT * (1.0 - 0.2 * tp.ramp(0.0, EYE, r))[..., None], col)
        glow = np.where(m & (r < EYE), np.maximum(glow, SHEEN * (1.0 - tp.ramp(EYE * 0.5, EYE, r))), glow)
    return np.clip(col, 0, 1) * m[..., None], glow * m
