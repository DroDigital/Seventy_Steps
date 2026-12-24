"""
The Martense degenerate's page (docs/creature_models/martense_degenerate.md): the texture Tripo AI painted on the body it made from the sheet's words
("a filthy whitish gorilla thing with sharp yellow fangs and matted fur"), worn as it was made (tripo_page.py; the author, 2026-12-24): the dirty
whitish fur in tufts over raw, scabby skin, the red snarling face, the yellow fangs. The light painted into it is evened and its highlights are held:
by the lantern it stood clean white, and the tale's is filthy. Laid over it, for the tale's sake: burrow earth low on its limbs and in the folds, thin
("smeared with dark burrow earth", its prompt), and its eyes small at their anchors, so the collapse never loses them: "One eye was blue, the other
brown. They were the dissimilar Martense eyes of the old legends" (Tripo painted the blue in its right eye and the brown in its left).
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.29  # a whitish fur, filthy
EARTH = np.array([0x3a, 0x2f, 0x23]) / 255  # dark burrow-loam
BLUE = np.array([0x5f, 0x8f, 0xb4]) / 255  # "One eye was blue"
BROWN = np.array([0x4a, 0x2c, 0x16]) / 255  # "the other brown"
DARK = np.array([0x12, 0x0e, 0x0a]) / 255
IRIS = 0.011  # each eye's colour laid again at its anchor (m): two texels and more at the head's density


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col, _ = page.worn(surf, lambda q, n: body.colour(q), MIDDLE, share=0.45, knee=1.25, top=1.75)
    low = tp.ramp(0.45, 0.08, p[..., 1])  # the hands, the feet and the shins, caked with the burrow
    fold = tp.ramp(0.7, 0.35, surf.ao)
    col = page.mixed(col, EARTH, (0.45 * low + 0.25 * fold) * (0.5 + 0.5 * kit.noise(6.0, seed=31)))
    col *= page.shade(surf)
    for name, iris in (('eyeR', BLUE), ('eyeL', BROWN)):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[name][1]), axis=-1)
        col = np.where((m & (r < IRIS * 1.7))[..., None], page.mixed(col, DARK, 0.5 * tp.ramp(IRIS * 1.7, IRIS, r)), col)
        col = np.where((m & (r < IRIS))[..., None], iris, col)
        col = np.where((m & (r < IRIS * 0.35))[..., None], DARK, col)  # the pupil
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
