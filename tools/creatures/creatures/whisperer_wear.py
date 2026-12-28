"""
The Whisperer's original where it lies on him (tools/creatures/wear.py). The table and the machines on it, which the repository's code made, are dressed in the
matter of other originals (whisperer_paint.py `_table`): iron, glass and varnish, whose colours are their own and are not to be brought to his chair's.
"""

import whisperer_body as made_by
from wear_bodies import Body, whole


def laid(mod, sk):
    mod.MATCHED = True
    return Body([whole(made_by.made())], mod.HEIGHT)
