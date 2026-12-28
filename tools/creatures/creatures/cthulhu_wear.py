"""
Cthulhu's original where it lies on him (tools/creatures/wear.py): his flesh, one body (cthulhu_source.py). The feelers, the wings, what hangs on him and the
flaps he bursts open into are the repository's own, and so are the eyes set in it and the lids and the brow about them: those keep the page they were
shipped with, for his wings are read off a picture (docs/creature_models/cthulhu.md, `w1`) that is not kept with the repository.
"""

from __future__ import annotations

import numpy as np

import cthulhu_source as source
from wear_bodies import Body, whole
from wear_set import but_for

KEPT = True  # (wear_kept.py)


def eyes(q):
    """Whether places are on one of his six eyes: on the ball itself, before the flesh it is sunk in."""
    on = np.zeros(len(q), bool)
    for _, at, r, _ in source.eyes():
        on |= np.abs(np.linalg.norm(q - at, axis=1) - r) < 0.06 * r
    return on


def laid(mod, sk):
    return but_for(Body([whole(source.made())], mod.HEIGHT), eyes)
