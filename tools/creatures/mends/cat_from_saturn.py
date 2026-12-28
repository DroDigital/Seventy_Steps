"""
The picture of the cat from Saturn (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

VIOLET = (104, 98, 176)
TIP = (0.150, 0.216, -0.644)  # the last of its tail


def _up_the_tail(q, n):
    return q + np.array([0.0, -0.035, 0.062]), n


def _cat(p):
    """“the very large and peculiar cats from Saturn” (The Dream-Quest of Unknown Kadath), of whom the tale gives no colour and the sheet a deep black: the tail's tip
    came white, as a house cat's may. “The violet stays in the eyes' paint, unlit” (the sheet): it was so strong that a lantern turned it to a hot magenta and
    drowned the slits; it is greyer and bluer, as light as it was, and the slits are black."""
    p.healed(p.ball(TIP, 0.052, 0.35), _up_the_tail)
    q = p.at[0]
    eyes = p.hue(305, 45) * ramp(0.055, 0.090, p.strength) * ramp(0.77, 0.79, q[..., 1]) * ramp(0.90, 0.88, q[..., 1]) * ramp(0.30, 0.40, q[..., 2])
    p.dye(VIOLET, 0.55, eyes)


MENDED = {'cat_from_saturn': _cat}
