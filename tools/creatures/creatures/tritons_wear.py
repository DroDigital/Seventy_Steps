"""
The triton's originals where they lie on it (tools/creatures/wear.py): the body, its waist evened and its fluke widened, and the conch in its right hand.
"""

import tritons_body as made_by
import tritons_conch as conch
from wear_bodies import Body, whole
from wear_set import set_by


def laid(mod, sk):
    return Body([whole(made_by.made()), set_by('tritons_conch', conch.laid_at, conch.LONG)], mod.HEIGHT, apart=True)
