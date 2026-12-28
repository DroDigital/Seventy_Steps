"""
The Gnoph-keh's original where it lies on it (tools/creatures/wear.py). The middle limbs and the horn, which the repository's code made, are painted in the
picture's own colours (gnoph_keh_paint.py) and need no bringing to them.
"""

import gnoph_keh_body as made_by
from wear_bodies import Body, whole


def laid(mod, sk):
    mod.MATCHED = True
    return Body([whole(made_by.made())], mod.HEIGHT)
