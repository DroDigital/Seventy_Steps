"""
Cthulhu's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

EYES = (((0.0595, 0.7500, 0.2475), 0.0175), ((0.0440, 0.7310, 0.2700), 0.0135), ((0.0710, 0.7335, 0.2215), 0.0135))  # cthulhu_source.py, `EYES`: his left's


def _cthulhu(p):
    """“the green, sticky spawn of the stars”, “its gelatinous green immensity” (The Call of Cthulhu): it came grey, and dull. Its weed stays yellow."""
    eyes = [((side * x, y, z), r) for (x, y, z), r in EYES for side in (1.0, -1.0)]
    slits = np.max([p.ball(at, 2.6 * r, 0.3) for at, r in eyes], 0) * np.maximum(ramp(0.58, 0.68, p.L), ramp(0.055, 0.075, p.strength))
    weed = p.hue(95, 45) * ramp(0.034, 0.050, p.strength) * (1.0 - slits)
    p.dye((86, 112, 78), 0.72, 1.0 - weed)
    p.L = np.maximum(0.40 + (p.L - 0.385) * 1.42, 0.35 * p.L)
    # his six eyes are balls set in here: the slits that were painted for them go out, and it is darker and wet close about each
    p.ab = p.ab * (1.0 - 0.7 * slits)[..., None]
    p.L = p.L + (np.minimum(p.L, 0.26) - p.L) * slits
    about = np.max([p.ball(at, 1.5 * r, 0.6) for at, r in eyes], 0)
    p.L = p.L * (1.0 - 0.55 * about)


MENDED = {'cthulhu': _cthulhu}
