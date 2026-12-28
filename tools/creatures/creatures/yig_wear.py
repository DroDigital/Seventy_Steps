"""
Yig's originals where they lie on him (tools/creatures/wear.py): the serpent-man's torso, and the two wings of the body made before it. The coil he rises
out of, his tail and its rattle and his tongue are the repository's own; the coil and the torso are one skin, and each place of it wears what is there.
"""

from __future__ import annotations

import numpy as np

import yig_body as body_
import yig_pieces as pieces
import yig_wings as wings
from wear_bodies import Body, whole
from wear_set import Set, on_mesh, some


def _wing(side):
    """The body made before, but for all that is not its wing on `side`."""
    def keep(p):
        far = np.abs(p[:, 0])
        arm = (far < 0.36) & (p[:, 1] < 0.6) & (p[:, 2] > wings.ARM_Z)
        corner = (far < wings.CORNER[0]) & (p[:, 1] < wings.CORNER[1])
        return (far > wings.INNER) & (p[:, 1] > wings.LOW) & ~arm & ~corner & (np.sign(p[:, 0]) == side)
    return Set(some(wings._source(), keep), lambda p: wings._set(p, side))


def laid(mod, sk):
    made = pieces.made()
    first = np.cumsum([0] + [len(m['points']) for m in made])
    tongue = on_mesh(np.concatenate([m['points'] for m in made]), np.concatenate([np.asarray(m['tris'], int) + n for m, n in zip(made, first)]), 0.01)
    out = Body([whole(body_.made()), _wing(1.0), _wing(-1.0)], mod.HEIGHT)
    out.laid.told = lambda mid: np.where(tongue(mid), -2, -1)
    return out
