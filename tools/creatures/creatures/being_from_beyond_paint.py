"""
The Being's skin (its sheet, docs/creature_models/being_from_beyond.md). What the tale gives ("From Beyond"): "inky, jellyish monstrosities
which flabbily quivered", "semi-fluid and capable of passing through one another". It is built in code and no generator ever made it, so it is
dressed in what the generator made for others (wear_swatch.py, 2026-12-28): the thick wet jelly of a moon-beast's back, gone the blue-black
of ink, blacker where the mass is deepest and bluer where it is thin and where a lighter ink is stirred through it; and over its folds,
most where they face up, the gloss of the slime on the breast of one of the Other Gods. Nothing of a face, no threads, and nothing lit of
itself (2026-12-04, the author: "don't invent anything": the violet in the tale is the machine's).
"""

from __future__ import annotations

import numpy as np

import wear_swatch as swatch

BACK = ('moon_beast', 180, (-0.24, 0.24, 0.18, 0.66), -90)
WET = ('other_gods', 0, (-0.24, 0.10, 0.28, 0.58), -90)  # (below the cords that hang on it: the thing has no threads)
BEAST, GOD = 2.6, 5.0  # metres those bodies would stand, as large as what is taken from them is laid here

INK = (0.100, 0.116, 0.208)  # its body: black with blue in it
THIN = (0.176, 0.214, 0.362)  # the lighter ink in it, and where it is thin
GLOSS = (0.122, 0.137, 0.226)  # where it is wet
DEEP = np.array([0.018, 0.019, 0.042])  # where it is thickest, under and in its folds


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def sagging(p, n):
    """Which way the jelly hangs: down, and off its sides."""
    return np.stack([0.5 * p[:, 0], np.full(len(p), -1.0), 0.5 * p[:, 2]], 1)


def paint(surf, kit, skin, mod, sk):
    p, n, on = surf.pos, surf.nrm, surf.mask
    up = n[..., 1]

    # 1. the ink: a jelly in soft folds, a lighter ink stirred through it; deepest underneath and where lump lies on lump
    jelly = swatch.laid(surf, BACK, BEAST, sagging, seed=12, wide=0.24, even=0.4, crisp=0.2)
    jelly = np.maximum(jelly, 0.91 * jelly[on].mean(0)) * on[..., None]  # (the deep creases of a back would be slits, a mouth, in a jelly)
    stirred = kit.noise(2.6, seed=3, octaves=3)
    thin = smooth(0.50, 0.72, stirred) + 0.5 * smooth(0.80, 1.0, surf.ao) * smooth(-0.2, 0.6, up)
    col = mix(swatch.toned(jelly, on, INK, contrast=2.1, hues=0.6), swatch.toned(jelly, on, THIN, contrast=2.1, hues=0.6), 0.8 * thin)
    col = mix(col, DEEP, 0.65 * smooth(0.15, -0.75, up))

    # 2. wet: the slime's own gleam on its folds, most where they face up
    wet = swatch.toned(swatch.laid(surf, WET, GOD, sagging, seed=34, wide=0.36, crisp=0.2), on, GLOSS, contrast=1.5, hues=0.3)
    col = mix(col, wet, smooth(0.34, 0.56, kit.noise(2.1, seed=7, octaves=2)) * smooth(-0.6, 0.1, up))
    col = col * (0.40 + 0.67 * surf.ao)[..., None]
    return np.clip(col, 0, 1) * on[..., None], np.zeros(on.shape)
