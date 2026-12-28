"""
The Mi-Go's picture (tools/creatures/wear_retouch.py): its body, its head and its legs; the wings are another take's, and as they came. Its second skin wears it too.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

FLESH = (204, 140, 144)  # the pink of its own wings, as light as its legs


def _mi_go(p):
    """“pinkish things about five feet long; with crustaceous bodies” and “a sort of huge, light-red crab” (The Whisperer in Darkness): the cords of its head
    and the upper joints of its legs came duller than its wings, and by a lantern they are what is seen of it first. What is bright on them is an eighth
    brighter and as much fuller in its pink; the hollows between the cords, the belly and the claws stay as they are."""
    q = p.at[0]
    high = ramp(0.20, 0.34, q[..., 1])
    bright = ramp(0.38, 0.56, p.L) * high
    p.dye(FLESH, 0.34, bright)
    p.ab = p.ab * (1.0 + 0.16 * bright)[..., None]
    p.light(1.0 + 0.135 * bright * ramp(0.98, 0.80, p.L))


MENDED = {'mi_go': _mi_go}
