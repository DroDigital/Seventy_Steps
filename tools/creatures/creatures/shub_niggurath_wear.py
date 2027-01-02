"""
Shub-Niggurath's originals where they lie on her (tools/creatures/wear.py): the mass, her legs, ropes, mouths and two horns, and the ropes she hangs from,
each laid as shub_niggurath_whole.py lays it. Her veils have a page of their own.
"""

from __future__ import annotations

import shub_niggurath_pieces as pieces
import shub_niggurath_whole as whole
from wear_bodies import Body
from wear_laid import laid_by, original


def laid(mod, sk):
    out = []
    for _, kind, place, _ in whole.laid():
        name = 'rope' if kind == 'root' else kind
        out.append(laid_by(original(pieces.FROM[name]), lambda p, name=name, place=place: place(pieces._faced(name, p))))
    return Body(out, mod.HEIGHT, apart=True)
