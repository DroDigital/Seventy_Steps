"""
The night-gaunt's page (docs/creature_models/night_gaunt.md, "Page and paint"): the texture Tripo AI painted on the body it made, worn as it was made
(tripo_page.py; the author, 2026-12-24): its own cold blue-black, folds, ribs, horns, webs and the oily lights that slide along its limbs ("smooth, oily,
whale-like surfaces"). It is laid dark ("shocking and uncouth black"), its painted-in light evened, so that only the moon and the lantern light it. Put
right for the tale's sake: the webs keep a violet-black in their middles, where the light would come through them, and the blank where a face ought to
be is given no feature at all, the generator's included ("no faces at all ... but only a suggestive blankness where a face ought to be").

Since 2026-12-28 it wears the generator's own picture (mends/night_gaunt.py), where the blank of its face is made, and of this page nothing is seen: it
is only what build.py lays on the undressed model, and wear.py takes off again. The webs are blue-black, as they came.
"""

from __future__ import annotations

import numpy as np

import night_gaunt_body as made_by
import region_skin as rs
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.088  # black, but not so black that its own folds are lost by night
THIN = np.array([0.34, 0.20, 0.46])  # the hue where the light would come through a web


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m, pos = surf.mask, surf.pos
    names = np.array(sk.names)
    bone = names[np.clip(surf.bone, 0, len(names) - 1)]
    col, _ = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, reach=0.25, share=0.6, knee=1.8, top=3.2)
    face = (bone == 'head') & (pos[..., 2] > 0.36) & (pos[..., 1] < 1.82) & (pos[..., 1] > 1.56)  # the blank: no feature, Tripo's included
    if (m & face).any():
        col[face] = np.median(col[m & (bone == 'head') & ~face], 0)
    web = np.isin(bone, [f'web{s}{k}' for s in 'LR' for k in (1, 2, 3)] + ['wingL2', 'wingR2'])
    if web.any():
        thin = np.zeros(m.shape)
        for s, sx in (('L', 1.0), ('R', -1.0)):  # how far each texel of a web lies from its arm and fingers: the middles thinnest
            j = mod.J[s]
            lines = [(j['wroot'], j['welbow']), (j['welbow'], j['wwrist'])] + [(j['wwrist'], t) for t in j['webs']]
            side = web & (pos[..., 0] * sx > 0)
            thin[side] = tp.ramp(0.03, 0.2, np.min([rs.segment(pos[side], a, b) for a, b in lines], axis=0))
        col = page.toward(col, THIN, 0.6 * thin) * (1.0 + 0.5 * thin)[..., None]
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
