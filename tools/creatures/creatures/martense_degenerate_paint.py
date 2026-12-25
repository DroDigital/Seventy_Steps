"""
The Martense degenerate's page (docs/creature_models/martense_degenerate.md): the texture Tripo AI painted on the body it made from the
sheet's words ("a filthy whitish gorilla thing with sharp yellow fangs and matted fur"), found again on the baked mesh. The tale outweighs
the painted frames (their charcoal fur, their amber eyes), so its hue is not taken toward them: the fur stays a filthy off-white, drawn
a little toward burrow-earth in the folds and low on the limbs (`EARTH`), and Tripo's baked highlights are drawn in so that it does not
read clean white by the moon. Its eyes are laid again small at their anchors, so the collapse never loses them: "One eye was blue, the
other brown. They were the dissimilar Martense eyes of the old legends" (Tripo painted the blue in its right eye and the brown in its left).
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

EARTH = np.array([0x4a, 0x3c, 0x2c]) / 255  # dark burrow-loam: "smeared with dark burrow earth" (its prompt), where the body meets the ground
KNEE = 0.42  # Tripo baked its own light into the fur: lumas above this are drawn in
SOFT = 0.45  # the share of each luma above the knee that is kept
BLUE = np.array([0x5f, 0x8f, 0xb4]) / 255  # "One eye was blue"
BROWN = np.array([0x4a, 0x2c, 0x16]) / 255  # "the other brown"
DARK = np.array([0x12, 0x0e, 0x0a]) / 255
IRIS = 0.011  # each eye's colour laid again at its anchor (m): two texels and more at the head's density


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    low = tp.ramp(0.55, 0.12, p[..., 1])  # the hands and feet, and the shins, caked with the burrow
    fold = tp.ramp(0.75, 0.35, surf.ao)
    dirt = np.clip(0.55 * low + 0.35 * fold, 0.0, 0.75) * (0.6 + 0.4 * kit.noise(6.0, seed=31))
    col = col + (EARTH - col) * dirt[..., None]
    col *= (0.8 + 0.26 * surf.ao)[..., None]  # shade in the matted folds
    for name, iris in (('eyeR', BLUE), ('eyeL', BROWN)):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[name][1]), axis=-1)
        col = np.where((m & (r < IRIS * 1.7))[..., None], col + (DARK - col) * (0.5 * tp.ramp(IRIS * 1.7, IRIS, r))[..., None], col)
        col = np.where((m & (r < IRIS))[..., None], iris, col)
        col = np.where((m & (r < IRIS * 0.35))[..., None], DARK, col)  # the pupil
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
