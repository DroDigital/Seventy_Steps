"""
What the dressing tool is told of the Black Pharaoh (tools/creatures/wear.py): his pshent is the generator's own, in gold (mends/nyarlathotep.py), and lit of
itself all over. The filaments in the glass he carries are his painter's.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

CROWN = ((0.0, 2.27, -0.05), 0.33)  # a ball about it, clear of his brows


def glowing(rgb, pos, way):
    """“a golden pshent that glowed with inherent light”: the more the lighter it is, and more toward its top. (Where it gleams it is nearly white.)"""
    r, g, b = rgb.T
    gold = np.maximum(ramp(1.35, 1.75, r / np.maximum(b, 0.02)) * ramp(0.24, 0.50, g), ramp(0.60, 0.72, g))
    here = ramp(CROWN[1], 0.93 * CROWN[1], np.linalg.norm(pos - CROWN[0], axis=1)) * ramp(1.995, 2.010, pos[:, 1])
    return (0.74 + 0.16 * ramp(2.10, 2.50, pos[:, 1])) * gold * here


DROPPED = {'base': [CROWN]}
LIT = {'base': glowing}
