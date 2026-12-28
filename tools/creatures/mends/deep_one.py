"""
The Deep One's picture, which the eldritch one wears too (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp


def _deep_one(p):
    """“their predominant colour was a greyish-green, though they had white bellies … At the sides of their necks were palpitating
    gills” (The Shadow over Innsmouth). It came slate blue; its gills stay red."""
    q, n = p.at
    red = p.hue(28, 62) * ramp(0.030, 0.050, p.strength) * ramp(0.735, 0.755, q[..., 1])  # (one stray thread of them lay under its arm, below the neck)
    belly = ramp(0.35, 0.75, n[..., 2]) * (1.0 - ramp(0.075, 0.12, np.abs(q[..., 0]))) * ramp(0.42, 0.50, q[..., 1]) * (1.0 - ramp(0.80, 0.84, q[..., 1]))
    p.dye((110, 122, 93), 0.78, (1.0 - red) * (1.0 - belly))
    p.dye((204, 204, 186), 0.60, belly * (1.0 - red)).light(1.12, belly * (1.0 - red))


MENDED = {'deep_one': _deep_one}
