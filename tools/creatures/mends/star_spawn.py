"""
The star-spawn's pictures (tools/creatures/wear_retouch.py): the body, and the one arm it wears eight times over. They came of two hides, a grey one that goes
to pink under its face and a blue-green one: they are one.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

from wear_retouch import ramp

GREEN, CREAM = (80, 105, 73), (182, 177, 134)
CROWN = 0.72  # of its height: from here up the pale stripe runs, about its middle


def _body(p):
    """“the green, sticky spawn of the stars” (The Call of Cthulhu), of whose kin it is: every fold as wet as it came, the stripe down its crown cream. The hide
    beside the stripe and the mantle behind came nearly white, and by any light were a stone's: they are held back a little, their gleams are not."""
    q = p.at[0]
    off = np.abs(q[..., 0] - 0.0125)
    stripe = ramp(CROWN, CROWN + 0.03, q[..., 1]) * ramp(0.10, 0.07, off) * p.hue(75, 45) * ramp(0.42, 0.56, p.L)
    bald = ramp(0.44, 0.54, q[..., 1]) * np.maximum(ramp(0.02, -0.08, q[..., 2]), ramp(0.12, 0.09, off))  # (not the wet folds beside them)
    p.light(0.84, bald * (1.0 - stripe), about=0.74)
    p.dye(GREEN, 0.72, 1.0 - stripe)
    p.light(0.88, stripe).dye(CREAM, 0.85, stripe)


def _brown(p, wide=0.10):
    """How brown each texel of the arm is in the large, 0..1: the mean of it `wide` about, so that a pale sucker in the brown is of its underside too."""
    q = p.at[0]
    at = (q - q.reshape(-1, 3).min(0)) / wide
    cell = np.round(at).astype(np.int64)
    size = cell.reshape(-1, 3).max(0) + 1
    flat = np.ravel_multi_index(cell.reshape(-1, 3).T, size)
    warm, count = (gaussian_filter(np.bincount(flat, v.ravel().astype(float), size.prod()).reshape(size), 0.6) for v in (p.hue(62, 46) * p.laid, p.laid))
    return map_coordinates(warm / np.maximum(count, 1e-6), at.reshape(-1, 3).T, order=1, mode='nearest').reshape(p.L.shape)


def _arm(p):
    """The same green to its roots: its back came a sea blue, and slate where it is cut off, which is as light now as the rest of it. What is black in it (a
    wart's shadow, a rag of black once it lies along an arm) is a dark green. Its underside stays brown and its suckers cream."""
    back = ramp(0.62, 0.38, _brown(p)) * (1.0 - 0.7 * p.hue(62, 46))
    p.evened(0.45, 0.55, back, wide=0.30, most=2.0)
    p.L = p.L + 0.65 * np.clip(0.32 - p.L, 0.0, None) * back
    p.dye(GREEN, 0.76, back)


MENDED = {'star_spawn': _body, 'star_spawn_arm': _arm}
