"""
The gyaa-yothn's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

MANE = ('gyaa_yothn', 90, (-0.42, -0.15, 0.60, 0.98), -80)  # (wear_swatch.py: its own mane as it is seen from its left, the locks hanging)


def _nap(q, n):
    """Which way the pelt lies: from the spine out and down either side, and a little back; straight down over the rump."""
    side = np.sign(q[:, 0]) * ramp(0.0, 0.05, np.abs(q[:, 0])) * ramp(-0.8, -0.3, n[:, 2])
    return np.stack([0.7 * side, np.full(len(q), -1.0), np.full(len(q), -0.45)], 1).astype(np.float32)


def _gyaa(p):
    """“great floundering white things, with black fur on their backs” (The Mound): the black came on the neck alone. The same pelt, its own, runs on down the
    spine and over the rump, and ends in the points of its locks."""
    x, y, z = (p.at[0][..., k] * 1.65 for k in range(3))  # (metres on the creature)
    white = ramp(0.45, 0.55, np.maximum(p.L, gaussian_filter(p.L, 12.0)))  # (what is not its own black already, and no speck of that left out)
    back = ramp(-1.05, -0.95, z) * ramp(0.72, 0.6, z) * ramp(0.45, 0.33, np.abs(x)) * white
    low = 1.17 + 0.08 * ramp(0.1, -0.6, z) + 0.04 * np.sin(z * 23.0 + 1.3) * np.sin(x * 17.0 + z * 7.0)
    light, colour = p.covered((back > 0.0) & (y > low - 0.16), MANE, _nap, seed=3, wide=0.075, even=0.5)
    light = np.minimum(light, 0.42 + 0.1 * (light - 0.42))  # (nothing of the white that shows between its mane's locks)
    lock = gaussian_filter(light, 1.5) - gaussian_filter(light, 16)
    lock = lock / max(float(lock[back > 0.0].std()), 1e-6)
    p.over(0.88 * light, colour, back * ramp(low - 0.012, low + 0.012, y + 0.035 * np.clip(lock, -1.0, 2.2)))


MENDED = {'gyaa_yothn': _gyaa}
