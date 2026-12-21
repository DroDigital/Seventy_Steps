"""
The zoog's page (docs/creature_models/zoog.md): the texture Tripo AI painted on the body it made, found again on the baked mesh and
carried where the tale and the sheet have it: "small, slippery brown outlines" whose "weird eyes" are seen "long before". The hide is
swung to a wet dark brown and its baked lights (the pale warts' tops) drawn in, so nothing on the body comes near the eyes' value; the
throat is paler (the sheet); the eyes keep Tripo's iris and dark slit, laid on a full amber, the brightest paint on the page. No eye light (the
sheet): the glow is nothing.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

BROWN = np.array([0x56, 0x38, 0x27]) / 255  # the wet brown the hide is swung to
THROAT = np.array([0x8a, 0x6e, 0x58]) / 255  # the paler throat
PULL = 0.55  # how far each hue of the hide goes to the brown
KNEE = 0.16  # the hide's lumas above this are drawn in
SOFT = 0.35
EYES = ((0.058, 0.4, 0.231), (-0.058, 0.4, 0.231))  # each eyeball's middle (a sphere fitted to Tripo's amber)
EYE_R = 0.03
AMBER = np.array([0xff, 0xa8, 0x2a]) / 255  # the eyes' amber at its brightest: Tripo's iris and dark slit carried onto it by their
LUMA = 0.36  # own lightness (this and above: the whole amber), so that by the moon the eyes are what is seen first


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    raw = np.zeros(p.shape)
    raw[m] = body.colour(p[m])
    lum = tp.luma(raw)
    tone = BROWN * (lum / tp.luma(BROWN))[..., None]
    col = raw + (tone - raw) * PULL
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) * 0.95 / np.maximum(lum, 1e-6))[..., None]
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    throat = tp.ramp(0.355, 0.335, y) * tp.ramp(0.22, 0.27, y) * tp.ramp(0.15, 0.2, z) * tp.ramp(0.085, 0.05, np.abs(x))
    col = col + (THROAT * (0.8 + 0.4 * tp.ramp(0.0, 0.3, lum))[..., None] - col) * (0.7 * throat)[..., None]
    col *= (0.8 + 0.25 * surf.ao)[..., None]
    for c in EYES:
        d = np.linalg.norm(p - np.asarray(c), axis=-1)
        ball = tp.ramp(EYE_R * 1.08, EYE_R * 0.92, d) * (p[..., 2] > c[2] - 0.006)
        eye = AMBER * (np.clip(tp.luma(raw) / LUMA, 0.0, 1.0) ** 0.8)[..., None]
        col = col + (eye - col) * ball[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
