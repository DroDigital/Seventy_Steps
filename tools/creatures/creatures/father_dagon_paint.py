"""
Father Dagon's page (docs/creature_models/father_dagon.md): the texture Tripo AI painted on the body it made from the tale's words (green
scales on the "gigantic scaly arms" and down the legs, a bald, bruised, pallid head, the belly sagging and blotched), found again on the
baked mesh and brought to his kin's colours with Mother Hydra's (tripo_paint.py: "a greyish-green", the hues swung to it and held dull),
but for the mouth's pink inside the "shockingly wide and flabby lips". The eyes, "glassy, bulging", are painted pale over Tripo's yellow,
with a wet light on each that keeps a little light of its own (a glassy eye catches the lantern's; invented, fitting: the sheet).
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

GLASS = np.array([0.74, 0.74, 0.62])  # "glassy, bulging eyes": pale, a little yellow, as Tripo painted them
PUPIL = np.array([0.08, 0.08, 0.07])
EYE_R = 0.15  # each ball's size (m)


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    col = np.zeros(surf.pos.shape)
    m = surf.mask
    col[m] = body.colour(surf.pos[m])
    mouth = np.array(mod.ANCHORS['mouth'][1])
    keep = tp.reds(col) * tp.ramp(0.7, 0.35, np.linalg.norm(surf.pos - mouth, axis=-1))
    col = tp.kin(col, 0.75, 0.045, keep)
    col *= (0.78 + 0.3 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    centres = [np.array(mod.ANCHORS[k][1]) - [0.0, 0.0, EYE_R] for k in ('eyeL', 'eyeR')]
    col, glow = tp.eyes(col, glow, surf, centres, EYE_R, GLASS, PUPIL, look=(0.0, -0.1, 1.0), shine=0.45)
    return np.clip(col, 0, 1) * m[..., None], glow * m
