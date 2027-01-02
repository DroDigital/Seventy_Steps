"""
The Beast in the Cave's page (docs/creature_models/beast_in_the_cave.md): the texture Tripo AI painted on the body it made from the
sheet's words ("snow-white skin ... long white hair falling over the shoulders ... deep black eyes"), found again on the baked mesh.
Tripo's baked highlights are drawn in, so the white reads by lantern and not as a lamp; the sheet's two whites are parted, the hair a
cold blue-white and the skin a warmer one, with a shadow under the locks where they lie on the shoulders; the eyes are kept black
and without iris; the wrap at the hips is left as Tripo made it, matte.

Since 2026-12-28 it wears the generator's own picture (mends/beast_in_the_cave.py), highlights and all, and of this page nothing is
seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

KNEE = 0.62  # Tripo baked its own light into the skin: lumas above this are drawn in
SOFT = 0.45  # the share of each luma above the knee that is kept
SKIN = np.array([0xd9, 0xcf, 0xc4]) / 255  # the warmer white of the skin
HAIR = np.array([0xd6, 0xda, 0xe0]) / 255  # the cold white of the hair
EYE = np.array([0x0a, 0x08, 0x08]) / 255


def _hair(p, J):
    """The hair's share: on the skull above the brow and behind the face, and falling from it over the shoulders and the upper back."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    skull = tp.ramp(1.55, 1.6, y) * tp.ramp(0.36, 0.3, z)
    behind = tp.ramp(1.1, 1.2, y) * tp.ramp(0.14, 0.04, z) * tp.ramp(1.62, 1.56, y + 0.0 * x)
    neck = np.linalg.norm((p - np.array(J['neck'])) * [1.0, 1.0, 1.4], axis=-1)
    falls = tp.ramp(0.26, 0.16, neck) * tp.ramp(0.18, 0.1, z)
    return np.clip(np.maximum(np.maximum(skull, behind * tp.ramp(0.3, 0.22, np.abs(x))), falls), 0.0, 1.0)


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    col = col * (np.where(lum > KNEE, KNEE + (lum - KNEE) * SOFT, lum) / np.maximum(lum, 1e-6))[..., None]
    pale = (tp.luma(col) > 0.42)[..., None]  # (the wrap and the shadows kept as made)
    hair = _hair(p, mod.J)[..., None]
    tone = SKIN + (HAIR - SKIN) * hair
    col = np.where(pale, col + (tone * (tp.luma(col) / np.maximum(tp.luma(tone), 1e-6))[..., None] - col) * 0.5, col)
    sh = np.array(mod.J['shoulder'])
    for s in (1.0, -1.0):  # the shadow under the locks where they lie on each shoulder
        r = np.linalg.norm(p - sh * [s, 1.0, 1.0] - [0.0, 0.06, 0.0], axis=-1)
        col = col * (1.0 - 0.16 * tp.ramp(0.12, 0.04, r) * (1.0 - hair[..., 0]))[..., None]
    for anchor in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[anchor][1])
        r = np.linalg.norm((p - e) * [1.0, 1.3, 0.8], axis=-1)
        col = col + (EYE - col) * tp.ramp(0.028, 0.016, r)[..., None]
    col *= (0.82 + 0.24 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
