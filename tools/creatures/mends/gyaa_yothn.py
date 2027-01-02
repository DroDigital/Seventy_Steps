"""
The gyaa-yothn's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter, label

from wear_retouch import ramp

MANE = ('gyaa_yothn', 90, (-0.42, -0.15, 0.60, 0.98), -80)  # (wear_swatch.py: its own mane as it is seen from its left, the locks hanging)
LOOSE = 900  # texels: a lock smaller than that, and apart from the pelt, is a fleck
PAD = (150, 141, 134)  # a soft grey


def _nap(q, n):
    """Which way the pelt lies: from the spine out and down either side, and a little back; straight down over the rump."""
    side = np.sign(q[:, 0]) * ramp(0.0, 0.05, np.abs(q[:, 0])) * ramp(-0.8, -0.3, n[:, 2])
    return np.stack([0.7 * side, np.full(len(q), -1.0), np.full(len(q), -0.45)], 1).astype(np.float32)


def _gyaa(p):
    """“great floundering white things, with black fur on their backs” (The Mound): the black came on the neck alone. The same pelt, its own, runs on down the
    spine and over the rump, and ends in the points of its locks. Its feet are the tale's pads (its sheet: “wide pads”): the horn and the cleft of a hoof came on them, and the
    white of its legs goes on over those, greyed toward the ground."""
    x, y, z = (p.at[0][..., k] * 1.65 for k in range(3))  # (metres on the creature)
    white = ramp(0.45, 0.55, np.maximum(p.L, gaussian_filter(p.L, 12.0)))  # (what is not its own black already, and no speck of that left out)
    back = ramp(-1.05, -0.95, z) * ramp(0.72, 0.6, z) * ramp(0.45, 0.33, np.abs(x)) * white
    low = 1.17 + 0.08 * ramp(0.1, -0.6, z) + 0.04 * np.sin(z * 23.0 + 1.3) * np.sin(x * 17.0 + z * 7.0)
    light, colour = p.covered((back > 0.0) & (y > low - 0.16), MANE, _nap, seed=3, wide=0.075, even=0.5)
    for seed in (11, 23):  # (where white showed between its mane's locks, another lap of it)
        again, hue = p.covered((back > 0.0) & (y > low - 0.16), MANE, _nap, seed=seed, wide=0.075, even=0.5)
        white_ = ramp(0.33, 0.39, gaussian_filter(light, 2.0))
        light, colour = light + (again - light) * white_, colour + (hue - colour) * white_[..., None]
    light = np.minimum(light, 0.42 + 0.1 * (light - 0.42))  # (nothing of the white that shows between its mane's locks)
    lock = gaussian_filter(light, 1.5) - gaussian_filter(light, 16)
    lock = lock / max(float(lock[back > 0.0].std()), 1e-6)
    pelt = back * ramp(low - 0.012, low + 0.012, y + 0.035 * np.clip(lock, -1.0, 2.2))
    lone, _ = label(pelt > 0.02)
    p.over(0.88 * light, colour, pelt * (np.bincount(lone.ravel())[lone] > LOOSE))
    _feet(p)


def _feet(p):
    """Its hooves grown over with the white of its legs, which goes grey toward the ground: broad soft pads."""
    y = p.at[0][..., 1]
    horn = gaussian_filter(np.where(p.L < 0.55, 1.0, 0.0), 5.0)
    foot = np.maximum(ramp(0.066, 0.056, y), ramp(0.110, 0.095, y) * ramp(0.02, 0.15, horn))
    p.healed(foot, lambda at, way: (at * (1.0, 0.5, 1.0) + (0.0, 0.11, 0.0), way), fine=0.008, broad=0.006)
    down = ramp(0.085, 0.015, y)
    p.light(1.0 - 0.36 * down).dye(PAD, 0.8, down)


MENDED = {'gyaa_yothn': _gyaa}
