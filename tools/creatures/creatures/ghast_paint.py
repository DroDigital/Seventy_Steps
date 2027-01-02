"""
The ghast's page (docs/creature_models/ghast.md): the texture Tripo AI painted on the body it made, found again on the baked mesh and
carried where the tale and the sheet have it: a pale thing whose face is "curiously human", the eyes "yellowish-red", and "hard pointed
hooves". The hide is swung to two near greys, a little warmer on the hind legs (the sheet), and the light Tripo baked onto the crown and
the shoulders drawn in, so the face stays the palest of it; the forehooves and the long hind hooves keep Tripo's dark and are given a
horn's brown; the eyes are Tripo's dark red lifted to a yellowish red; the inside of the mouth's line a dull red. No eye light (the
sheet): the glow is nothing.

Since 2026-12-28 it wears the generator's own picture (mends/ghast.py), and of this page nothing is seen: it is only what build.py lays
on the undressed model, and wear.py takes off again. The light its eyes have had since 2027-01-01 is the game's (src/data/eyeLights.ts,
docs/EYES.md).
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

GREY = np.array([0x9c, 0x98, 0x92]) / 255  # the hide
WARM = np.array([0xa6, 0x98, 0x88]) / 255  # the hind legs' warmer grey
HORN = np.array([0x33, 0x2a, 0x22]) / 255  # the hooves' dark horn
GUM = np.array([0x4e, 0x22, 0x20]) / 255  # inside the mouth: a dull dark red
EYE = np.array([0xc8, 0x6a, 0x2a]) / 255  # the eyes' yellowish red
PULL = 0.6  # how far each hue of the hide goes to its grey
KNEE = 0.5  # the hide's lumas above this are drawn in (the baked light on the crown)
SOFT = 0.35
DARK = 0.16  # Tripo's dark below this luma, on a hoof: horn
EYES = ((0.044, 1.11, 0.093), (-0.044, 1.11, 0.093))
EYE_R = 0.014
MOUTH_Y = 1.038


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    raw = np.zeros(p.shape)
    raw[m] = body.colour(p[m])
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    lum = tp.luma(raw)
    legs = tp.ramp(0.56, 0.46, y) * tp.ramp(0.03, 0.08, np.abs(x))  # below the crotch, beside the middle
    grey = GREY + (WARM - GREY) * legs[..., None]
    tone = grey * (lum / np.maximum(tp.luma(grey), 1e-6))[..., None]
    col = raw + (tone - raw) * PULL
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    hoof = (tp.ramp(0.09, 0.05, y) * tp.ramp(0.08, 0.12, np.abs(x))  # the long hind hooves
            + tp.ramp(0.11, 0.15, z) * tp.ramp(0.8, 0.77, y) * tp.ramp(0.6, 0.64, y) * tp.ramp(0.03, 0.05, np.abs(x)))  # the forehooves
    horn = np.clip(hoof, 0, 1) * tp.ramp(DARK + 0.06, DARK, tp.luma(raw))
    col = col + (HORN * (0.6 + 1.6 * tp.luma(raw))[..., None] - col) * horn[..., None]
    gum = tp.ramp(0.005, 0.0015, np.abs(y - MOUTH_Y)) * tp.ramp(0.09, 0.1, z) * tp.ramp(0.122, 0.114, z) * tp.ramp(0.05, 0.035, np.abs(x))  # (behind the lips)
    col = col + (GUM * (0.7 + 0.6 * tp.ramp(0.0, 0.3, lum))[..., None] - col) * (0.85 * gum)[..., None]
    col *= (0.8 + 0.25 * surf.ao)[..., None]
    for c in EYES:
        d = np.linalg.norm(p - np.asarray(c), axis=-1)
        ball = tp.ramp(EYE_R * 1.1, EYE_R * 0.85, d) * (p[..., 2] > c[2] - 0.004)
        lit = EYE * (0.55 + 1.2 * tp.luma(raw))[..., None]
        col = col + (np.clip(lit, 0, 1) - col) * ball[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
