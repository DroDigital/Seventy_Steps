"""
The gyaa-yothn's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

MANE = ('gyaa_yothn', 90, (-0.42, -0.15, 0.60, 0.98), -80)  # (wear_swatch.py: its own mane as it is seen from its left, the locks hanging)
LOCKS = (0.095, 0.05, 0.14), (0.058, 0.03, 0.11), (0.031, 0.02, 0.07)  # metres: how wide the locks at the pelt's edge are, the shortest and the longest
PAD = (150, 141, 134)  # a soft grey


def _nap(q, n):
    """Which way the pelt lies: from the spine out and down either side, and a little back; straight down over the rump."""
    side = np.sign(q[:, 0]) * ramp(0.0, 0.05, np.abs(q[:, 0])) * ramp(-0.8, -0.3, n[:, 2])
    return np.stack([0.7 * side, np.full(len(q), -1.0), np.full(len(q), -0.45)], 1).astype(np.float32)


def _points(x, down, z, behind):
    """How far under its edge the pelt hangs (`down` is how far a place lies under it): locks that taper to a point, broad and narrow, each of its own length
    and each a little back, along either flank and round over the rump."""
    along = z - (0.42 - np.abs(x)) * ramp(-0.5, -0.85, behind) + 0.45 * np.clip(down, 0.0, 0.2)
    far = np.zeros_like(x)
    for wide, least, most in LOCKS:
        which = np.floor(along / wide).astype(int)
        lot = np.random.default_rng(int(wide * 1000.0)).random((2, 400))
        long = least + (most - least) * lot[(x > 0.0).astype(int), which % 400]
        far = np.maximum(far, long * (1.0 - 2.0 * np.abs(along / wide - which - 0.5)) ** 0.8)
    return far


def _gyaa(p):
    """“great floundering white things, with black fur on their backs” (The Mound): the black came on the neck alone. The same pelt, its own, runs on down the
    spine and over the rump, and ends in the points of its locks. And it goes on “wide pads” (its sheet): where the horn and the cleft of a hoof came on them the
    white of its legs is grown over, greyed toward the ground."""
    x, y, z = (p.at[0][..., k] * 1.65 for k in range(3))  # (metres on the creature)
    white = ramp(0.45, 0.55, np.maximum(p.L, gaussian_filter(p.L, 12.0)))  # (what is not its own black already, and no speck of that left out)
    back = ramp(-1.05, -0.95, z) * ramp(0.72, 0.6, z) * ramp(0.45, 0.33, np.abs(x)) * white
    low = 1.17 + 0.08 * ramp(0.1, -0.6, z) + 0.04 * np.sin(z * 23.0 + 1.3) * np.sin(x * 17.0 + z * 7.0)
    light, colour = p.covered((back > 0.0) & (y > low - 0.16), MANE, _nap, seed=3, wide=0.075, even=0.5)
    for seed in (11, 23):  # (where white showed between its mane's locks, another lap of it)
        again, hue = p.covered((back > 0.0) & (y > low - 0.16), MANE, _nap, seed=seed, wide=0.075, even=0.5)
        bare = ramp(0.33, 0.39, gaussian_filter(light, 2.0))
        light, colour = light + (again - light) * bare, colour + (hue - colour) * bare[..., None]
    light = np.minimum(light, 0.42 + 0.1 * (light - 0.42))  # (nothing of the white that shows between its mane's locks)
    hair = gaussian_filter(light, 1.5) - gaussian_filter(light, 8.0)
    hair = np.clip(hair / max(float(hair[back > 0.0].std()), 1e-6), -2.0, 2.0)
    low = low + 0.02 - _points(x, low - y, z, p.at[1][..., 2])
    p.over(0.88 * light, colour, back * ramp(low - 0.008, low + 0.008, y + 0.006 * hair))
    _feet(p)


def _feet(p):
    """Its hooves grown over with the white of its legs, which goes grey toward the ground: broad soft pads."""
    y = p.at[0][..., 1]
    horn = gaussian_filter(np.where(p.L < 0.62, 1.0, 0.0), 5.0)
    foot = np.maximum(ramp(0.066, 0.056, y), ramp(0.100, 0.085, y) * ramp(0.02, 0.15, horn))
    p.healed(foot, lambda at, way: (at * (1.0, 0.5, 1.0) + (0.0, 0.11, 0.0), way), fine=0.022, broad=0.006)
    down = ramp(0.085, 0.015, y)
    p.light(1.0 - 0.32 * down).dye(PAD, 0.8, down)


MENDED = {'gyaa_yothn': _gyaa}
