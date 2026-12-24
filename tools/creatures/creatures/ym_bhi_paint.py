"""
The Y'm-bhi's page (docs/creature_models/ym_bhi.md): the texture Tripo AI painted on the body it made from the sheet's words ("dull grey-pink skin ... A
ragged dark cloth wraps the waist"), worn as it was made (tripo_page.py; the author, 2026-12-24): the drawn, veined skin over its bones, the sunken
face, the stitched ring round the left forearm, the ragged cloth. The light painted into it is evened and its highlights are held. Put right by the
sheet's words: the skin goes part of the way to one dull grey-pink, for Tripo lit its front a warm pink and its back a violet; a warmer pink is carried
across the shoulders, so that their first movement catches the light; and the graft reads by the grey a little cooler on the hand's side of its seam.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.20
DEAD = np.array([0.50, 0.42, 0.41])  # "dull grey-pink"
PINK = np.array([0xa8, 0x7a, 0x74]) / 255  # the warmer pink over the shoulders
COOL = np.array([0x86, 0x84, 0x88]) / 255  # the grafted hand's grey, a shade cooler


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    col, raw = page.worn(surf, lambda q, n: body.colour(q), MIDDLE, reach=0.2, share=0.5, knee=1.4, top=2.0)
    flesh = 1.0 - (p[..., 1] > 0.5) * (p[..., 1] < 1.0) * tp.ramp(0.05, 0.02, raw[..., 0] - raw[..., 1])  # all but the rag, which has no pink in it
    col = page.toward(col, DEAD, 0.5 * flesh)
    sh = np.array(mod.J['shoulder'])
    for s in (1.0, -1.0):  # the warmer pink across each shoulder
        col = page.toward(col, PINK, 0.5 * tp.ramp(0.18, 0.05, np.linalg.norm(p - sh * [s, 1.0, 1.0], axis=-1)))
    el, wr = np.array(mod.J['elbow']), np.array(mod.J['wrist'])
    d = (wr - el) / np.linalg.norm(wr - el)
    along = (p - el) @ d
    near = np.linalg.norm(p - el - along[..., None] * d, axis=-1) < 0.09
    graft = near & (along > 0.6 * np.linalg.norm(wr - el))  # the left forearm past its seam: the grafted hand's side
    col = page.toward(col, COOL, 0.6 * graft)
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
