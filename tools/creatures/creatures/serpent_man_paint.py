"""
The standing serpent man's page (docs/creature_models/serpent_man.md): the texture Tripo AI painted on the body it made from the sheet's words
("close-set olive scales, pale throat and abdomen ... A short dark cloth wraps the hips"), worn as it was made (tripo_page.py; the author,
2026-12-24): the speckled scales, the plated throat and belly, the black claws, the grey wrap. The light painted into it is evened and its highlights
are held (by the lantern its throat and shins burned white). Put right: the scales go a little toward the frames' old olive, for Tripo's lean to sand;
the throat and the belly are left. The forked tongue is made in code (serpent_man_tongue.py): a dull red.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.20
OLIVE = np.array([0x6a, 0x6c, 0x3c]) / 255  # the old olive of the scales


def paint(surf, kit, skin, mod, sk):
    import serpent_man_tongue as tongue
    body = mod.made()
    m = surf.mask
    col, raw = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, reach=0.2, share=0.35, knee=1.4, top=1.9)
    pale = tp.ramp(0.36, 0.5, tp.luma(raw))  # the throat and the belly: kept
    wrap = tp.ramp(0.10, 0.03, raw.max(-1) - raw.min(-1))  # and the wrap, the one grey thing on it
    col = page.toward(col, OLIVE, 0.4 * (1.0 - pale) * (1.0 - wrap))
    col = np.where((m & (surf.bone == sk.index('tongue')))[..., None], np.array(tongue.RED) / 255, col)
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
