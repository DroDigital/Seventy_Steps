"""
The reanimated corpse's page (docs/creature_models/reanimated_corpse.md): the body is Halsey's, brought back when "it wasn't quite fresh enough"
("Herbert West—Reanimator", II). The texture Tripo AI painted on the body it made from the sheet's words, worn as it was made (tripo_page.py; the
author, 2026-12-24): the staring yellowed eyes, the blood about the mouth, down the chin and on the hands, the grey smock torn down its front and
soaked, the dressing on the left arm, the dark trousers, the bare dirty feet. The light painted into it is evened and its highlights are held: Tripo's
skin is near white, and by the moon it glowed. Put right for the tale's sake: the skin goes most of the way to a cold dead white ("it was white"; the
sheet: "never pink"), for by the lantern Tripo's read pink and lilac. Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.155  # the page's middle brightness: the grey smock and the trousers; the dead white skin stands at the top of it
DEAD = np.array([0xb0, 0xac, 0xa4]) / 255  # the sheet's dead white
LIVID = 0.75  # how far the skin goes to it


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    col, raw = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, reach=0.2, share=0.35, knee=1.7, top=2.5)
    blood = tp.ramp(0.18, 0.40, (raw[..., 0] - raw[..., 1]) / np.maximum(raw[..., 0], 1e-3))
    pale = tp.ramp(0.32, 0.5, tp.luma(raw)) * (1.0 - blood)  # (its light skin alone: the blood keeps its red, the cloth is darker)
    col = page.toward(col, DEAD, LIVID * pale) * page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
