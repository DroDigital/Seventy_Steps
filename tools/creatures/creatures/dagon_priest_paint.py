"""
The priest's page (docs/creature_models/dagon_priest.md): the texture Tripo AI painted on the body it made from the sheet's words (the
dark robe, the tiara's pale gold, the frog-green skin of the snout and the webbed paws), found again on the baked mesh. Where its skin
shows it is brought to its kin's colours (tripo_paint.kin: the Deep Ones' "greyish-green", held dull), and the face under the tiara
darkened, as the tale saw it, "indeterminate" in the crypt's door; the bulging eyes filmed pale with no pupil, as the kin's are (invented,
fitting: the sheet). The robes take the frames' colours (the sprite's `sea` grey-green, its stole darker: decided 2026-12-07, point 14)
over Tripo's grey-brown, its folds kept; the tiara's near-white is brought to a pale gold.

Since 2026-12-28 he wears the generator's own picture (mends/dagon_priest.py): the robes a grey-brown, the skin its own green, the eyes
dark and wet. Of this page only the lead charm and its cord are seen, and a faint light in the eyes; the rest is only what build.py lays
on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

GLASS = np.array([0.66, 0.68, 0.64])  # filmed, as the kin's: no pupil
EYE_R = 0.034
SEA = np.array([0.322, 0.384, 0.365]) / 0.363  # the frames' `sea` palette's middle (render/palette.ts), as a tint of a texel's brightness


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    col = np.zeros(surf.pos.shape)
    m = surf.mask
    col[m] = body.colour(surf.pos[m])
    green = tp.ramp(0.005, 0.04, col[..., 1] - np.maximum(col[..., 0], col[..., 2]))  # the frog-green skin: the snout and the paws
    col = tp.kin(col, 0.8, 0.05, 1.0 - green)
    face = green * tp.ramp(1.36, 1.42, surf.pos[..., 1]) * tp.ramp(1.64, 1.6, surf.pos[..., 1])
    col *= (1.0 - 0.35 * face)[..., None]  # "indeterminate": the face under the tiara held in its shadow
    vest = m & (surf.bone != sk.index('tiara')) & (surf.bone != sk.index('charm'))
    toned = (col @ np.array([0.3, 0.59, 0.11]))[..., None] * SEA  # the frames' robe: Tripo's grey-brown, its folds and stole kept, in their dull sea grey-green
    w = (1.0 - green)[..., None]
    col[vest] = (col * (1.0 - w) + toned * w)[vest]
    tiara = m & (surf.bone == sk.index('tiara'))
    col[tiara] *= np.array([0.78, 0.64, 0.4])  # Tripo's near-white held to "predominantly gold", its "lighter lustrousness" kept in the relief
    col *= (0.8 + 0.28 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    centres = [np.array(mod.ANCHORS[k][1]) - [0.0, 0.0, EYE_R] for k in ('eyeL', 'eyeR')]
    col, glow = tp.eyes(col, glow, surf, centres, EYE_R, GLASS, None, shine=0.35)
    return np.clip(col, 0, 1) * m[..., None], glow * m
