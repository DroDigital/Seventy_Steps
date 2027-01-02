"""
The night-gaunt's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import lab, ramp

BLACK = (13, 14, 18)  # the oily black of the blank
SHEEN = 0.085  # how much lighter it is, at the most, where the sky lies on its brow


def _night_gaunt(p):
    """“shocking and uncouth black beings with smooth, oily, whale-like surfaces”, “no faces at all”, “only a suggestive blankness where a face ought to be” (The
    Dream-Quest of Unknown Kadath). Its back and its tail came pale grey; and on the blank there stood the lights of two windows, one high and one low, that
    looked out of it like the eyes of a broken skull. The blank is one black, with a single broad breath of a sheen on its brow, and the crown over it is no
    paler than the horns."""
    p.evened(0.27, 0.55, wide=0.05)
    p.blackened(0.86, 0.9)
    x, y, z = np.moveaxis(p.at[0], -1, 0)
    half = np.clip(0.008 + 0.65 * (y - 0.807), 0.0, 0.0295)  # (how far the blank goes to either side within its rim: to a point at the chin)
    blank = ramp(half + 0.001, half - 0.002, np.abs(x + 0.003)) * ramp(0.15, 0.18, z) * ramp(0.932, 0.915, y)
    black = lab(np.array(BLACK, np.float32))
    p.over(black[0] + SHEEN * np.exp(-(x / 0.017) ** 2 - ((y - 0.893) / 0.020) ** 2), black[1:], blank)
    p.light(0.62, ramp(0.90, 0.915, y) * ramp(0.040, 0.030, np.abs(x)) * (1.0 - blank))


MENDED = {'night_gaunt': _night_gaunt}
