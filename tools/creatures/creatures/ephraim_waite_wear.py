"""
Ephraim Waite's original where it lies on her (tools/creatures/wear.py). The eldritch skin is "Asenath's rotting carcass". Her painter had greyed her flesh
already on the first page, which now is the generator's own, ruddy and alive; so on the second all her flesh takes the painter's colour, in the original's
light and at its grain, and not only the blotches (wear_skins.py).
"""

from __future__ import annotations

import tripo_paint as tp


def flesh(col, _to):
    """How much each of the original's colours is her flesh's: ruddy, and lighter than her hair. Her clothes are blue-black."""
    return tp.ramp(0.17, 0.27, tp.luma(col)) * tp.ramp(0.08, 0.2, (col[..., 0] - col[..., 2]) / (col.mean(-1) + 0.05))


WHOLLY = {'eldritch': flesh}
