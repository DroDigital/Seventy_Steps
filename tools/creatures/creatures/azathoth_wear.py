"""
Azathoth's originals where they lie on him (tools/creatures/wear.py): the sprawl and the smaller one tipped on it, four domes, eight mouths and twelve ropes,
each laid as azathoth_whole.py lays it.
"""

from __future__ import annotations

import numpy as np

import azathoth_whole as whole
from wear_bodies import Body
from wear_laid import laid_by, original


def _forward(p):
    """The mouth as azathoth_pieces.py has it: it was made looking along +x."""
    return np.stack([-p[:, 2], p[:, 1], p[:, 0]], 1)


def laid(mod, sk):
    out = []
    for _, kind, place, _ in whole.laid():
        out.append(laid_by(original('azathoth_' + kind), (lambda p, place=place: place(_forward(p))) if kind == 'mouth' else place))
    return Body(out, mod.HEIGHT, apart=True)
