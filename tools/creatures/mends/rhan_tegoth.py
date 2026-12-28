"""
Rhan-Tegoth's limbs, his feelers and what he feeds on (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

from wear_retouch import ramp


def _rhan(p):
    """“Near black, wet, blue in the lights and brown in the shadows” (docs/creature_models/rhan_tegoth.md): the limbs and the locks came ultramarine."""
    blue = p.hue(262, 70)
    p.ab = p.ab * (1.0 - 0.55 * blue)[..., None]
    p.dye((46, 36, 31), 0.75, blue * ramp(0.36, 0.20, p.L), least=0.6)


def _rhan_hide(p):
    """What he feeds on is "riddled with a million punctures" (The Horror in the Museum); the hide came whole."""
    q, _ = p.at
    r = np.random.default_rng(11)
    holes = np.stack([r.uniform(-0.38, 0.38, 900), r.uniform(0.0, 1.0, 900)], 1)
    size = 0.0026 + 0.0075 * r.random(len(holes)) ** 2.2
    near, k = cKDTree(holes).query(q[..., :2].reshape(-1, 2).astype(np.float32), workers=-1)
    near, k = near.reshape(p.L.shape), k.reshape(p.L.shape)
    ragged = near / size[k] + 0.35 * (p.L - gaussian_filter(p.L, 6)) / 0.05
    p.dye((112, 74, 52), 0.55, ramp(2.6, 1.0, ragged)).light(0.78, ramp(2.3, 1.0, ragged))  # (stained about each,
    p.dye((40, 20, 16), 0.95, ramp(1.12, 0.88, ragged), least=1.0).light(0.22, ramp(1.12, 0.88, ragged))  # and dark in it)


MENDED = {'rhan_hide': _rhan_hide, 'rhan_limb': _rhan, 'rhan_lock': _rhan}
