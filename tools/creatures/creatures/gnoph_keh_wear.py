"""
The Gnoph-keh's original where it lies on it (tools/creatures/wear.py): all over it, its horn and its middle limbs too (gnoph_keh_body.py `made`).
"""

import gnoph_keh_body as made_by
from wear_bodies import Body, whole


def laid(mod, sk):
    return Body([whole(made_by.made())], mod.HEIGHT)
