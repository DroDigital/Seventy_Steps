"""
The picture of Nug's mass (tools/creatures/wear_retouch.py). No tale says how Nug looks: what is said of its maw is its sheet's, docs/creature_models/nug.md.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter, label
from scipy.spatial import cKDTree

from wear_retouch import ramp

WHOLE = 1500  # texels: a red place smaller than this, and far from every larger one, is a crease between two boils
RED = (112, 12, 22)  # the generator's own, where its lamp fell on the lining


def _mass(p):
    """The wet red lining within its two long slits of a maw is there in the generator's picture, but so dark that by moon and lantern both slits stood black.
    "Preserve the dark red interior": that lining alone is lit, and its red with it, every fold of it as it was; the lips, the teeth and the pale hide stay."""
    q, on = p.at[0], p.laid
    within = ramp(0.150, 0.125, np.abs(q[..., 0] - 0.01)) * ramp(0.22, 0.27, q[..., 1]) * ramp(0.745, 0.720, q[..., 1]) * ramp(-0.02, 0.02, q[..., 2])
    rgb, share = p.rgb() * on[..., None], np.maximum(gaussian_filter(on.astype(np.float32), 1.5), 1e-3)
    much, rest = (gaussian_filter(v, 1.5) / share for v in (rgb[..., 0], rgb[..., 1:].max(-1)))
    found = within * ramp(1.6, 2.4, (much + 1.0) / (rest + 1.0)) * ramp(0.48, 0.38, p.L)
    parts, _ = label((found > 0.3) & on)
    large = np.bincount(parts.ravel()) > WHOLE
    large[0] = False
    near = found > 0.0
    lining = np.zeros_like(found)
    lining[near] = found[near] * ramp(0.018, 0.008, cKDTree(q[large[parts]][::7]).query(q[near], workers=-1)[0])
    by = 1.0 + 0.6 * lining * ramp(0.50, 0.26, p.L)
    p.L, p.ab = p.L * by, p.ab * by[..., None]
    p.dye(RED, 0.6, lining * ramp(0.42, 0.28, p.L), least=0.3)


MENDED = {'nug': _mass}
