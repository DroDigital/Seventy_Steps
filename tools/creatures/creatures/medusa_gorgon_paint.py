"""
The Gorgon's page (docs/creature_models/medusa_gorgon.md): the texture Tripo AI painted on the body it made from the sheet's words (the
high-collared charcoal-black gown, the laced boots, the pale face with dark lips, the hair drawn tight), found again on the baked mesh,
and by hand what the tale asks and must read at the game's distance:

- her skin "a deep olive—like old ivory": the pale skin Tripo painted drawn toward old ivory with olive in it, its lightness kept;
- "her eyes were large and very dark": each eye laid again larger than Tripo's, near black, a cold wet glint at its top (no glow of its
  own: the tale's eyes, not the frames' white light), the lids about them shadowed so they read as two dark pits from afar;
- her dark lips and her dark nails ("claws out like a leopard's") kept dark;
- the hair on her scalp and the ten ropes jet black ("jet black hair"; "oily inkiness"), the ropes crinkled and lit with an oily sheen
  along them ("half-oily, half-crinkly"), their knotted ends a shade duller so the swelling reads.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import medusa_gorgon_hair as hair

IVORY = np.array([0.80, 0.74, 0.60])  # old ivory with olive in it: the hue her skin is drawn toward (its lightness its own)
INK = np.array([0.045, 0.043, 0.052])  # the hair: jet black, a breath of blue
SHEEN = np.array([0.30, 0.31, 0.34])  # its oily light
EYE = np.array([0.035, 0.028, 0.03])  # large and very dark
LIP = np.array([0.20, 0.09, 0.09])
EYE_R = (0.017, 0.0115)  # each eye laid again across and high (m): larger than Tripo's, so it reads
DRESS = 0.15  # the gown's luma at most: charcoal black


def _skin(col, lum, p, sk, surf):
    """Where her skin is: the face and the throat above the collar, the hands; pale, and on those bones."""
    bone = np.array(sk.names)[surf.bone]
    face = np.isin(bone, ['head', 'jaw', 'neck']) & (p[..., 2] > -0.02) & (p[..., 1] < 1.71)
    hands = np.char.startswith(bone, 'hand') | np.char.startswith(bone, 'f1') | np.char.startswith(bone, 'f2') | np.char.startswith(bone, 'th')
    return (face | hands) & (lum > 0.3)


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col = np.zeros(p.shape)
    col[m] = body.colour(p[m])
    lum = tp.luma(col)
    flesh = m & _skin(col, lum, p, sk, surf)
    warm = IVORY / tp.luma(IVORY) * lum[..., None]
    col = np.where(flesh[..., None], col + (warm - col) * 0.65, col)
    rope = m & (surf.tri >= len(surf.lod['tris']) - hair.TRIS)
    bone = np.array(sk.names)[surf.bone]
    cloth = m & ~flesh & ~rope & ~np.isin(bone, ['head', 'jaw'])
    col = np.where((cloth & (lum > DRESS))[..., None], col * (DRESS / np.maximum(lum, 1e-6))[..., None] * 0.6 + col * 0.4 * (DRESS / np.maximum(lum, 1e-6))[..., None], col)
    scalp = m & np.isin(bone, ['head']) & ((p[..., 2] < -0.0) | (p[..., 1] > 1.7)) & ~rope
    col = np.where(scalp[..., None], INK * (0.8 + 0.6 * tp.luma(col) / 0.2)[..., None].clip(0.8, 1.6), col)
    col *= (0.78 + 0.26 * surf.ao)[..., None]
    for name in ('eyeL', 'eyeR'):  # the large very dark eyes: the ball laid again, the lids shadowed about it
        c = np.array(mod.ANCHORS[name][1])
        d = np.sqrt(((p[..., 0] - c[0]) / EYE_R[0]) ** 2 + ((p[..., 1] - c[1]) / EYE_R[1]) ** 2)
        front = m & (p[..., 2] > c[2] - 0.03)
        col = np.where((front & (d < 1.9))[..., None], col * (0.45 + 0.55 * tp.ramp(1.0, 1.9, d))[..., None], col)
        col = np.where((front & (d < 1.0))[..., None], EYE, col)
        wet = front & (np.hypot((p[..., 0] - c[0] - 0.004) / 0.004, (p[..., 1] - c[1] - 0.004) / 0.003) < 1.0)
        col = np.where(wet[..., None], np.array([0.5, 0.52, 0.55]), col)
    mouth = m & (np.abs(p[..., 0]) < 0.024) & (np.abs(p[..., 1] - 1.553) < 0.008) & (p[..., 2] > 0.08)
    col = np.where(mouth[..., None], col + (LIP - col) * 0.75, col)
    nails = m & np.isin(bone, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']) & (tp.luma(col) < 0.25)
    col = np.where(nails[..., None], col * 0.5, col)
    if rope.any():  # the ropes: ink, crinkled, an oily sheen along their upper sides; the knots duller
        n = surf.nrm
        crinkle = 0.75 + 0.5 * kit.noise(90.0, seed=7)
        sheen = tp.ramp(0.2, 0.9, n[..., 1] * 0.5 + np.abs(n[..., 0]) * 0.6) * (0.35 + 0.65 * kit.noise(40.0, seed=11))
        ink = INK * crinkle[..., None] + (SHEEN - INK) * (0.55 * sheen)[..., None]
        col = np.where(rope[..., None], ink, col)
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
