"""
Mother Hydra's page (docs/creature_models/mother_hydra.md): the texture Tripo AI painted on the body it made from the tale's words (a
hide crusted with sea growth, "white bellies", the red frills of the gills, the mouth's red inside), found again on the baked mesh and
brought to her kin's colours with Father Dagon's (tripo_paint.py: "their predominant colour was a greyish-green, though they had white
bellies"; Tripo painted her back a slate blue), but for the reds of the gills and the mouth. The eyes, "prodigious bulging eyes that never
closed", stay the pale lidless balls Tripo painted, a wet light on each that keeps a little light of its own (invented, fitting: the
sheet).
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

GLASS = np.array([0.8, 0.82, 0.8])  # the balls: pale, no pupil painted on them (Tripo's have none: dead eyes)
EYE_R = 0.27  # each ball's size (m): prodigious


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    col = np.zeros(surf.pos.shape)
    m = surf.mask
    col[m] = body.colour(surf.pos[m])
    keep = tp.reds(col) * tp.ramp(6.2, 6.6, surf.pos[..., 1])  # the gills' frills and the mouth (none of her lower hide is red)
    col = tp.kin(col, 0.75, 0.045, keep)
    col *= (0.78 + 0.3 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    centres = [np.array(mod.ANCHORS[k][1]) - [0.0, 0.0, EYE_R] for k in ('eyeL', 'eyeR')]
    col, glow = tp.eyes(col, glow, surf, centres, EYE_R, GLASS, None, shine=0.45)
    return np.clip(col, 0, 1) * m[..., None], glow * m
