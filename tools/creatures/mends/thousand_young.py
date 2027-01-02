"""
The Thousand Young's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import lab, ramp

SPOTS = (-0.123, 0.610, 0.510), (-0.092, 0.632, 0.5405), (-0.057, 0.6465, 0.542), (0.0635, 0.650, 0.540), (0.093, 0.634, 0.547), (0.138, 0.603, 0.505)
WIDE = 0.0150, 0.0160, 0.0185, 0.0180, 0.0150, 0.0145  # how far each goes from its middle: the generator's own were a third of that
BALLS = (-0.0876, 0.599, 0.526), (0.1115, 0.597, 0.524)  # two bare knobs of its hide under them, which shone like a second pair of eyes
DULL = 0.16  # the light of the hide about them
PALE, WAXEN = (246, 242, 226), (204, 193, 158)  # the generator's spots at their middle and at their edge


def _young(p):
    """“The Black Goat of the Woods with a Thousand Young!” (The Whisperer in Darkness): it came grey. The tale says no more of them; the sheet gives them six
    lidless pale spots in a row across the brow, and the generator's own there were too small to be seen but from an arm's length: they are as they were, grown."""
    p.blackened(0.76, 0.65)
    for at in BALLS:
        p.L = p.L + (np.minimum(p.L, DULL + 0.2 * (p.L - DULL)) - p.L) * p.ball(at, 0.036)
    far = [np.linalg.norm(p.at[0] - np.array(at, np.float32), axis=-1) / wide for at, wide in zip(SPOTS, WIDE)]
    p.light(1.0 - 0.8 * (1.0 - ramp(1.05, 1.5, np.min(far, axis=0))))  # (the black they are sunk in)
    middle, edge = lab(np.array(PALE, np.float32)), lab(np.array(WAXEN, np.float32))
    for d in far:
        on = 1.0 - ramp(0.88, 1.0, d)
        colour = middle + (edge - middle) * ramp(0.35, 1.0, d)[..., None]
        p.L = p.L + (colour[..., 0] - p.L) * on
        p.ab = p.ab + (colour[..., 1:] - p.ab) * on[..., None]


MENDED = {'thousand_young': _young}
