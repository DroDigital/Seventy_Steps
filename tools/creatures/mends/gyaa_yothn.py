"""
The gyaa-yothn's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

from wear_retouch import ramp


def _gyaa(p):
    """“great floundering white things, with black fur on their backs” (The Mound): the black came on the neck alone, and runs on down the spine in tufts."""
    q, n = p.at
    x, y, z = (q[..., k] * 1.65 for k in range(3))  # (metres on the creature)
    r = np.random.default_rng(7)
    hairs = np.stack([(z + 0.30 * (1.45 - y)) * 170.0, (1.45 - y) * 9.0 + 6.0 * np.sign(x)], 0)
    streak = map_coordinates(gaussian_filter(r.random((512, 512)), (0.7, 0.9), mode='wrap'), hairs, order=1, mode='grid-wrap')
    streak = (streak - streak.mean()) / streak.std()
    tufts = 0.05 * np.sin(z * 23.0 + 1.3) * np.sin(x * 17.0 + z * 7.0) + 0.03 * np.sin(z * 51.0 + x * 31.0) + 0.035 * streak
    low = 1.18 + 0.1 * ramp(0.1, -0.6, z) + tufts
    fur = ramp(-1.0, -0.85, z) * ramp(0.72, 0.6, z) * ramp(low - 0.02, low + 0.03, y) * ramp(0.42, 0.30, np.abs(x)) * ramp(0.45, 0.55, p.L)
    p.ab = p.ab * (1.0 - fur)[..., None]
    p.L = p.L + (0.245 + 0.045 * streak + 0.10 * (p.L - gaussian_filter(p.L, 9)) - p.L) * fur


MENDED = {'gyaa_yothn': _gyaa}
