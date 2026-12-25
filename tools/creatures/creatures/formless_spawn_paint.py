"""
The Formless Spawn's skin (its sheet, docs/creature_models/formless_spawn.md, Phase 15b): "viscous black slime". Near-black all over,
the troughs blacker; a muted violet-grey on the high folds and along the curls' backs, so that moving ridges part from each other under
N'kai's light; a wet sheen where the surface faces up. Painted in code over the code-built body; no colour changes hard anywhere, so a
ridge can roll through it.
"""

from __future__ import annotations

import numpy as np

BLACK = np.array([0x12, 0x0f, 0x16]) / 255
TROUGH = np.array([0x07, 0x06, 0x09]) / 255
VIOLET = np.array([0x4a, 0x3c, 0x5a]) / 255  # the muted violet edge of the folds
SHEEN = np.array([0x5e, 0x58, 0x6c]) / 255


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    p, n, m = surf.pos, surf.nrm, surf.mask
    bone = np.array(sk.names)[surf.bone]
    col = BLACK * (0.8 + 0.4 * kit.noise(3.0, seed=4))[..., None]
    low = smooth(0.35, 0.05, p[..., 1]) * smooth(0.6, 0.98, surf.ao)  # down in the troughs and under the lip
    col = col + (TROUGH - col) * (0.7 * low)[..., None]
    crest = smooth(0.55, 0.9, p[..., 1]) * smooth(0.1, 0.6, n[..., 1])  # the high folds of the mass
    curls = np.isin(bone, ['lobeL', 'lobeL2', 'lobeR', 'lobeR2']) * smooth(-0.2, 0.5, -n[..., 2] * 0.5 + n[..., 1] * 0.5)
    edge = np.clip(crest + 0.8 * curls, 0, 1) * (0.55 + 0.45 * kit.noise(5.0, seed=9))
    col = col + (VIOLET - col) * (0.75 * edge)[..., None]
    wet = smooth(0.55, 0.95, n[..., 1]) * smooth(0.5, 0.85, kit.noise(9.0, seed=13))
    col = col + (SHEEN - col) * (0.25 * wet)[..., None]
    col *= (0.7 + 0.35 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
