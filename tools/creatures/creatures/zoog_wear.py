"""
What the zoog's original has of its own (tools/creatures/wear.py): “one sees their weird eyes long before one can discern their small, slippery brown outlines”
(The Dream-Quest of Unknown Kadath). The generator's own amber eyes, with their dark slits, catch what light there is, so that they are what is found of it.
Where the tail it was generated with was cut off, the warty hide of its back just above lies turned down over the stump: there it would else be drawn in from
the rim to a point.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import zoog_body as made_by
from wear_bodies import Body
from wear_laid import onto
from wear_lit import eyeballs
from wear_source import Source

BALLS = [((0.058, 0.4, 0.231), 0.032), ((-0.058, 0.4, 0.231), 0.032)]
LIT = {'base': eyeballs(BALLS, 0.40)}
LEFT = 0.004  # metres off its closed skin that what is left of the original may be
BARE = 0.0025  # and off what is left: farther, the stump has nothing of the generator's
BACK = (-0.080, 0.165, -0.170), (0.130, 0.330, 0.0)  # the box that hide lies in
DOWN = 0.132  # and how far it is let down


def _stump(b, left):
    """The hide laid over the stump: (points, triangles, their places on the texture)."""
    skin, quads = made_by.shaped()
    some = left & ((b.P > BACK[0]) & (b.P < BACK[1]))[b.T].all((1, 2))
    which, tris = np.unique(b.T[some], return_inverse=True)
    p = b.P[which] - [0.0, DOWN, 0.0]
    p[:, 2] = np.minimum(p[:, 2], -0.105)  # (behind it, or the nearest of the skin were its belly)
    p = onto(p, cKDTree(skin), np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]]))
    tris = tris.reshape(-1, 3)
    bare = cKDTree(b.P[b.T[left]].mean(1)).query(p[tris].mean(1), workers=-1)[0] > BARE
    return p, tris[bare], b.UV[some][bare]


def laid(mod, sk):
    b = made_by.made()
    left = cKDTree(made_by.shaped()[0]).query(b.P[b.T].mean(1), workers=-1)[0] < LEFT
    P, T, UV = _stump(b, left)
    body = Source('zoog', np.concatenate([b.P, P]), np.concatenate([b.T[left], T + len(b.P)]), np.concatenate([b.UV[left], UV]))
    return Body([body], mod.HEIGHT)
