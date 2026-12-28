"""
The wamp's originals where they lie on it (tools/creatures/wear.py): the trunk where it hangs, without the legs, the fangs and the curl that were pared off
it, and the one leg made alone, drawn out along the line of each of the eight (wamp_legs.py).
"""

from __future__ import annotations

from scipy.spatial import cKDTree

import wamp_body as made_by
import wamp_legs as legs
from wear_bodies import Body
from wear_laid import laid_by, original
from wear_lit import eyeballs
from wear_source import Source

LIT = {'base': eyeballs([((side * 0.083, 0.388, 0.398), 0.028) for side in (1.0, -1.0)], 0.35)}  # its eyes as the generator made them, to be found in the dark
LEFT = 0.004, 0.006  # metres past its own girth, and off its pared skin, that what is left of the trunk may be (made_by._kept)


def trunk():
    b = made_by.made()
    mid = b.P[b.T].mean(1)
    keep = made_by._outside(made_by.raw(mid)) < LEFT[0]
    keep[keep] = cKDTree(made_by.pared()[0]).query(mid[keep], workers=-1)[0] < LEFT[1]
    return Source('wamp', made_by.sling(b.P), b.T[keep], b.UV[keep])


def leg(side):
    return laid_by(original('wamp_leg'), lambda p: legs.lay(side, p), keep=lambda p: p[:, 1] < legs.CUT)


def laid(mod, sk):
    return Body([trunk(), *(leg(side) for side in legs.SIDES)], mod.HEIGHT, apart=True)
