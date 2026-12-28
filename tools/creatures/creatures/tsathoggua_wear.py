"""
Tsathoggua's originals where they lie on him (tools/creatures/wear.py): the body as grown, without the tail that was cut off it, and the one ear, on both sides
of his head. The mouth cut into him and the tongue in it are the repository's own.
"""

from __future__ import annotations

import numpy as np

import tsathoggua_body as made_by
import tsathoggua_ears as ears
from wear_bodies import Body
from wear_set import but_for
from wear_source import Source

PAST = 0.1  # metres behind where the tail was cut that is still his back's


def trunk():
    b = made_by.made()
    keep = b.P[b.T].mean(1)[:, 2] > made_by.TAIL['cut'] - PAST
    return Source(b.creature, b.P, b.T[keep], b.UV[keep])


def ear(side):
    b = ears.made()
    return Source(b.creature, ears.placed(side), b.T[:, ::side], b.UV[:, ::side])


def laid(mod, sk):
    cut = lambda p: np.abs(made_by.mouth_cut(p)) < made_by.VOXEL  # noqa: E731
    return but_for(Body([trunk(), ear(1), ear(-1)], mod.HEIGHT), cut)
