"""
The picture of the dweller of K'n-yan (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

from wear_retouch import ramp

BLUE = 40, 60, 104  # what the scrolls on its breast are woven in


def _kn_yan_dweller(p):
    """Its “long dark blue patterned robe” (its sheet): blue only before and at its left, black at its right and down its back, and all of it so dark that by
    night neither the scrolls nor the folds were to be seen. One blue cloth all round, let up, most where it was darkest; each scroll and fold stands as it
    was made, and the gold, the skin and the hair as they came."""
    q, _ = p.at
    cloth = (1.0 - p.hue(68, 75) * ramp(0.012, 0.030, p.strength)) * ramp(0.58, 0.48, p.L) * ramp(0.873, 0.862, q[..., 1]) * ramp(0.040, 0.050, q[..., 1])
    p.evened(0.25, 0.6, cloth, wide=0.06, most=1.7)
    p.light(1.02 + 0.26 * ramp(0.20, 0.33, p.L), cloth)  # (the scrolls more than the ground between them)
    p.dye(BLUE, 0.65, cloth, least=0.12)


MENDED = {'kn_yan_dweller': _kn_yan_dweller}
