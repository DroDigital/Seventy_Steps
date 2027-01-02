"""
The Deep One's page (docs/creature_models/deep_one.md): the texture Tripo AI painted on the body it made from the sheet's words, found
again on the baked mesh and brought to its kin's colours with Mother Hydra's and Father Dagon's (tripo_paint.py: "their predominant colour
was a greyish-green, though they had white bellies"), but for the reds of the gills' frills and of the mouth. Tripo painted the frill red
on its left only and a red crest down the back of the head: the right frill takes the left's colours (the body is near symmetric), and the
crest is brought to the hide's grey-green with the rest ("the ridges of their backs were scaly"; no fin). Tripo painted the eyes as white
balls: they are filmed over a dead grey-white, no pupil, as the pair's ("prodigious bulging eyes that never closed"), with a wet light.

Since 2026-12-28 it wears the generator's own picture (mends/deep_one.py, where its greyish-green and its white belly are dyed), its eyes
with it (deep_one_wear.py), and of this page nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off
again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

GLASS = np.array([0.6, 0.63, 0.58])  # filmed, as the kin's: no pupil
EYE_R = 0.06  # each ball's size (m): prodigious


def _frills(p):
    """How much a point is on a gill's frill at the side of the neck (either side), 0..1."""
    return tp.ramp(0.13, 0.16, np.abs(p[..., 0])) * tp.ramp(1.48, 1.53, p[..., 1]) * tp.ramp(1.82, 1.76, p[..., 1]) * tp.ramp(-0.16, -0.1, p[..., 2]) * tp.ramp(0.2, 0.14, p[..., 2])


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    col = np.zeros(surf.pos.shape)
    m = surf.mask
    col[m] = body.colour(surf.pos[m])
    right = m & (surf.pos[..., 0] < 0) & (_frills(surf.pos) > 0)  # the right frill painted as the left
    col[right] = body.colour(surf.pos[right] * [-1.0, 1.0, 1.0])
    mouth = tp.ramp(1.56, 1.59, surf.pos[..., 1]) * tp.ramp(1.68, 1.65, surf.pos[..., 1]) * tp.ramp(0.12, 0.2, surf.pos[..., 2])
    keep = tp.reds(col) * np.maximum(_frills(surf.pos), mouth)
    col = tp.kin(col, 0.8, 0.05, keep)
    col *= (0.78 + 0.3 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    centres = [np.array(mod.ANCHORS[k][1]) - [0.0, 0.0, EYE_R] for k in ('eyeL', 'eyeR')]
    col, glow = tp.eyes(col, glow, surf, centres, EYE_R, GLASS, None, shine=0.4)
    return np.clip(col, 0, 1) * m[..., None], glow * m
