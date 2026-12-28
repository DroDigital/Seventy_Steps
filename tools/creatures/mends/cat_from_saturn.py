"""
The picture of the cat from Saturn (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

TIP = (0.150, 0.216, -0.644)  # the last of its tail


def _up_the_tail(q, n):
    return q + np.array([0.0, -0.035, 0.062]), n


def _cat(p):
    """“the very large and peculiar cats from Saturn” (The Dream-Quest of Unknown Kadath), of whom the tale gives no colour and the sheet a deep black: the tail's tip
    came white, as a house cat's may."""
    p.healed(p.ball(TIP, 0.052, 0.35), _up_the_tail)


MENDED = {'cat_from_saturn': _cat}
