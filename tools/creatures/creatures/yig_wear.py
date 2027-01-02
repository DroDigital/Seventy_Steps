"""
Yig's originals where they lie on him (tools/creatures/wear.py): the serpent-man's torso, and the two wings of the body made before it. The coil he rises
out of, his tail and its rattle and his tongue are the repository's own; the coil and the torso are one skin, and each place of it wears what is there.
But the trunk is wider at the waist than the torso that was set in it: there the torso's picture lay in torn ends and drawn out to streaks, and its plates
are laid by the painter instead (yig_paint.py `_plates`), whole down into the coil.
"""

from __future__ import annotations

import numpy as np

import yig_body as body_
import yig_paint
import yig_pieces as pieces
import yig_wings as wings
from wear_bodies import Body
from wear_set import Set, on_mesh, some
from wear_source import Source

MATCHED = True  # what is painted of him is the colours of the same pictures
NOWHERE = 9.0  # metres: farther off than anything he wears


def _wing(side):
    """The body made before, but for all that is not its wing on `side`."""
    def keep(p):
        far = np.abs(p[:, 0])
        arm = (far < 0.36) & (p[:, 1] < 0.6) & (p[:, 2] > wings.ARM_Z)
        corner = (far < wings.CORNER[0]) & (p[:, 1] < wings.CORNER[1])
        return (far > wings.INNER) & (p[:, 1] > wings.LOW) & ~arm & ~corner & (np.sign(p[:, 0]) == side)
    return Set(some(wings._source(), keep), lambda p: wings._set(p, side))


class _Torso(Source):
    """The torso, but for his waist, which it does not cover."""

    def asked(self, q, n):
        far, *what = super().asked(q, n)
        return np.where(yig_paint.waist(q, n), NOWHERE, far), *what


def laid(mod, sk):
    made = pieces.made()
    first = np.cumsum([0] + [len(m['points']) for m in made])
    tongue = on_mesh(np.concatenate([m['points'] for m in made]), np.concatenate([np.asarray(m['tris'], int) + n for m, n in zip(made, first)]), 0.01)
    torso = body_.made()
    out = Body([_Torso(torso.creature, torso.P, torso.T, torso.UV), _wing(1.0), _wing(-1.0)], mod.HEIGHT)
    out.laid.told = lambda mid: np.where(tongue(mid), -2, -1)
    return out
