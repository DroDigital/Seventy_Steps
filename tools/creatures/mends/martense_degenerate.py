"""
The Martense degenerate's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

from wear_retouch import ramp

LEFT = (0.0262, 0.8485)  # the middle of its left eye, seen from ahead
BROWN = (106, 60, 36)


def _martense_degenerate(p):
    """“One eye was blue, the other brown. They were the dissimilar Martense eyes of the old legends” (The Lurking Fear): the brown one came amber. Its iris goes brown,
    and as dark as that is; its pupil and the light in it stay, and the blue eye is as it came."""
    q, n = p.at
    amber = p.hue(72, 50) * ramp(0.020, 0.040, p.strength)
    iris = amber * ramp(0.0135, 0.0120, ((q[..., 0] - LEFT[0]) ** 2 + (q[..., 1] - LEFT[1]) ** 2) ** 0.5) * (n[..., 2] > 0.0) * (q[..., 2] > 0.05)
    p.light(0.55, iris, about=0.76).dye(BROWN, 0.90, iris)


MENDED = {'martense_degenerate': _martense_degenerate}
