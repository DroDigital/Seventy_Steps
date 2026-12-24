"""
The priest's page (docs/creature_models/dagon_priest.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): the heavy grey-brown robe with its folds and its dark stole (the frames' sea-green, laid over it before, is off
it), the scales of the snout and of the webbed paws, the chased gold of the tiara. The light painted into it is evened. Put right for the tale's sake: its
skin was a frog's yellow green and goes most of the way to its kin's as the Deep One now wears it ("their predominant colour was a greyish-green"); the
tiara, near white where Tripo lit it, is held and goes part of the way to a pale gold ("predominantly gold, though a weird lighter lustrousness hinted
at some strange alloy"); the face keeps the tiara's shadow as Tripo painted it ("indeterminate"), lightened a little so that it does not sink; and the
bulging eyes are filmed with no pupil and a wet light, as the kin's are (invented, fitting: the sheet).
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

ROBE = 0.17  # the robe's middle brightness
SKIN = 0.30  # the skin's: the Deep One's, a little over, for the shadow it stands in
GOLD = 0.33  # the tiara's: the brightest thing about it, and no lamp
PALE_GOLD = np.array([0.84, 0.62, 0.28])
GILT = 0.7  # how far Tripo's near-white goes to it
KIN = 0.9  # how far its skin goes to the kin's greyish green
GLASS = np.array([0.42, 0.45, 0.40])  # filmed, as the Deep One's: no pupil
EYE_R = 0.034


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m, y = surf.mask, surf.pos[..., 1]
    tiara = m & (surf.bone == sk.index('tiara'))

    def find(p, n):
        return body.colour(p)
    col, raw = page.worn(surf, find, ROBE, share=0.55, knee=1.5, top=2.2)
    green = m * ~tiara * tp.ramp(0.0, 0.02, raw[..., 1] - np.maximum(raw[..., 0], raw[..., 2]))  # the frog-green skin: the snout and the paws
    skin, _ = page.worn(surf, find, SKIN, reach=0.08, share=0.7, knee=1.35, top=1.7, where=green > 0.05)
    face = green * tp.ramp(1.36, 1.42, y) * tp.ramp(1.64, 1.6, y)
    col = page.mixed(col, page.toward(skin, tp.HIDE, KIN) * (1.0 + 0.3 * face)[..., None], green)
    if tiara.any():
        gold, _ = page.worn(surf, find, GOLD, reach=0.12, share=0.6, knee=1.2, top=1.6, where=tiara)
        col = np.where(tiara[..., None], page.toward(gold, PALE_GOLD, GILT), col)
    col *= page.shade(surf)
    centres = [np.array(mod.ANCHORS[k][1]) - [0.0, 0.0, EYE_R] for k in ('eyeL', 'eyeR')]
    col, glow = tp.eyes(col, np.zeros(m.shape), surf, centres, EYE_R, GLASS, None, shine=0.35)
    return np.clip(col, 0, 1) * m[..., None], glow * m
