"""
The cat from Saturn's page (docs/creature_models/cat_from_saturn.md): the texture Tripo AI painted on the body it made, worn as it was made (tripo_page.py;
the author, 2026-12-24): the short black fur with its cold blue lights, the violet eyes with their black slits. The light painted into it is evened, for it
lay on the back as on a grey cat's, and it is laid dark (the sheet: "black with a cold blue-black sheen"). Put right: the tail's
tip, which Tripo left white, is as black as the rest; the eyes keep Tripo's paint and more of its light than the fur does, so they are found by night; the
closed mouth's line is purple-dark. No eye light (the sheet: the stare keeps no light of its own).

Since 2026-12-28 it wears the generator's own picture (mends/cat_from_saturn.py), as light as it came, and of this page nothing is seen but a few single
triangles about the muzzle; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.095  # the fur's middle brightness: black, its lie and its blue lights still told
MOUTH = np.array([0x26, 0x16, 0x28]) / 255  # the mouth's inside
EYES = ((0.035, 0.548, 0.388), (-0.035, 0.548, 0.388))  # each eye's middle on the face (Tripo's violet)
EYE_R = 0.014
LIP = 0.503  # the closed mouth's line along the muzzle
TIP = -0.4  # the tail's tip behind this z


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m, p = surf.mask, surf.pos
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    col, raw = page.worn(surf, lambda q, n: body.colour(q), MIDDLE, reach=0.12, share=0.6, knee=1.5, top=2.4)
    tip = tp.ramp(TIP + 0.012, TIP - 0.008, z) * (y < 0.25)
    col = page.mixed(col, np.median(col[m], 0), tip)
    lip = tp.ramp(0.009, 0.003, np.abs(y - LIP)) * tp.ramp(0.36, 0.38, z) * tp.ramp(0.035, 0.022, np.abs(x))
    col = page.mixed(col, MOUTH, 0.5 * lip)
    col *= page.shade(surf)
    for c in EYES:
        ball = tp.ramp(EYE_R * 1.1, EYE_R * 0.85, np.linalg.norm(p - np.asarray(c), axis=-1)) * (z > c[2] - 0.012)
        col = page.mixed(col, raw, ball)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
