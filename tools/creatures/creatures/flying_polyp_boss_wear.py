"""
The great polyp's original where it lies on it (tools/creatures/wear.py): the one bulb it was grown from, laid once for each of its three sacs. Its
tentacles are the repository's own.
"""

from __future__ import annotations

import flying_polyp_boss_body as body
from wear_bodies import Body
from wear_source import Source


def laid(mod, sk):
    mod.MATCHED = True  # (what is painted of it has the original's own colours: flying_polyp_boss_paint.py)
    raw = body.raw()
    return Body([Source('flying_polyp_boss', body.place(raw.P, sac), raw.T, raw.UV) for sac in body.SACS], mod.HEIGHT)
