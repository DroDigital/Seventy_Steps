"""
The Black Pharaoh's crown (tools/creatures/wear_retouch.py), which the thing that was in him holds out on one of its hands (nyarlathotep_eldritch).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

GOLD, DEEPER = (238, 186, 84), (226, 168, 66)  # of the tall crown and the band at his brow, and of the crown it stands in


def _crown(p):
    """“crowned with a golden pshent that glowed with inherent light” (The Dream-Quest of Unknown Kadath). It was made as the painted reliefs have it, the crown
    of the north red, faded to rose behind, and that of the south white: all of it is gold, as the band already was. White is lighter than gold can be."""
    q, _ = p.at
    y = q[..., 1]
    high = ramp(0.606, 0.618, y)
    low = np.maximum(ramp(0.440, 0.448, y) * (1.0 - high), high * p.hue(24, 40) * ramp(0.05, 0.09, p.strength))  # (and the tall blade of it, and its rim)
    pale = high * (1.0 - low)
    p.L = p.L + (0.86 + (p.L - 0.93) * 1.9 - p.L) * pale
    p.evened(0.66, 0.85, low, wide=0.10)
    p.dye(GOLD, 0.94, ramp(0.352, 0.362, y) * (1.0 - low), least=0.25)
    p.dye(DEEPER, 0.94, low, least=0.25)


MENDED = {'nyarlathotep_crown': _crown}
