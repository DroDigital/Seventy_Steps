"""
The page of one of the Ancient Ones (docs/creature_models/ancient_ones.md, Phase 20c). What Tripo AI painted on each piece is found again where that
piece was laid (shells.py) and kept for its lights and darks, its folds and its worn signs; the colours are the sheet's: cloth bone-pale, grey in its
folds; stone darker, green-black; the mitre in three uncertain colours that meet along no line; a carven head of old ivory on a sceptre gone dark. In
the hood there is nothing, and it is dark. No gold, no jewels, no face, and nothing on it glows.
"""

from __future__ import annotations

import numpy as np

import ancient_ones_rig as rig_
from shells import hexed, mist as noise, over, smooth

BONE, FOLD, DEEP, GREY = hexed(0x746d5d), hexed(0x4f4b42), hexed(0x24211e), hexed(0x5f5c53)  # cloth: its light, its folds, under them, and where it is old (a pale bone burnt out white in a lantern: 2026-12-24)
DAMP = hexed(0x434232)  # the hem, that has lain on wet stone
STONE, BLACK, WORN, MOSS = hexed(0x2f3a33), hexed(0x0f1412), hexed(0x5d6a5e), hexed(0x3e4a30)
MITRE = (hexed(0x5c6468), hexed(0x6b605c), hexed(0x66665a))  # a cold grey, a dun, a grey green: none is sure of itself, and none is an anomaly's hue
SIGN = hexed(0x2c2a30)
SHAFT, IVORY, STAIN = hexed(0x39322a), hexed(0x776f5a), hexed(0x322f24)
NOTHING = hexed(0x070708)


def _cloth(p, n, ao, own):
    lum = own[:, None]
    t = smooth(0.62, 1.22, own)
    col = over(over(np.tile(DEEP, (len(p), 1)), FOLD, smooth(0.36, 0.72, own)), BONE, t)
    col = over(col, GREY, 0.45 * smooth(0.40, 0.66, noise(p, 1.6, 3)))
    thread = noise(p * [1.0, 0.25, 1.0], 42.0, 5, 2)
    col = col * (0.93 + 0.14 * thread)[:, None] * (0.62 + 0.36 * np.minimum(lum, 1.15))
    return over(col, DEEP * 0.8, 0.75 * smooth(0.55, 0.22, ao))


def _robe(p, n, ao, raw, own):
    col = _cloth(p, n, ao, own)
    low = smooth(0.62, 0.20, p[:, 1] + 0.16 * (noise(p, 4.0, 9) - 0.5))
    col = over(col, DAMP * (0.5 + 0.5 * np.minimum(own, 1.2))[:, None], 0.75 * low)
    # the hood: whatever faces in, or lies back inside its rim, is nothing
    r = p - rig_.CROWN * [0.0, 1.0, 0.0] - [0.0, -0.16, 0.0]
    inside = smooth(0.26, 0.17, np.hypot(r[:, 0], 0.72 * r[:, 1])) * smooth(0.10, 0.02, p[:, 2] - 0.10) * smooth(0.0, 0.45, n[:, 2]) * (p[:, 2] > -0.02)
    return over(col, NOTHING, inside)


def _stone(p, n, ao, raw, own):
    col = over(np.tile(STONE, (len(p), 1)), BLACK, 0.8 * smooth(0.95, 0.45, own))
    col = over(col, WORN, 0.55 * smooth(1.05, 1.45, own))
    col = over(col, MOSS, 0.40 * smooth(0.50, 0.68, noise(p, 3.2, 13)) * smooth(-0.2, 0.7, n[:, 1] + 0.4))
    col = col * (0.55 + 0.55 * np.minimum(own, 1.4))[:, None] * (0.86 + 0.28 * noise(p, 18.0, 15))[:, None]
    return over(col, BLACK, 0.55 * smooth(0.22, 0.0, p[:, 1]) + 0.5 * smooth(0.6, 0.25, ao))


def _mitre(p, n, ao, raw, own):
    a, b = noise(p, 3.4, 21), noise(p + 7.0, 2.7, 23)  # (the shader turns them further by where it is seen from: src/data/creatureFx.ts SIGHT)
    col = over(over(np.tile(MITRE[0], (len(p), 1)), MITRE[1], smooth(0.36, 0.62, a)), MITRE[2], smooth(0.44, 0.68, b))
    col = over(col * (0.42 + 0.68 * np.minimum(own, 1.4))[:, None], SIGN, 0.65 * smooth(0.85, 0.50, own))
    return over(col, SIGN * 0.6, 0.8 * smooth(0.5, 0.2, ao))


def _sceptre(p, n, ao, raw, own):
    head = smooth(0.770, 0.800, raw[:, 1])
    shaft = over(np.tile(SHAFT, (len(p), 1)), GREY * 0.7, 0.30 * smooth(0.45, 0.70, noise(p * [1.0, 0.12, 1.0], 26.0, 31))) * (0.45 + 0.65 * np.minimum(own, 1.4))[:, None]
    carved = over(np.tile(IVORY, (len(p), 1)), STAIN, 0.75 * smooth(0.95, 0.45, own) + 0.25 * smooth(0.5, 0.7, noise(p, 14.0, 33))) * (0.48 + 0.55 * np.minimum(own, 1.35))[:, None]
    return over(shaft + (carved - shaft) * head[:, None], NOTHING, 0.7 * smooth(0.45, 0.15, ao))


def _fold(p, n, ao, raw, own):
    return _cloth(p, n, ao, own)


def paint(surf, kit, skin, mod, sk):
    page, which = np.zeros(surf.pos.shape), rig_.LAID.which(surf)
    of = {'robe': _robe, 'stone': _stone, 'mitre': _mitre, 'sceptre': _sceptre, 'fold': _fold}
    for k, shell in enumerate(rig_.LAID.shells):
        m = surf.mask & (which == k)
        if not m.any():
            continue
        p = surf.pos[m]
        raw = rig_.LAID.raw(shell, p)
        own, _ = rig_.PIECES.own(shell.kind, raw)
        page[m] = of[shell.kind](p, surf.nrm[m], surf.ao[m], raw, own)
    return np.clip(page, 0.0, 1.0), np.zeros(surf.mask.shape)


def veils(ribs, page, seed=20):
    """The light's page: a light of no colour, a little warm in and a little cold out; lit of itself."""
    rgb, glow, mask = np.zeros((page, page, 3)), np.zeros((page, page)), np.zeros((page, page), bool)
    rng = np.random.default_rng(seed)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0, x1, y1 = (int(round(v * page + s)) for v, s in ((u0, -0.5), (v0, -0.5), (u1, 0.5), (v1, 0.5)))
        w, h = x1 - x0, y1 - y0
        X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        rays = 0.5 + 0.5 * np.sin(2 * np.pi * (9 * Y + 0.6 * np.sin(2 * np.pi * (2 * Y + rng.uniform())))) * np.sin(2 * np.pi * (4 * Y + rng.uniform()))
        t = (0.55 + 0.45 * rays)[..., None]
        rgb[y0:y1, x0:x1] = np.clip((np.array([0.72, 0.71, 0.65]) + (np.array([0.62, 0.66, 0.70]) - [0.72, 0.71, 0.65]) * X[..., None]) * t, 0, 1)
        glow[y0:y1, x0:x1] = 1.0
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
