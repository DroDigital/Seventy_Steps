"""
Dr Muñoz's page (docs/creature_models/dr_munoz.md): the texture Tripo AI painted on the body it made from the tale's words, worn as it was made
(tripo_page.py; the author, 2026-12-24): the grey worsted of his "somewhat formal dress of perfect cut and fit" with its weave, the darker waistcoat, the
white collar and cuffs, the black tie and shoes, the "short iron-grey full beard", the dark glass before his eyes. The light painted into it is evened,
and his flesh and his hair are held apart from the cloth, each at a brightness of its own. Put right for the tale's sake: Tripo painted his face lilac and his
hands violet, and both go most of the way to a corpse's grey, a breath of mauve left in its darks ("his lividly inclined complexion": grey-mauve,
never violet). Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

SUIT = 0.22  # the worsted's middle brightness
FLESH = 0.42  # the face's and the hands': pale beside it
HAIR = 0.34  # the hair's and the beard's iron grey
SKIN = np.array([0xb8, 0xae, 0xa4]) / 255  # pale, a corpse's held by the cold (the sheet)
LIVID = np.array([0x8a, 0x85, 0x8a]) / 255  # livid in the hollows and at the ends
CAST = 0.9  # how far Tripo's lilac and violet go to them


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    bone = np.array(sk.names)[surf.bone]

    def find(p, n):
        return body.colour(p)
    col, raw = page.worn(surf, find, SUIT, share=0.6, knee=1.6, top=2.4)
    bare = m & np.isin(bone, ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR', 'foreL', 'foreR'])
    mauve = bare * tp.ramp(0.008, 0.03, (raw[..., 0] + raw[..., 2]) / 2 - raw[..., 1])  # what Tripo painted as flesh: red and blue over green
    flesh, _ = page.worn(surf, find, FLESH, reach=0.05, share=0.4, knee=1.15, top=1.45, where=mauve > 0.1)
    hair = bare * np.isin(bone, ['head', 'jaw']) * tp.ramp(0.22, 0.34, tp.luma(raw)) * (1.0 - mauve)  # (not the dark glass)
    grey, _ = page.worn(surf, find, HAIR, reach=0.05, share=0.5, knee=1.2, top=1.6, where=hair > 0.05)
    col = page.mixed(col, grey, hair)
    pale = tp.ramp(0.7, 1.1, tp.luma(flesh) / FLESH)[..., None]
    flesh = page.toward(flesh, SKIN, CAST) * pale + page.toward(flesh, LIVID, CAST) * (1.0 - pale)
    col = page.mixed(col, flesh, mauve) * page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
