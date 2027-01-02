"""
The Ancient Ones' originals where they lie on them (tools/creatures/wear.py): as the kit laid them (ancient_ones_rig.py). But the cloth was generated with its foot
in a heap on the stone it sat on, and here it hangs free over the rim: the heap's crevices, and the line it was cut off the stone along, would be drawn out over
the hem. And at its left side, low down, a stray pipe came out of it, and the side that was cut off along is this repository's: there was nothing of the
generator's to be found there but the torn rims of the hole. So its own folds from right above are turned over and let down over both, and every fold
runs on to the hem.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import ancient_ones_rig as rig
import mesh_ops
import wear_laid
from wear_bodies import Body
from wear_set import fused
from wear_source import Carried

HEAP = 0.262  # of the cloth as generated: what lies under this height is the heap
HOLE = 71.0, 137.0, 0.410  # and under this one, between these bearings (degrees), the hole (a little above where the folds bend out to the pipe)
EASED = 22.0  # degrees to either side of the hole in which the one height goes over into the other
GIRTH = 0.25  # how far out its side lies there, more or less
OUTSIDE = 0.3  # what faces so much away from its middle at least is of its outside


def _turn(p):
    return np.arctan2(p[:, 0], p[:, 2])


def _edge(turn):
    """The height at each bearing (radians) that the cloth is turned over at."""
    deg = np.degrees(turn)
    on = np.clip((np.minimum(deg - HOLE[0], HOLE[1] - deg) + EASED) / EASED, 0.0, 1.0)
    return HEAP + (HOLE[2] - HEAP) * on * on * (3.0 - 2.0 * on)


def _robe(place):
    """The robe as the generator made it, but for its foot and the hole; and what is laid over those."""
    source, (P, N) = wear_laid._cut(rig.PIECES, 'robe')
    rest = P[:, 1] >= _edge(_turn(P))
    closed, faces = rig.PIECES.whole('robe')
    ways, turn, far = mesh_ops.normals(closed, faces), _turn(closed), np.hypot(closed[:, 0], closed[:, 2])
    outside = ways[:, 0] * closed[:, 0] + ways[:, 2] * closed[:, 2] > OUTSIDE * far
    low = closed[:, 1] < _edge(turn)
    cover = wear_laid.laid_by(source, place, on=(closed[outside & low], ways[outside & low]))
    over = _turn(cover.R)
    up = 2.0 * _edge(over) - cover.R[:, 1]  # (as high over the edge as it lies under it)
    above = np.flatnonzero(outside & ~low & (closed[:, 1] < up.max() + 0.02))
    round_ = np.concatenate([np.stack([(turn[above] + k * 2.0 * np.pi) * GIRTH, closed[above, 1]], 1) for k in (-1, 0, 1)])
    off, near = cKDTree(round_).query(np.stack([over * GIRTH, up], 1), k=12, workers=-1)
    near = above[near % len(above)]
    w = 1.0 / (off + 1e-3) ** 2
    w /= w.sum(1, keepdims=True)
    r = (w * far[near]).sum(1)
    faced = np.einsum('nk,nkd->nd', w, ways[near])
    faced /= np.linalg.norm(faced, axis=1, keepdims=True)
    raw = np.stack([r * np.sin(over), up, r * np.cos(over)], 1)
    return wear_laid.laid_by(source, place, on=(P[rest], N[rest])), Carried(source, cover.L, cover.W, raw, faced)


def laid(mod, sk):
    sources = wear_laid.of_laid(rig.LAID)
    k = [s.kind for s in rig.LAID.shells].index('robe')
    sources[k], cover = _robe(rig.LAID.shells[k].place)
    return fused(Body([*sources, cover], mod.HEIGHT, apart=True), (k, len(sources)))
