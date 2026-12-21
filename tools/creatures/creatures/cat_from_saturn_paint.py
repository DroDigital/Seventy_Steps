"""
The cat from Saturn's page (docs/creature_models/cat_from_saturn.md): the texture Tripo AI painted on the body it made, found again on
the baked mesh and carried where the sheet has it: the fur a deep black, with a cold blue-black sheen along the back; the eyes violet with
a black slit (Tripo's own, kept, lifted a little: nothing else on the body comes near them); the mouth's inside purple-dark, as the
sprite has it. Tripo left the tail's tip white (Phase 16 decision 3): it is painted the black of the rest. No eye light (the sheet: the
stare keeps no light of its own): the glow is nothing.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

BLACK = np.array([0x16, 0x15, 0x1a]) / 255  # the deep black the fur is swung to (a breath of blue in it)
SHEEN = np.array([0x2c, 0x34, 0x48]) / 255  # the cold blue-black lying along the back
MOUTH = np.array([0x2e, 0x12, 0x30]) / 255  # the mouth's inside
PULL = 0.7  # how far each hue of the fur goes to the black
KNEE = 0.1  # the fur's lumas above this are drawn in (Tripo baked light on the faces it was seen from)
SOFT = 0.3
EYES = ((0.035, 0.548, 0.388), (-0.035, 0.548, 0.388))  # each eye's middle on the face (Tripo's violet)
EYE_R = 0.014
LIFT = 1.25  # the eyes' own paint, brightened
LIP = 0.503  # the closed mouth's line along the muzzle
TIP = -0.4  # the tail's tip behind this z: Tripo's white, painted black


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    raw = np.zeros(p.shape)
    raw[m] = body.colour(p[m])
    lum = tp.luma(raw)
    tone = BLACK * (lum / tp.luma(BLACK))[..., None]
    col = raw + (tone - raw) * PULL
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    back = tp.ramp(0.43, 0.49, y) * tp.ramp(-0.22, -0.15, z) * tp.ramp(0.3, 0.2, z) * tp.ramp(0.08, 0.03, np.abs(x))
    col = col + (SHEEN * (0.8 + 0.6 * tp.ramp(0.0, 0.12, lum))[..., None] - col) * (0.55 * back)[..., None]
    tip = tp.ramp(TIP + 0.012, TIP - 0.008, z) * (y < 0.25)
    col = col + (BLACK * 0.9 - col) * tip[..., None]
    lip = tp.ramp(0.009, 0.003, np.abs(y - LIP)) * tp.ramp(0.36, 0.38, z) * tp.ramp(0.035, 0.022, np.abs(x))
    col = col + (MOUTH - col) * (0.85 * lip)[..., None]
    col *= (0.82 + 0.22 * surf.ao)[..., None]
    for c in EYES:
        d = np.linalg.norm(p - np.asarray(c), axis=-1)
        ball = tp.ramp(EYE_R * 1.1, EYE_R * 0.85, d) * (p[..., 2] > c[2] - 0.012)
        col = col + (np.clip(raw * LIFT, 0, 1) - col) * ball[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
