"""
Tsathoggua's originals where they lie on him (tools/creatures/wear.py): the body as grown, without the tail that was cut off it, the hide of his back drawn
down over the stump of it, and the one ear, on both sides of his head. The mouth cut into him and the tongue in it are the repository's own.
"""

from __future__ import annotations

import numpy as np

import tsathoggua_body as made_by
import tsathoggua_ears as ears
from wear_bodies import Body
from wear_set import but_for
from wear_source import Source

PAST = 0.1  # metres behind where the tail was cut that is still his back's
ABOVE = 0.9  # metres above the stump is the hide it wears


def trunk():
    b = made_by.made()
    keep = b.P[b.T].mean(1)[:, 2] > made_by.TAIL['cut'] - PAST
    return Source(b.creature, b.P, b.T[keep], b.UV[keep])


def stump():
    """The warty hide above the tail, laid over the round end that was left where it was cut: what was generated there is the tail itself."""
    b = made_by.made()
    (x, y, z), half = made_by.TAIL['centre'], made_by.TAIL['half']
    q = b.P - [0.0, ABOVE, 0.0]
    out = ((q[:, 0] - x) / half[0]) ** 2 + ((q[:, 1] - y) / half[1]) ** 2
    q[:, 2] = z - half[2] * np.sqrt(np.clip(1.0 - out, 0.0, 1.0))
    tri = b.P[b.T]
    way = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    keep = (out[b.T] < 1.0).all(1) & (tri[:, :, 2].max(1) < 0.0) & (way[:, 2] < -0.4 * np.linalg.norm(way, axis=1))
    return Source(b.creature, q, b.T[keep], b.UV[keep])


def ear(side):
    b = ears.made()
    return Source(b.creature, ears.placed(side), b.T[:, ::side], b.UV[:, ::side])


def laid(mod, sk):
    cut = lambda p: np.abs(made_by.mouth_cut(p)) < made_by.VOXEL  # noqa: E731
    return but_for(Body([trunk(), stump(), ear(1), ear(-1)], mod.HEIGHT), cut)
