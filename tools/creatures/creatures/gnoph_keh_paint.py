"""
What is painted of the Gnoph-keh (docs/creature_models/gnoph_keh.md): nothing. "The hairy myth-thing of the Greenland ice" wears the generator's own picture
from its horn's point to its claws, thick matted hoar-grey fur, the dark frost-cracked skin of the hands, the feet and the open breast, the stained muzzle;
its horn and its middle limbs, made of that body's own (gnoph_keh_body.py), keep their places on it. This page is that picture read off onto the undressed
model, which wear.py takes off again. No glow anywhere.
"""

from __future__ import annotations

import numpy as np

import gnoph_keh_body as made_by
import wear_sheet


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    body.tex = wear_sheet.original('gnoph_keh')
    col = np.zeros(surf.pos.shape)
    col[surf.mask] = body.colour(surf.pos[surf.mask])
    return np.clip(col, 0, 1), np.zeros(surf.mask.shape)
