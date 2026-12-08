"""
The Being's skin (its sheet, docs/creature_models/being_from_beyond.md): painted in code, not thrown from the painted frames, whose pale
veined bell the tale outranks. What the tale gives: "inky, jellyish", "semi-fluid": a black jelly, blue in its depths like ink in water,
wet and glossy where it faces up; nothing of a face. Nothing of it is lit of itself (2026-12-04, the author: "don't invent anything":
the frames' cold violet light, kept as motes in it and drops at its threads' ends, is gone with the threads; the violet in the tale is
the machine's).
"""

from __future__ import annotations

import numpy as np

INK = np.array([0x0b, 0x0c, 0x16]) / 255  # its body: black with blue in it
DEEP = np.array([0x05, 0x05, 0x0b]) / 255  # where it is thickest, under and in its folds
DRIFT = np.array([0x1d, 0x22, 0x3c]) / 255  # the swirls of a lighter ink in it
GLOSS = np.array([0x4a, 0x52, 0x72]) / 255  # its wet skin where it faces up


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    p, n = surf.pos, surf.nrm
    up = n[..., 1]

    # 1. the ink: black-blue, deepest underneath and in the folds, swirled through with a lighter ink as if stirred
    swirl = kit.noise(5.0, seed=3, octaves=3)
    fine = kit.noise(22.0, seed=7, octaves=2)
    col = mix(INK, DEEP, smooth(0.2, -0.7, up) * 0.8 + (1 - surf.ao) * 0.6)
    bands = np.abs(np.sin(swirl * 9.0 + p[..., 1] * 4.0))
    stir = smooth(0.8, 0.98, bands) * smooth(0.35, 0.6, swirl)
    col = mix(col, DRIFT, 0.75 * stir)

    # 2. wet: a gloss where it faces up, broken by the skin's slow ripples
    gloss = smooth(0.35, 0.95, up) * smooth(0.45, 0.75, fine)
    col = mix(col, GLOSS, 0.55 * gloss)

    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)
