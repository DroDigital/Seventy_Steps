"""
Azathoth's originals where they lie on him (tools/creatures/wear.py): the sprawl and the smaller one tipped on it, four domes, eight mouths and twelve ropes,
each laid as azathoth_whole.py lays it. Where one of the others shows down in a mouth it is swallowed (azathoth_throats.py): dark, by the repository's own brush.
"""

from __future__ import annotations

import numpy as np

import azathoth_whole as whole
from azathoth_throats import swallowed
from wear_bodies import Body
from wear_laid import laid_by, original
from wear_set import but_for

MATCHED = True  # (what goes down his mouths is not to be brought to the light of the skin it goes over into)


def _forward(p):
    """The mouth as azathoth_pieces.py has it: it was made looking along +x."""
    return np.stack([-p[:, 2], p[:, 1], p[:, 0]], 1)


def laid(mod, sk):
    out, others = [], []
    for k, (_, kind, place, _) in enumerate(whole.laid()):
        out.append(laid_by(original('azathoth_' + kind), (lambda p, place=place: place(_forward(p))) if kind == 'mouth' else place))
        if kind != 'mouth':
            others.append(k)
    return but_for(Body(out, mod.HEIGHT, apart=True), lambda q: swallowed(q) > 0.5, others)
