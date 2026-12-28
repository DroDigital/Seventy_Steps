"""
The Hound's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import lab, ramp

SOCKETS = ((0.0535, 0.7795, 0.521), 0.0215), ((-0.0262, 0.7790, 0.523), 0.0210)  # (the middle of the black in each, how far to its rim)
LIGHT, DEEP = (0x3e, 0xff, 0xa8), (0x04, 0x4a, 0x2c)  # the phosphorescence at its heart, and where it dies on the black


def _hound(p):
    """“leering sentiently at me with phosphorescent sockets” (The Hound): both came black. A green light stands in the depth of each and dies before the rim."""
    heart, dying = lab(np.array(LIGHT, np.float32)), lab(np.array(DEEP, np.float32))
    for middle, wide in SOCKETS:
        d = np.linalg.norm(p.at[0] - np.asarray(middle, np.float32), axis=-1) / wide
        dark = 1.0 - ramp(0.20, 0.42, p.L)  # (the bone of the rim is not lit)
        near = 1.0 - ramp(0.10, 0.62, d)
        over = (1.0 - ramp(0.45, 0.95, d)) * dark
        colour = dying + (heart - dying) * near[..., None]
        grain = 1.0 + 1.6 * (p.L - 0.18)  # (the ball the generator set there still shows in it)
        p.L = p.L + (colour[..., 0] * np.clip(grain, 0.85, 1.1) - p.L) * over
        p.ab = p.ab + (colour[..., 1:] - p.ab) * over[..., None]


MENDED = {'the_hound': _hound}
