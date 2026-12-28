"""
The Yithian's originals where they lie on it (tools/creatures/wear.py): each shell's as shelled.py kept it, but for the skin, which was drawn as one from the
cone and the ringed tube laid four times, and at every place wears whichever of the five is there.
"""

from __future__ import annotations

import yithian_whole as race
from wear_bodies import Body
from wear_laid import of_whole, original
from wear_set import fused
from wear_source import Carried

PIECES = tuple('yithian_' + p for p in ('claw', 'cone', 'feeler', 'flower', 'head2', 'limb3', 'trumpet', 'weapon'))


def shells(whole, pieces=PIECES):
    """The originals of every shell, and which of them its skin is of."""
    out, at = of_whole(whole, pieces), whole.names.index('skin')
    (P, N, _, R), what, _ = race._skin_cloud()
    skin = [at] + [len(out) + k for k in range(int(what.max()))]
    for k, place in enumerate(skin):
        on = what == k
        made = Carried(original('yithian_limb3' if k else 'yithian_cone'), P[on], N[on], R[on])
        out[place:place + 1] = [made]
    return out, skin


def laid(mod, sk):
    out, skin = shells(sk.whole())
    return fused(Body(out, mod.HEIGHT, apart=True), skin)
