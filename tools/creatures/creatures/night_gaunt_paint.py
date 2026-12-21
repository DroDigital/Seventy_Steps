"""
The night-gaunt's page (docs/creature_models/night_gaunt.md, "Page and paint"): one black for the hide, smooth and oily, with a cool
highlight band where its back and shoulders turn to the light ("smooth, oily, whale-like surfaces"); the wing membranes a shade
lighter, a deep violet-black that only shows where the light would come through them, in the webs' middles between the fingers (the
sprite's purple tint, kept dark); the horns a horn's dull black; the blank where a face ought to be given no feature at all, only the
sheen. Tripo AI's own texture, a lit grey-black, gives the hide its folds and ribs, much darkened (its baked highlights are not
kept: the band is the page's). Invented, fitting: the sheet.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo_paint as tp
import night_gaunt_body as made_by

HIDE = np.array([0.045, 0.048, 0.058])  # the black
SHEEN = np.array([0.2, 0.25, 0.32])  # the cool oily band
WEB = np.array([0.075, 0.05, 0.095])  # the membranes' violet-black
THIN = np.array([0.15, 0.085, 0.2])  # where the light would come through them
HORN = np.array([0.075, 0.072, 0.07])
LIGHT = np.array([0.25, 0.85, 0.45]) / np.linalg.norm([0.25, 0.85, 0.45])  # the band's light: from above, a little ahead and to its left


def paint(surf, kit, skin_name, mod, sk):
    body = made_by.made()
    m = surf.mask
    pos, nrm = surf.pos, surf.nrm
    names = np.array(sk.names)
    bone = names[np.clip(surf.bone, 0, len(names) - 1)]
    raw = np.zeros(pos.shape)
    raw[m] = body.colour(pos[m])
    fold = tp.luma(raw)  # Tripo's folds and ribs, a lit grey-black: 0.03 in the creases to 0.45 on its baked highlights
    detail = np.clip((fold - 0.16) / 0.25, -1.0, 1.0)
    col = HIDE * (1.0 + 0.55 * detail)[..., None]
    web = np.isin(bone, [f'web{s}{k}' for s in 'LR' for k in (1, 2, 3)] + ['wingL2', 'wingR2'])
    if web.any():
        thin = np.zeros(m.shape)
        for s, sx in (('L', 1.0), ('R', -1.0)):  # how far each texel of a web lies from its arm and fingers: the middles thinnest
            j = mod.J[s]
            lines = [(j['wroot'], j['welbow']), (j['welbow'], j['wwrist'])] + [(j['wwrist'], t) for t in j['webs']]
            side = web & (pos[..., 0] * sx > 0)
            p = pos[side]
            d = np.min([rs.segment(p, a, b) for a, b in lines], axis=0)
            thin[side] = tp.ramp(0.03, 0.2, d)
        tone = WEB * (1.0 + 0.3 * detail)[..., None] + (THIN - WEB) * (thin ** 1.5)[..., None]
        col = np.where(web[..., None], tone, col)
    horn = np.isin(bone, ['hornL', 'hornR'])
    col = np.where(horn[..., None], HORN * (1.0 + 0.4 * detail)[..., None], col)
    face = (bone == 'head') & (pos[..., 2] > 0.36) & (pos[..., 1] < 1.82) & (pos[..., 1] > 1.56)  # the blank: no feature, Tripo's included
    col = np.where(face[..., None], HIDE * 1.05, col)
    lit = np.clip(nrm @ LIGHT, 0.0, 1.0)
    band = tp.ramp(0.55, 0.92, lit) * (1.0 - tp.ramp(0.92, 1.0, lit) * 0.4)  # a band, not a spot: the slope that turns to the light
    oil = np.where(web | horn, 0.35, 1.0)
    col = col + SHEEN * (band * oil * 0.55)[..., None]
    claws = np.isin(bone, ['clawsL', 'clawsR']) & (pos[..., 1] < 0.74)  # the paws' nails, a dull grey at their ends
    col = np.where(claws[..., None], col + np.array([0.05, 0.05, 0.055]), col)
    col *= (0.78 + 0.26 * surf.ao)[..., None]
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
