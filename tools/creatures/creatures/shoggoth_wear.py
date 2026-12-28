"""
The shoggoth's originals where they lie on it (tools/creatures/wear.py): the mound as it was closed; and on its six pseudopods, which were made in code, the
tentacle the Elder Shoggoth's are dressed in. Its eyes and its throat are the repository's own.
"""

from __future__ import annotations

import shoggoth_body as bd
from shoggoth_boss_wear import mound, tentacles
from wear_bodies import Body


def laid(mod, sk):
    return Body([mound(bd)] + tentacles(bd.POD_SPECS), mod.HEIGHT, apart=True)
