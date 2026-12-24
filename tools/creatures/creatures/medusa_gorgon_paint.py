"""
The Gorgon's page (docs/creature_models/medusa_gorgon.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): the worn charcoal of the high-collared gown, the laced boots, the pale face with its dark lips, the hair drawn
tight. The light painted into it is evened and its highlights are held: by the lantern her face and hands burned white. Her skin goes most of the way to
the tale's "deep olive—like old ivory", for Tripo's is a cold pink. The ten ropes are made in code and have no texture of Tripo's: jet black as the
scalp they grow from ("jet black hair"; "oily inkiness"), crinkled and lit with an oily sheen along them ("half-oily, half-crinkly"). Painted still, for
they must read at the game's distance: "her eyes were large and very dark", each laid again larger than Tripo's, near black, a cold wet glint at its top
(no glow of its own: the tale's eyes, not the frames' white light), the lids about them shadowed; her lips and her nails ("claws out like a leopard's")
kept dark.
"""

from __future__ import annotations

import numpy as np

import medusa_gorgon_hair as hair
import tripo_page as page
import tripo_paint as tp

GOWN = 0.085  # the gown's middle brightness: charcoal black
SKIN = 0.33  # her skin's: a pale face in the dark, and not a lamp by the lantern
IVORY = np.array([0.80, 0.735, 0.58])  # old ivory with olive in it: the hue her skin is drawn toward (its lightness its own)
INK = np.array([0.045, 0.043, 0.052])  # the hair: jet black, a breath of blue
SHEEN = np.array([0.30, 0.31, 0.34])  # its oily light
EYE = np.array([0.035, 0.028, 0.03])  # large and very dark
LIP = np.array([0.20, 0.09, 0.09])
EYE_R = (0.017, 0.0115)  # each eye laid again across and high (m): larger than Tripo's, so it reads


def _skin(lum, p, sk, surf):
    """Where her skin is: the face and the throat above the collar, the hands; pale, and on those bones."""
    bone = np.array(sk.names)[surf.bone]
    face = np.isin(bone, ['head', 'jaw', 'neck']) & (p[..., 2] > -0.02) & (p[..., 1] < 1.71)
    hands = np.char.startswith(bone, 'hand') | np.char.startswith(bone, 'f1') | np.char.startswith(bone, 'f2') | np.char.startswith(bone, 'th')
    return (face | hands) & (lum > 0.3)


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    raw = np.zeros(p.shape)
    raw[m] = body.colour(p[m])
    rope = m & (surf.tri >= len(surf.lod['tris']) - hair.TRIS)
    flesh = m & ~rope & _skin(tp.luma(raw), p, sk, surf)
    bone = np.array(sk.names)[surf.bone]
    find = lambda q, n: body.colour(q)  # noqa: E731
    col = page.worn(surf, find, GOWN, share=0.5, knee=1.5, top=2.2, where=m & ~flesh & ~rope)[0]
    col += page.toward(page.worn(surf, find, SKIN, reach=0.08, share=0.4, knee=1.2, top=1.45, where=flesh)[0], IVORY, 0.7)
    scalp = m & (bone == 'head') & ((p[..., 2] < 0.0) | (p[..., 1] > 1.7)) & ~rope
    col = np.where(scalp[..., None], page.toward(col, INK, 0.7) * (tp.luma(INK) / GOWN), col)  # (Tripo's own drawn hair, as dark as the ropes)
    col *= page.shade(surf)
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
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
