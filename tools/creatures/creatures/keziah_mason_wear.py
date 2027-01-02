"""
Keziah Mason's original where it lies on her (tools/creatures/wear.py), and what of her is none of it: the knife and the bowl made by hand
(keziah_mason_held.py), whose guard and whose handles lie so near her fingers that they would else be dressed in her skin.
"""

import numpy as np

import keziah_mason_held as held
from wear_bodies import Body, whole
from wear_set import on_mesh

HANDMADE = ('knife', 'bowl')  # “a gleaming, grotesque-hafted knife” and a “pale metal bowl”: metal and a dark haft, not to go with the hands that hold them


def laid(mod, sk):
    made = held.made()
    first = np.cumsum([0] + [len(m['points']) for m in made])
    by_hand = on_mesh(np.concatenate([m['points'] for m in made]), np.concatenate([np.asarray(m['tris'], int) + n for m, n in zip(made, first)]), 0.002)
    out = Body([whole(mod.made())], mod.HEIGHT)
    out.laid.told = lambda mid: np.where(by_hand(mid), -2, -1)
    return out
