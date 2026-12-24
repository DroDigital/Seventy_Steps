"""
The ghast's page (docs/creature_models/ghast.md): the texture Tripo AI painted on the body it made, worn as it was made (tripo_page.py; the author,
2026-12-24): the pale scabrous hide, thin over the ribs and the throat's cords, its blotches and veins, the black horn of the "hard pointed hooves" and of
the forefeet running up into the shins. The light painted into it is evened and its highlights are held (its crown and shoulders burned white by the moon).
Put right: the hide's pink goes a little toward a sickly grey ("scabrous and unwholesome"; the sheet: "two near greys"); Tripo's dark red eyes are lifted to
the tale's "yellowish-red"; the inside of the mouth's line is a dull red. No eye light (the sheet).
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.37  # the hide's middle brightness: pale, under what the moon burns out
HOOF = 0.09  # the black horn's
GREY = np.array([0x9e, 0x98, 0x8c]) / 255
SICK = 0.35  # how far the hide's pink goes to it
GUM = np.array([0x4e, 0x22, 0x20]) / 255  # inside the mouth
EYE = np.array([0xc8, 0x6a, 0x2a]) / 255  # the eyes' yellowish red
EYES = ((0.044, 1.11, 0.093), (-0.044, 1.11, 0.093))
EYE_R = 0.014
MOUTH_Y = 1.038
HOOVED = [f'{b}{s}' for s in 'LR' for b in ('hand', 'fore', 'foot', 'shin')]  # the bones the horn runs over


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    bone = np.array(sk.names)[surf.bone]
    m, p = surf.mask, surf.pos
    x, y, z = p[..., 0], p[..., 1], p[..., 2]

    def find(q, n):
        return body.colour(q)
    col, raw = page.worn(surf, find, MIDDLE, reach=0.2, share=0.6, knee=1.1, top=1.35)
    lum = tp.luma(raw)
    col = page.toward(col, GREY, SICK)
    horn = m * tp.ramp(0.36, 0.24, lum) * np.isin(bone, HOOVED)
    black, _ = page.worn(surf, find, HOOF, reach=0.08, share=0.3, knee=1.7, top=3.0, where=horn > 0.05)
    col = page.mixed(col, black, horn)
    gum = tp.ramp(0.005, 0.0015, np.abs(y - MOUTH_Y)) * tp.ramp(0.09, 0.1, z) * tp.ramp(0.122, 0.114, z) * tp.ramp(0.05, 0.035, np.abs(x))  # (behind the lips)
    col = page.mixed(col, GUM, 0.8 * gum) * page.shade(surf)
    for c in EYES:
        ball = tp.ramp(EYE_R * 1.1, EYE_R * 0.85, np.linalg.norm(p - np.asarray(c), axis=-1)) * (z > c[2] - 0.004)
        col = page.mixed(col, np.clip(EYE * (0.55 + 1.2 * lum)[..., None], 0, 1), ball)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
