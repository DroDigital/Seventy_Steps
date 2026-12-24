"""
The K'n-yan Dweller's page (docs/creature_models/kn_yan_dweller.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as it was
made (tripo_page.py; the author, 2026-12-24): the blue-black robe with its woven pattern, its narrow gold edging, the gold fillet on the black hair, the
bare hands and face. The light painted into it is evened, and its three stuffs are each held at a brightness of their own, the cloth, the gold and the flesh,
so none sinks and none burns. The sheet asks two things more: the cloth a little lighter at the sleeves, so the eyes-to-brow gesture reads against it in the
blue light, and the sharpest gilt for the sword's guard; the sword is made in code and painted here, its blade a dull steel, its grip dark leather.
"""

from __future__ import annotations

import numpy as np

import kn_yan_dweller_sword as sword
import tripo_page as page
import tripo_paint as tp

CLOTH = 0.095  # the blue-black robe's middle brightness: its pattern still told
GOLD = 0.27  # the edging's and the fillet's
FLESH = 0.27  # the face's, the hands' and the feet's
SLEEVE = 1.25  # the sleeves' light to the rest's
GILT = np.array([0.62, 0.48, 0.20])  # the guard and the pommel
STEEL = np.array([0.36, 0.37, 0.39])
GRIP = np.array([0x2e, 0x22, 0x1a]) / 255


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]
    held = m & (bone == 'sword')
    own = m & ~held

    def find(q, n):
        return body.colour(q)
    col, raw = page.worn(surf, find, CLOTH, share=0.4, knee=1.8, top=3.0, where=own)
    lum = tp.luma(raw)
    bare = np.isin(bone, ['head', 'jaw', 'neck', 'handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR', 'footL', 'footR', 'toeL', 'toeR'])
    bright = own * tp.ramp(0.14, 0.24, lum) * tp.ramp(0.04, 0.1, raw[..., 0] - raw[..., 2])  # what is neither cloth nor hair
    yellow = tp.ramp(0.55, 0.75, (raw[..., 1] - raw[..., 2]) / np.maximum(raw[..., 0] - raw[..., 2], 0.02))  # (a gold's green lies near its red, a skin's does not)
    flesh_on, gold_on = bright * bare * (1.0 - yellow), bright * np.where(bare, yellow, 1.0)
    fore = own & np.isin(bone, ['foreL', 'foreR'])
    col = np.where(fore[..., None], col * SLEEVE, col)
    for on, middle in ((gold_on, GOLD), (flesh_on, FLESH)):
        if (on > 0.05).any():
            c, _ = page.worn(surf, find, middle, reach=0.06, share=0.4, knee=1.3, top=1.75, where=on > 0.05)
            col = page.mixed(col, c, on)
    what = sword.part(p)
    for k, tone in ((0, GRIP), (1, GILT), (2, STEEL)):
        col = np.where((held & (what == k))[..., None], tone, col)
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
