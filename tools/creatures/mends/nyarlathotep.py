"""
The Black Pharaoh's crown (tools/creatures/wear_retouch.py), which the thing that was in him holds out on one of its hands (nyarlathotep_eldritch).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

GOLD, DEEPER = (238, 186, 84), (226, 168, 66)  # of the tall crown and the band at his brow, and of the crown it stands in
CLASP = 0.034  # half as wide as the clasp at the band's middle, which the body's own crown has not


def _beside(q, n):
    """Where on the band the gold is that would lie under the clasp: as far to the side of its edge as the place is within it."""
    x = 2.0 * CLASP - np.abs(q[:, 0])
    to = np.stack([np.where(q[:, 0] < 0.0, -x, x), q[:, 1], 0.127 - 0.2 * (x - 0.03)], 1)
    return to, np.broadcast_to(np.array([0.0, 0.0, 1.0]), n.shape)


def _crown(p):
    """“crowned with a golden pshent that glowed with inherent light” (The Dream-Quest of Unknown Kadath). It was made as the painted reliefs have it, the crown
    of the north red, faded to rose behind, and that of the south white: all of it is gold, as the band already was. White is lighter than gold can be."""
    q, _ = p.at
    y = q[..., 1]
    high = ramp(0.606, 0.618, y)
    red = ramp(0.034, 0.050, p.ab[..., 0]) * ramp(0.430, 0.440, y) * (1.0 - high)
    low = np.maximum(red, high * p.hue(24, 40) * ramp(0.05, 0.09, p.strength))  # (and the tall blade of it, and its rim)
    pale = high * (1.0 - low)
    p.L = p.L + (0.88 + (p.L - 0.93) * 1.35 - p.L) * pale
    p.evened(0.70, 0.85, low, wide=0.10)
    p.dye(GOLD, 0.94, ramp(0.352, 0.362, y) * (1.0 - low), least=0.25)
    p.dye(DEEPER, 0.94, low, least=0.25)
    p.taken(ramp(CLASP, 0.9 * CLASP, np.abs(q[..., 0])) * ramp(0.376, 0.384, y) * ramp(0.488, 0.480, y) * ramp(0.10, 0.11, q[..., 2]), _beside)


MENDED = {'nyarlathotep_crown': _crown}
