"""
Charles Le Sorcier's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

MARBLE = (222, 219, 211)  # no blue in it: the moon lays its own on him
CAVES = ((-0.0222, 0.9080), (0.0145, 0.9075))  # the middles of his eyes, seen from ahead, the body one high (his head is a little turned)


def _charles(p):
    """“his hands, long, claw-like, and gnarled, were of such a deathly, marble-like whiteness as I have never elsewhere seen in man” (The Alchemist):
    the hollows of them came as brown as tanned leather. “long mediaeval tunic of dark colour”, “the voluminous folds of his peculiar garment”: it came so dark
    that behind him no fold was left of it by night. It is as dark a stuff still, and its folds are seen."""
    flesh = p.hue(45, 48) * ramp(0.40, 0.55, p.L) * ramp(0.018, 0.035, p.strength)
    q = p.at[0]
    face = ramp(0.838, 0.850, q[..., 1]) * ramp(0.010, 0.025, q[..., 2]) * p.hue(48, 60) * ramp(0.10, 0.07, p.strength)  # (not his lips)
    p.dye(MARBLE, 0.92, flesh).light(1.10, flesh)
    p.dye(MARBLE, 0.80, face * np.maximum(ramp(0.22, 0.36, p.L), 0.4))  # (and its hollows: marble has grey shadows, his came rust red)
    p.L = p.L + 0.45 * np.maximum(0.93 - p.L, 0.0) * np.maximum(flesh, face) * ramp(0.42, 0.68, p.L)  # (as white by moon as it is told: its wrinkles stay)
    p.L = np.where(p.L > 0.30, np.minimum(p.L * (1.0 + 0.15 * np.maximum(flesh, face) * ramp(0.42, 0.62, p.L)), 0.90 + 0.35 * (np.maximum(p.L, 0.78) - 0.78)), p.L)  # (and every wrinkle as deep beside it)
    hand = ramp(0.315, 0.330, np.abs(q[..., 0])) * ramp(0.655, 0.645, q[..., 1]) * p.hue(48, 60)
    p.dye(MARBLE, 0.85, hand * (1.0 - flesh))  # (the hollow of each: the shade in it came as brown as tanned leather)
    _robe(p, 1.0 - np.maximum.reduce([flesh, face, hand]))
    _eyes(p)


def _robe(p, bare):
    """The cloth of him, not his hair, his beard or his cap, which are black: a third lighter where it is darkest, its back above all, whose folds were lost in
    the night, and hardly on his sleeves, where the generator had lit it."""
    q = p.at[0]
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    beard = ramp(0.085, 0.070, x) * ramp(0.44, 0.47, y) * ramp(0.02, 0.04, z) * ramp(0.016, 0.009, p.strength)
    hair = ramp(0.80, 0.82, y) * ramp(0.010, 0.006, p.strength)
    cloth = bare * ramp(0.865, 0.850, y) * (1.0 - np.maximum(beard, hair)) * ramp(0.50, 0.40, p.L)
    p.light(1.38 - 0.34 * ramp(0.23, 0.32, p.L), cloth)


def _eyes(p):
    """“his eyes, twin caves of abysmal blackness”: he came with two grey eyes in sockets red as a drunkard's, a light in each. Within the lids there is
    nothing but black, deepest in the middle, and what is about them is the shade of a hollow, not a sore."""
    q, way = p.at
    ahead = ramp(0.030, 0.040, q[..., 2]) * ramp(-0.35, 0.0, way[..., 2])
    for x, y in CAVES:
        up = q[..., 1] - y
        far = np.hypot((q[..., 0] - x) / 0.0135, up / np.where(up > 0.0, 0.0085, 0.0095))
        cave, about = ahead * ramp(1.02, 0.55, far), ahead * ramp(1.70, 1.00, far)
        p.ab = p.ab * (1.0 - 0.80 * about)[..., None]
        p.light(0.80, about * (1.0 - cave))
        p.L = p.L + (0.09 + 0.05 * np.clip(far, 0.0, 1.0) - p.L) * cave


MENDED = {'charles_le_sorcier': _charles}
