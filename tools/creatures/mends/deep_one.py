"""
The Deep One's picture, which the eldritch one wears too (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

GREEN, WHITE = (110, 122, 93), (204, 204, 186)
BLOOD = (116, 36, 29)  # the gills on its left, where the generator's lamp was


def _deep_one(p):
    """“their predominant colour was a greyish-green, though they had white bellies … At the sides of their necks were palpitating
    gills” (The Shadow over Innsmouth). It came slate blue; its gills stay red, and those on its right, which the generator left in the dark, are as red
    as those on its left."""
    q, n = p.at
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    red = p.hue(28, 62) * ramp(0.030, 0.050, p.strength) * ramp(0.735, 0.755, y)  # (one stray thread of them lay under its arm, below the neck)
    low = 0.03 * ramp(0.072, 0.080, np.abs(x))  # (its armpit is stained with them)
    gills = ramp(0.735, 0.755, y - low) * ramp(0.06, 0.03, z) * ramp(0.015, 0.03, np.abs(x)) * p.hue(25, 50) * ramp(0.008, 0.020, p.strength)
    belly = ramp(0.35, 0.75, n[..., 2]) * (1.0 - ramp(0.075, 0.12, np.abs(x))) * ramp(0.42, 0.50, y) * (1.0 - ramp(0.80, 0.84, y))
    belly = belly * (1.0 - ramp(0.785, 0.795, y) * ramp(0.066, 0.074, np.abs(x)))  # (beside its gills it is the neck's skin)
    red = np.maximum(red, gills)
    p.dye(GREEN, 0.78, (1.0 - red) * (1.0 - belly))
    p.dye(WHITE, 0.60, belly * (1.0 - red)).light(1.12, belly * (1.0 - red))
    flap = p.ball((0.090, 0.808, 0.008), 0.022) * (1.0 - red) * ramp(-0.1, -0.5, n[..., 1])
    p.evened(0.52, 0.9, flap, 0.01, 2.0).dye(GREEN, 0.78, flap)  # (a flap of skin there is so thin that a little of its dark underside is seen from before)
    right = gills * ramp(0.01, -0.01, x)
    p.light(1.25, right).dye(BLOOD, 0.8, right)


MENDED = {'deep_one': _deep_one}
