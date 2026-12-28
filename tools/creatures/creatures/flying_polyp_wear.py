"""
The flying polyp's original where it lies on it (tools/creatures/wear.py): the one body, brought to its height and its breadth. Its tendrils and the pads
it stands on are the repository's own.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import flying_polyp_body as body
from wear_bodies import Body
from wear_source import Source


def drawn_in(points, surface):
    """How much the surface drawn on the body was brought in towards its middle to keep within its breadth (flying_polyp_kit.py, `closed_tripo`): what lays
    the generated points nearest it."""
    r = np.random.default_rng(1)
    some, on = points[r.permutation(len(points))[:120000]], surface[r.permutation(len(surface))[:4000]]
    each = np.linspace(0.84, 1.0, 33)
    return each[np.argmin([np.median(cKDTree(some * [k, 1.0, k]).query(on, workers=-1)[0]) for k in each])]


def laid(mod, sk):
    raw, (across, up) = body.whole(), body.scales()
    p = (raw.P - [0.0, raw.P[:, 1].min(), 0.0]) * [across, up, across]
    k = drawn_in(p, body.body()[0])
    return Body([Source('flying_polyp', p * [k, 1.0, k], raw.T, raw.UV)], mod.HEIGHT)
