"""
The Man of Leng's originals where they lie on him (tools/creatures/wear.py): his body, and the spear and the torch as man_of_leng_arms.py set them in his
fists.
"""

import man_of_leng_arms as arms
from wear_bodies import Body, whole
from wear_set import set_by


def laid(mod, sk):
    held = [set_by(f'man_of_leng_{kind}', lambda p, kind=kind: arms.place(p, kind, mod.J)) for kind in ('spear', 'torch')]
    return Body([whole(mod.made()), *held], mod.HEIGHT, apart=True)
