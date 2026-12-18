"""
A rattler's hide (the brood's sheet, docs/creature_models/child_of_yig.md, Phase 15b): painted in code, the frames drawing a knot of
snakes and no one snake. What the tale gives, a "brown-speckled mass of wriggling rattlesnakes": a dull tan back speckled and blotched
in brown down the spine, the blotches broken at the flanks; the belly pale, widest under the jaw; the rattle a dry horn colour ringed
darker; the eyes dark, lit of nothing.
"""

from __future__ import annotations

import numpy as np

TAN = np.array([0x8a, 0x72, 0x4e]) / 255
BROWN = np.array([0x4a, 0x34, 0x22]) / 255  # the speckles and the blotches down the back
DARK = np.array([0x2c, 0x20, 0x16]) / 255  # each blotch's edge
BELLY = np.array([0xc4, 0xb4, 0x8c]) / 255
HORN = np.array([0xa8, 0x96, 0x74]) / 255  # the rattle
EYE = np.array([0x14, 0x10, 0x0c]) / 255


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    p, n, m = surf.pos, surf.nrm, surf.mask
    bone = np.array(sk.names)[surf.bone]
    col = TAN * (0.85 + 0.3 * kit.noise(40.0, seed=3))[..., None]
    up = smooth(-0.1, 0.5, n[..., 1])  # the back, against the belly
    blot, _ = kit.cells(26.0, seed=11)  # the blotches down the spine, broken where the sides turn under
    back = (blot < 0.32) & (up > 0.35)
    col = np.where(back[..., None], BROWN, col)
    col = np.where(((blot >= 0.32) & (blot < 0.38) & (up > 0.35))[..., None], DARK, col)
    speck = kit.noise(140.0, seed=5) > 0.68  # the speckles all over the sides
    col = np.where((speck & (up > 0.05))[..., None], col * 0.55 + BROWN * 0.45, col)
    belly = smooth(-0.05, -0.45, n[..., 1])
    chin = np.isin(bone, ['jaw', 'neck']) * smooth(-0.1, -0.5, n[..., 1])  # the widest pale under the jaw
    col = col + (BELLY - col) * np.maximum(belly * 0.9, chin)[..., None]
    rattle = bone == 'tail3'
    tip = np.linalg.norm(p - np.array(mod.BODY[0]), axis=-1)
    ring = (np.sin(tip * 380.0) > 0.4) & (tip < 0.07)
    col = np.where((rattle & (tip < 0.07))[..., None], np.where(ring[..., None], HORN * 0.6, HORN), col)
    for k in ('eyeL', 'eyeR'):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[k][1]), axis=-1)
        col = np.where((m & (r < 0.005))[..., None], EYE, col)
    col *= (0.72 + 0.32 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
