"""
Hastur's mantle (docs/creature_models/hastur.md, Phase 18c): Tripo AI's hooded robe, of which only the cloth's outside is kept (hastur_cut.py). It came with
a pair of legs in it: they are thrown away, for there is nobody in there. Here it is drawn in to stand on his capsule, and cut down the front
from the clasp to the hem, one side lapped under the other, so that it is whole until he opens it.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import hastur_cut as cut
from hastur_cut import smooth, unit

K = 7.2  # metres to the height of the robe as it was generated
THICK = 0.012  # how far through the cloth its other side is looked for
WIDE = ((0.0, 0.575), (0.03, 0.60), (0.10, 0.66), (0.30, 0.71), (0.60, 0.76), (0.72, 0.84), (0.79, 0.90), (0.84, 1.0), (1.0, 1.0))  # its breadth drawn in, by height
DEEP = ((0.0, 0.80), (0.10, 0.84), (0.60, 0.92), (0.84, 1.0), (1.0, 1.0))
CLASP = 0.700  # the height, as generated, the mantle is held shut at: under the point of the collar
LAP, UNDER = 0.30, 0.04  # metres one side of the front goes on under the other, and how far under
OFF = 0.0132  # how far to his left its middle line stands as generated
RIM = 7  # how many triangles in from its edge the hood is kept rolled


def _drawn(h, table):
    x, y = np.asarray(table, float).T
    return np.interp(h, x, y)


def place(p, n=None):
    """Points of the robe as generated where they stand on him (and their normals)."""
    p = np.asarray(p, float)
    w, d = _drawn(p[:, 1], WIDE), _drawn(p[:, 1], DEEP)
    out = np.stack([(p[:, 0] - OFF) * w, p[:, 1], p[:, 2] * d], 1) * K
    if n is None:
        return out
    return out, unit(np.asarray(n, float) / np.stack([w, np.ones(len(w)), d], 1))


def _rimmed(P, T, keep, rings=RIM):
    """The outside with the hood's rim rolled in a little way after it, so that the edge about the dark is whole."""
    hood = P[T].mean(1)[:, 1] > 0.735
    for _ in range(rings):
        on = np.zeros(len(P), bool)
        on[T[keep & hood]] = True
        keep = keep | (hood & on[T].any(1))
    return keep


def _split(P, T):
    """The cloth cut down the front, below the clasp: his left side goes on under his right."""
    c = P[T].mean(1)
    front = (c[:, 2] > 0.0) & (c[:, 1] < CLASP * K)
    right = front & (c[:, 0] < 0.0)
    # the points his right side shares with the rest along the cut are doubled
    near = front & (np.abs(c[:, 0]) < 0.4)
    edge = np.intersect1d(np.unique(T[right & near]), np.unique(T[front & ~right & near]))
    edge = edge[(P[edge, 1] < CLASP * K - 0.02)]
    own = np.arange(len(P))
    own[edge] = len(P) + np.arange(len(edge))
    T = T.copy()
    T[right] = own[T[right]]
    P = np.concatenate([P, P[edge]])
    # the lap: his right side's edge again, under it, joined to his left's at the cut
    lap = right & (c[:, 0] > -LAP) & (c[:, 1] < CLASP * K - 0.10)
    used = np.unique(T[lap])
    back = {int(own[e]): int(e) for e in edge}  # (at the cut itself it is his left side's points)
    at = {}
    new = []
    for v in used:
        if int(v) in back:
            at[int(v)] = back[int(v)]
        else:
            at[int(v)] = len(P) + len(new)
            new.append(v)
    q = P[new] - np.array([0.0, 0.0, 1.0]) * (UNDER * smooth(0.0, 0.07, -P[new, 0]))[:, None]
    extra = np.vectorize(at.__getitem__)(T[lap])
    return np.concatenate([P, q]), np.concatenate([T, extra])


@lru_cache(maxsize=1)
def sheet():
    """The mantle's cloth where it stands, whole and dense: points, triangles; `raw`, each point's place as generated."""
    def make():
        P, T = cut.piece('robe')[3:]
        T = T[cut.shells(P, T) == 0]
        P, T, _ = cut.only(P, T, _rimmed(P, T, cut.outside(P, T, THICK)))
        T = T[cut.shells(P, T) == 0]
        P, T, _ = cut.only(P, T, np.ones(len(T), bool))
        Q, T = _split(place(P), T)
        return {'P': Q, 'T': T}
    d = cut.kept('robe_sheet', (K, THICK, WIDE, DEEP, CLASP, LAP, UNDER, OFF, RIM), make)
    return d['P'], np.asarray(d['T'], int)


@lru_cache(maxsize=1)
def round_():
    """How far out the mantle's cloth lies about its middle line: (heights, the middle's z at each, angles, the folds' crests [height, angle])."""
    P, _ = sheet()
    ys = np.linspace(0.30, 5.4, 18)
    mid = np.zeros(len(ys))
    ang = np.radians(np.arange(-180, 180, 10.0))
    out = np.zeros((len(ys), len(ang)))
    for i, y in enumerate(ys):
        on = P[np.abs(P[:, 1] - y) < 0.12]
        mid[i] = 0.5 * (np.quantile(on[:, 2], 0.03) + np.quantile(on[:, 2], 0.97))
        a, r = np.arctan2(on[:, 0], on[:, 2] - mid[i]), np.hypot(on[:, 0], on[:, 2] - mid[i])
        for j, t in enumerate(ang):
            near = np.abs((a - t + np.pi) % (2 * np.pi) - np.pi) < np.radians(9)
            out[i, j] = np.quantile(r[near], 0.85) if near.any() else np.nan
    for i in range(len(ys)):
        bad = np.isnan(out[i])
        if bad.any():
            out[i, bad] = np.interp(ang[bad], ang[~bad], out[i, ~bad], period=2 * np.pi)
    return ys, mid, ang, out
