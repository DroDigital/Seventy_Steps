"""
The shoggoth's originals where they lie on it (tools/creatures/wear.py): the mound as it was closed; and on its six pseudopods, which were made in code, the
tentacle the Elder Shoggoth's are dressed in. Its pustules and its throat are the repository's own, in matter of the generator's (shoggoth_paint.py); the eyes
the generator made all over it are lit where they are green, as the pustules are.
"""

from __future__ import annotations

import shoggoth_body as bd
from shoggoth_boss_wear import code_made, lit, mound, tentacles
from wear_bodies import Body
from wear_set import by_place

DROPPED = {'base': ...}
LIT = {'base': lit}


def laid(mod, sk):
    mod.MATCHED = True  # (as shoggoth_boss_wear.py)
    return by_place(Body([mound(bd)] + tentacles(bd.POD_SPECS), mod.HEIGHT, apart=True), code_made(bd))
