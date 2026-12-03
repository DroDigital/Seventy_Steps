"""
The Being's skin (its sheet, docs/creature_models/being_from_beyond.md): painted in code, not thrown from the painted frames, whose pale
veined bell the tale outranks. What the tale gives: "inky, jellyish", "semi-fluid": a black jelly, blue in its depths like ink in water,
wet and glossy where it faces up, thinner and a little lighter where it is drawn out into its threads; nothing of a face. What the frames
give that the tale leaves unsaid: a cold violet light in it (the sprite's glow), here as motes held deep in the jelly, lit of themselves.
"""

from __future__ import annotations

import numpy as np

INK = np.array([0x0b, 0x0c, 0x16]) / 255  # its body: black with blue in it
DEEP = np.array([0x05, 0x05, 0x0b]) / 255  # where it is thickest, under and in its folds
DRIFT = np.array([0x1d, 0x22, 0x3c]) / 255  # the swirls of a lighter ink in it
GLOSS = np.array([0x4a, 0x52, 0x72]) / 255  # its wet skin where it faces up
THIN = np.array([0x26, 0x22, 0x3a]) / 255  # drawn thin, in its threads: the ink thinned toward violet
MOTE = np.array([0xa8, 0x7c, 0xe0]) / 255  # the cold light held in it


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    p, n = surf.pos, surf.nrm
    bone = np.array(sk.names)[surf.bone]
    thread = np.char.startswith(bone.astype(str), 't')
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

    # 3. drawn out thin: the threads lighter and toward violet to their ends
    out = np.clip((0.9 - p[..., 1]) / 0.7, 0, 1)
    col = np.where(thread[..., None], mix(col, THIN, 0.35 + 0.5 * out), col)

    # 4. the light held in it: sparse motes, lit of themselves, more of them deep in the mass than in the threads
    # (points in the body's space, 20 cm apart: a texel's distance is to a point that may lie a little off the skin, so each mote
    # shows as a disc of 3 to 10 cm, a handful of texels, enough to be seen at play distance)
    spot, sid = kit.cells(5.0, seed=11)
    held = (spot < 0.2 + 0.12 * sid) & (sid > 0.5) & ~thread
    col = np.where(held[..., None], mix(col, MOTE, 0.95 * smooth(0.32, 0.0, spot)), col)
    glow = np.where(held, smooth(0.32, 0.04, spot), 0.0)
    # the stirred ink itself holds the faintest of that light, so the mass is not a hole in the night
    glow = np.maximum(glow, 0.18 * stir * ~thread)

    # 5. the drops at its threads' ends hold a little of the same light, as the frames' tentacles glow
    end = thread & (out > 0.78)
    col = np.where(end[..., None], mix(col, MOTE, 0.55 * smooth(0.78, 0.95, out)), col)
    glow = np.where(end, np.maximum(glow, 0.5 * smooth(0.78, 0.95, out)), glow)
    return np.clip(col, 0, 1) * surf.mask[..., None], glow * surf.mask


