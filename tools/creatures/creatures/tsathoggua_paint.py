"""
Tsathoggua's page (docs/creature_models/tsathoggua.md: "Black-brown skin with a short dark nap over shoulders and back"; "separate close
brown-black fur on the back from smoother throat folds and the damp inside of the mouth"): the texture Tripo AI painted on the body it
made, found again on the baked mesh (the bat ears' from their own: tsathoggua_ears.py), its grey drawn toward a black-brown, the paler throat and belly kept a little lighter than the
furred back; the mouth's lining (the faces tsathoggua_body cut) a dark wet red-brown, and the tongue darker red
(tsathoggua_tongue.py). Tripo's baked highlights are drawn in. No glow: the eyes stay the dull pale Tripo gave them.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

KNEE = 0.42  # Tripo baked its own light into the hide: lumas above this are drawn in
SOFT = 0.45
HIDE = np.array([0x2a, 0x22, 0x1c]) / 255  # the black-brown the hide is drawn toward (its luma kept)
LINING = np.array([0x3a, 0x1a, 0x18]) / 255  # the damp inside of the mouth


def paint(surf, kit, skin, mod, sk):
    import tsathoggua_body as made_by
    import tsathoggua_ears as ears
    import tsathoggua_tongue as tongue
    body = made_by.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    flat = p[m]
    side = ears.which(flat)
    got = col[m]
    for s in (1.0, -1.0):
        on = side == s
        if on.any():
            got[on] = ears.made().colour(ears.own(flat[on], s))
    col[m] = got
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    lum = tp.luma(col)
    toned = (0.35 + 0.75 * lum)[..., None] * HIDE / max(float(tp.luma(HIDE)), 1e-6) * 0.42
    smooth = tp.ramp(0.3, 0.45, lum)  # the throat folds and the belly: a little paler than the fur
    col = col + (toned - col) * (0.85 - 0.25 * smooth)[..., None]
    inside = np.zeros(m.shape)
    inside[m] = tp.ramp(0.035, 0.01, made_by.mouth_cut(flat.reshape(-1, 3)))
    col = col + (LINING * (0.8 + 0.4 * tp.ramp(2.6, 3.0, p[..., 1]))[..., None] - col) * inside[..., None]
    own = np.isin(surf.bone, [sk.index(n) for n in tongue.NAMES])
    col = np.where((m & own)[..., None], np.array(tongue.RED) / 255, col)
    col *= (0.82 + 0.24 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
