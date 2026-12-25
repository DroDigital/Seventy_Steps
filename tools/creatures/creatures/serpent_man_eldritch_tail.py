"""
The eldritch serpent man's tail, taken from its own generated body (docs/creature_models/serpent_man.md, "Its eldritch form"): Tripo gave the body `a2` two
legs and a thin tail hanging behind them. The legs are cut away; the tail is straightened here on its own middle line, and laid again thicker and longer down
from the waist and out behind along the ground, so that it is what he goes on. Each of its points is held as its place along that line, how far it lies to the
side of it and how far up its back, so the ridge of plates stays along the back and the broad plates of the belly underneath.

Straight behind is only how it is bound: the pose lays it (serpent_man_eldritch_lie.py). His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

SAMPLES = 260
TOP = 0.985  # where the tail comes free of the thighs, on the body as generated (2.3 m high)
SEEDS = np.array([  # its middle, sought by eye on that body's sections: from its root to its tip
    (-0.020, 0.985, 0.130), (-0.022, 0.870, 0.072), (-0.032, 0.630, -0.030), (0.000, 0.390, -0.108), (0.070, 0.230, -0.165), (0.150, 0.130, -0.235),
    (0.300, 0.080, -0.350), (0.480, 0.065, -0.470), (0.600, 0.060, -0.600), (0.560, 0.050, -0.740), (0.360, 0.045, -0.815), (0.060, 0.030, -0.805)])
RINGS = 44


def resampled(line, n):
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    want = np.linspace(0.0, at[-1], n)
    return np.stack([np.interp(want, at, line[:, k]) for k in range(3)], 1), float(at[-1])


def smoothed(c, passes):
    out = np.asarray(c, float).copy()
    for _ in range(passes):
        out[1:-1] = 0.25 * out[:-2] + 0.5 * out[1:-1] + 0.25 * out[2:]
    return out


def nearest(line, p):
    """Each point's nearest place on the polyline: its length along it, and how far off it lies."""
    from scipy.spatial import cKDTree
    step = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    i = cKDTree(line).query(p)[1]
    best, s = np.full(len(p), np.inf), np.zeros(len(p))
    for shift in (-1, 0):
        k = np.clip(i + shift, 0, len(line) - 2)
        a, d = line[k], line[k + 1] - line[k]
        t = np.clip(((p - a) * d).sum(1) / (d * d).sum(1), 0.0, 1.0)
        far = np.linalg.norm(p - (a + t[:, None] * d), axis=1)
        on = far < best
        best[on] = far[on]
        s[on] = (step[k] + t * np.sqrt((d * d).sum(1)))[on]
    return s, best


def frames(line, back):
    """The way on along the line, the way to its side and the way up its back, carried along it with no twist of their own from `back` at its start."""
    d = np.gradient(line, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    ups = [np.asarray(back, float)]
    for k in range(len(line)):
        u = ups[-1] - d[k] * float(ups[-1] @ d[k])
        ups.append(u / np.linalg.norm(u))
    up = np.array(ups[1:])
    return d, np.cross(up, d), up


class Straight:
    """The tail of the body `P`, `T` (as generated) told along its own middle line: `s` (0 its root, 1 its tip), `side`, `up` (metres off the line, on the
    body as generated), its triangles and which of the body's points they are; `length`, and its `girth(s)`."""

    def __init__(self, P, T):
        line = resampled(SEEDS, SAMPLES)[0]
        low = P[:, 1] < TOP + 0.02
        for _ in range(4):  # (the seeds' line drawn to the middle of the rings about it)
            s, far = nearest(line, P)
            total = resampled(line, 2)[1]
            mine = low & (far < 0.19 * (1.0 - 0.72 * np.clip(s / total, 0.0, 1.0)))
            edges = np.linspace(0.0, total, RINGS + 1)
            middles = [0.5 * (P[mine & (s >= a) & (s < b)].min(0) + P[mine & (s >= a) & (s < b)].max(0)) for a, b in zip(edges[:-1], edges[1:])
                       if (mine & (s >= a) & (s < b)).sum() > 12]
            line = smoothed(resampled(smoothed(np.array([line[0], *middles, line[-1]]), 2), SAMPLES)[0], 6)
        s, far = nearest(line, P)
        self.length = resampled(line, 2)[1]
        mine = low & (far < 0.19 * (1.0 - 0.72 * np.clip(s / self.length, 0.0, 1.0))) & (s > 0.0)
        tris = _largest(T[mine[T].all(1)], len(P))
        self.from_, inverse = np.unique(tris, return_inverse=True)
        self.T = inverse.reshape(-1, 3)
        p, s = P[self.from_], s[self.from_]
        d, side, up = frames(line, (0.0, 0.0, -1.0))
        k = np.clip(np.round(s / self.length * (SAMPLES - 1)).astype(int), 0, SAMPLES - 1)
        off = p - np.stack([np.interp(s, np.linspace(0.0, self.length, SAMPLES), line[:, a]) for a in range(3)], 1)
        self.line, self.s = line, s / self.length
        self.side, self.up = (off * side[k]).sum(1), (off * up[k]).sum(1)
        r = np.hypot(self.side, self.up)
        at = np.linspace(0.0, 1.0, 27)
        mid = 0.5 * (at[:-1] + at[1:])
        ring = np.array([np.median(r[(self.s >= a) & (self.s < b)]) if ((self.s >= a) & (self.s < b)).any() else np.nan for a, b in zip(at[:-1], at[1:])])
        good = np.isfinite(ring)
        self._girth = (mid[good], ring[good])

    def girth(self, s):
        return np.interp(s, *self._girth)

    def laid(self, line, back, girth, squash=1.0):
        """Its points laid along `line` (its root first; resampled evenly) with its back toward `back` at the root, its girth at each share `girth(s)` metres:
        points, and each one's share along it."""
        c, _ = resampled(np.asarray(line, float), SAMPLES)
        d, side, up = frames(c, back)
        k = self.s * (SAMPLES - 1)
        lo = np.clip(np.floor(k).astype(int), 0, SAMPLES - 2)
        t = (k - lo)[:, None]
        at = lambda v: v[lo] * (1 - t) + v[lo + 1] * t  # noqa: E731
        grown = (girth(self.s) / np.maximum(self.girth(self.s), 1e-3))[:, None]
        return at(c) + grown * (self.side[:, None] * at(side) + squash * self.up[:, None] * at(up)), self.s


def _largest(T, n):
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False)[1]
    return T[label[T[:, 0]] == np.bincount(label[T[:, 0]]).argmax()]
