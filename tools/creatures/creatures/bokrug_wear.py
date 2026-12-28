"""
Bokrug's originals where they lie on him (tools/creatures/wear.py): the body, the fin, and each strand of his weed, which is one of the bunch's fronds
straightened and laid along the strand's line.
"""

from __future__ import annotations

import bokrug_body as body
import bokrug_fin as fin
import bokrug_weed as weed
from mesh_ops import normals
from wear_bodies import Body, whole
from wear_laid import original
from wear_source import Carried


def strand(name):
    of, raw = weed._dressed(name)
    on, across, off = weed._on(name, of[:, 0])
    stands = on + of[:, 1:2] * across + of[:, 2:3] * off
    tris = weed._frond(weed.STRANDS[name][0]).T
    mirrored = list(weed.STRANDS).index(name) % 2 == 1  # (as `_dressed` lays them: every other one flipped)
    return Carried(original('bokrug_weed'), stands, normals(stands, tris[:, ::-1] if mirrored else tris), raw)


def laid(mod, sk):
    return Body([whole(body.made()), whole(fin.made()), *(strand(name) for name in weed.STRANDS)], mod.HEIGHT, apart=True)
