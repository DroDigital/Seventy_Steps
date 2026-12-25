"""
The serpent man's coil, its page (docs/creature_models/serpent_man.md): as the frames draw it, a heavy charcoal coil with old scales, the
pale throat running unbroken from the chin down the trunk's front to the inside of the first loop, the hood a shade lighter inside its
fold so its spread reads, the eyes small and dull yellow. Painted in code over the code-built body.
"""

from __future__ import annotations

import numpy as np

CHAR = np.array([0x3a, 0x46, 0x32]) / 255  # the charcoal scales, green in them as the frames draw them
SHEEN = np.array([0x5c, 0x6e, 0x48]) / 255  # a little old olive in the light
THROAT = np.array([0x6e, 0x6a, 0x5a]) / 255  # the pale throat, kept dull: it is the coil's one light
HOOD = np.array([0x50, 0x5a, 0x46]) / 255  # inside the hood's fold
EYE = np.array([0xb8, 0x9a, 0x3a]) / 255


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    p, n, m = surf.pos, surf.nrm, surf.mask
    bone = np.array(sk.names)[surf.bone]
    scales, _ = kit.cells(60.0, seed=7)
    col = CHAR * (0.85 + 0.3 * kit.noise(12.0, seed=2))[..., None]
    col = col + (SHEEN - col) * (0.35 * smooth(0.2, 0.8, n[..., 1]))[..., None]
    col = np.where((scales > 0.45)[..., None], col * 0.78, col)  # the scales' edges
    trunk = np.isin(bone, ['hips', 'spine', 'chest', 'neck', 'jaw'])
    front = smooth(0.2, 0.55, n[..., 2]) * smooth(0.06, 0.02, np.abs(p[..., 0]) - 0.06)
    throat = trunk & (front > 0.0)
    col = np.where(throat[..., None], col + (THROAT - col) * front[..., None], col)
    hoods = np.isin(bone, ['hoodL1', 'hoodL2', 'hoodR1', 'hoodR2']) & (n[..., 2] > 0.3)
    col = np.where(hoods[..., None], col + (HOOD - col) * 0.6, col)
    inner = hoods * smooth(0.2, 0.1, np.abs(p[..., 0])) * 0.6  # the throat's pale running out onto the hood's inside by the neck
    col = col + (THROAT - col) * inner[..., None]
    for k in ('eyeL', 'eyeR'):
        r = np.linalg.norm(p - np.array(mod.ANCHORS[k][1]), axis=-1)
        col = np.where((m & (r < 0.016))[..., None], EYE, col)
        col = np.where((m & (r < 0.006))[..., None], CHAR * 0.3, col)
    col *= (0.75 + 0.3 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
