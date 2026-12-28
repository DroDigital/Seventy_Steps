"""
The picture of the Order's priest (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

GOLD = (226, 196, 134)  # whitish gold
BRIM = 0.763  # the tiara stands on the head from here up, the body one high


def _dagon_priest(p):
    """“some of them had tall tiaras of that nameless whitish-gold metal”; “The material seemed to be predominantly gold, though a weird lighter lustrousness
    hinted at some strange alloy” (The Shadow over Innsmouth). The rim and the chased figures came gold and the ground they stand on a white enamel: all of it
    is the one pale metal, the ground paler than the rest, and every light on it as it was."""
    y = p.at[0][..., 1]
    tiara = ramp(BRIM - 0.003, BRIM + 0.003, y)
    p.dye(GOLD, 0.62, tiara * (1.0 - 0.75 * ramp(0.05, 0.09, p.strength)))


MENDED = {'dagon_priest': _dagon_priest}
