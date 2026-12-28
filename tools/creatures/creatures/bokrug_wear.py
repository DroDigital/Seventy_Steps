"""
Bokrug's originals where they lie on him (tools/creatures/wear.py): the body, the fin, and each strand of his weed, which is one of the bunch's fronds
straightened and laid along the strand's line. The generator made the living lizard: he wears its picture once he is woken. Till then he is "a sea-green stone
idol chiselled in the likeness of Bokrug", which his painter cuts out of that picture's own light and dark, wart by wart, at its full grain.
"""

from __future__ import annotations

import bokrug_body as body
import bokrug_fin as fin
import bokrug_weed as weed
from mesh_ops import normals
from wear_bodies import Body, whole
from wear_laid import original
from wear_source import Carried

SHOWN = 'woken'  # (wear_skins.py)
REPAINTED = ('base',)
_EYE = body.at(*body.EYE)
EYES = {'woken': [((side * _EYE[0], *_EYE[1:]), 1.08 * body.BALL * body.SIZE) for side in (1.0, -1.0)]}  # (wear_lit.py: the generator left them blank, and
# an idol's may be: a living beast's see)


def strand(name):
    of, raw = weed._dressed(name)
    on, across, off = weed._on(name, of[:, 0])
    stands = on + of[:, 1:2] * across + of[:, 2:3] * off
    tris = weed._frond(weed.STRANDS[name][0]).T
    mirrored = list(weed.STRANDS).index(name) % 2 == 1  # (as `_dressed` lays them: every other one flipped)
    return Carried(original('bokrug_weed'), stands, normals(stands, tris[:, ::-1] if mirrored else tris), raw)


def laid(mod, sk):
    return Body([whole(body.made()), whole(fin.made()), *(strand(name) for name in weed.STRANDS)], mod.HEIGHT, apart=True)
