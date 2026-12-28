"""
Cthulhu's original where it lies on him (tools/creatures/wear.py): his flesh, one body (cthulhu_source.py). The feelers, the wings, what hangs on him and the
flaps he bursts open into are the repository's own, and so are the eyes set in it and their lids: those keep the page they were shipped with, for his wings
are read off a picture (docs/creature_models/cthulhu.md, `w1`) that is not kept with the repository.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import cthulhu_eyes as eyes
import cthulhu_source as source
from wear_bodies import Body, whole
from wear_set import on_mesh

KEPT = True  # (wear_kept.py)


def laid(mod, sk):
    body = Body([whole(source.made())], mod.HEIGHT)
    of, own = body.laid.sources[0], [(e['points'], e['tris']) for e in eyes.pieces()]
    skin, first = cKDTree(of.mid), np.cumsum([0] + [len(p) for p, _ in own])
    by_hand = on_mesh(np.concatenate([p for p, _ in own]), np.concatenate([t + n for (_, t), n in zip(own, first)]))
    body.laid.told = lambda q: np.where(by_hand(q) | (skin.query(q, workers=-1)[0] > body.laid.reach), -2, -1)
    return body
