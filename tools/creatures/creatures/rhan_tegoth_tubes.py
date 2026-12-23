"""
Rhan-Tegoth's long pieces (docs/creature_models/rhan_tegoth.md, Phase 18b): the shaft of a limb, a lock and a filament of his fur, each made
alone with Tripo AI (build/rhan_limb, rhan_lock, rhan_tuft) and drawn out straight here on its own middle line. What the game draws of one is
a tube of a few rings, every point of it a point of the generated surface: a ring's points are the ones that lie at that place along it and
that way round it, so its bumps and its mouth stay, and the rings stand where a bone bends. `Tube.lay` puts such a tube along any line.

Its left is +x, it faces +z; metres where it is laid, its own height one before.
"""

from __future__ import annotations

import numpy as np

import rhan_tegoth_pieces as pieces


def _component(P, T, seed):
    """The connected shell of the triangles `T` that holds the point nearest `seed`: its triangles."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.spatial import cKDTree
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P), len(P))), directed=False)[1]
    used = np.unique(T)
    return T[label[T[:, 0]] == label[used[cKDTree(P[used]).query(seed)[1]]]]


class Tube:
    """A piece drawn out straight. `line` its rough middle line from root to tip in its own frame; `within` how far off that line its points
    may lie; its points are then held as (u along it 0..1, x, y across it), refined once by its own rings."""

    def __init__(self, name, line, within, rings=40):
        P, N, C, _, T = pieces.piece(name)
        self.name = name
        line = np.asarray(line, float)
        from tube_dress import _along, _frames, _project, _resample, _smooth
        near = lambda c, p: np.linalg.norm(p - _along(c, np.clip(_project(c, p), 0.0, 1e9)), axis=1)  # noqa: E731
        c, _ = _resample(line, 120)
        for _ in range(3):
            s = _project(c, P)
            total = float(np.linalg.norm(np.diff(c, axis=0), axis=1).sum())
            on = (near(c, P) < within) & (s > -0.02) & (s < total + 0.02)
            edges = np.linspace(0.0, total, rings + 1)
            mids = [c[0]]
            for lo, hi in zip(edges[:-1], edges[1:]):
                m = on & (s >= lo) & (s < hi)
                if m.sum() >= 12:
                    q = P[m]
                    mids.append(0.5 * (np.percentile(q, 4, axis=0) + np.percentile(q, 96, axis=0)))
            mids.append(c[-1])
            c, _ = _resample(_smooth(np.array(mids), 6), 120)
        total = float(np.linalg.norm(np.diff(c, axis=0), axis=1).sum())
        d, us, vs = _frames(c)
        s = _project(c, P)
        on = (near(c, P) < within) & (s > -0.05 * total) & (s < 1.05 * total)
        k = np.clip(np.round(np.clip(s, 0.0, total) / total * 119).astype(int), 0, 119)
        off = P - c[k]
        self.on = np.flatnonzero(on)
        self.P, self.C = P[on], C[on]
        self.u = np.clip(s / total, -0.05, 1.05)[on]
        self.x, self.y = np.einsum('nk,nk->n', off, us[k])[on], np.einsum('nk,nk->n', off, vs[k])[on]
        self.nx, self.ny, self.nz = (np.einsum('nk,nk->n', N, a[k])[on] for a in (us, vs, d))
        self.long = total
        r = np.hypot(self.x, self.y)
        grid = np.linspace(0.0, 1.0, 33)
        self._girth = (grid, np.array([np.median(r[np.abs(self.u - g) < 0.03]) if (np.abs(self.u - g) < 0.03).sum() > 4 else np.nan for g in grid]))
        ok = np.isfinite(self._girth[1])
        self._girth = (grid[ok], self._girth[1][ok])

    def own(self, u):
        return np.interp(u, *self._girth)

    def rung(self, at, sides, turn=0.0, tip='point', turned=True):
        """The tube as rings at the places `at`: the indices of its own points (rings x sides), its triangles, and its last point's index. The
        root is left open (it is sunk in him); the tip is closed on the furthest point down the middle (`tip` 'point'), or by its last ring alone
        ('flat'), or not. Every other ring stands half a side round, unless not `turned`."""
        a = np.arctan2(self.y, self.x)
        r = np.hypot(self.x, self.y)
        idx = []
        for i, u in enumerate(at):
            for j in range(sides):
                way = 2 * np.pi * (j + 0.5 * (i % 2 if turned else 0)) / sides + turn
                da = np.angle(np.exp(1j * (a - way)))
                far = ((self.u - u) * self.long) ** 2 + (r * da) ** 2 + 0.02 * np.maximum(self.own(u) - r, 0.0) ** 2 + 4.0 * (self.nz < -0.8)
                idx.append(int(np.argmin(far)))
        n = len(at)
        tris = []
        for i in range(n - 1):
            for j in range(sides):
                k = (j + 1) % sides
                p, q, p2, q2 = i * sides + j, (i + 1) * sides + j, i * sides + k, (i + 1) * sides + k
                tris += [(p, p2, q), (p2, q2, q)] if i % 2 == 0 or not turned else [(p, q2, q), (p, p2, q2)]
        if tip == 'flat':
            tris += [((n - 1) * sides, (n - 1) * sides + j, (n - 1) * sides + j + 1) for j in range(1, sides - 1)]
        if tip == 'point':
            m = r < 0.55 * self.own(1.0)
            end = np.flatnonzero(m & (self.u > 0.9))
            idx.append(int(end[np.argmax(self.u[end])]) if len(end) else int(np.argmax(self.u)))
            tris += [(len(idx) - 1, (n - 1) * sides + j, (n - 1) * sides + (j + 1) % sides) for j in range(sides)]
        return np.array(idx), np.array(tris)

    def lay(self, joints, girth, which=None, twist=0.0, flip=False, normals=False, up=None):
        """Points of the tube (all of them, or `which`) laid along the smooth line through `joints`, `girth(t)` its radius there: points (and
        the ways they face)."""
        from scipy.interpolate import CubicSpline
        from tube_dress import _along, _frames
        w = slice(None) if which is None else which
        j = np.asarray(joints, float)
        at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
        c = CubicSpline(at, j, bc_type='natural')(np.linspace(0.0, at[-1], 160)) if len(j) > 2 else j[0] + np.linspace(0.0, 1.0, 160)[:, None] * (j[-1] - j[0])
        d, us, vs = _frames(c)
        if up is not None:  # (its own first way across turned to `up`)
            us = up - d * (d @ up)[:, None]
            us /= np.maximum(np.linalg.norm(us, axis=1, keepdims=True), 1e-9)
            vs = np.cross(d, us)
        u = self.u[w]
        k = np.clip(np.round(np.clip(u, 0.0, 1.0) * 159).astype(int), 0, 159)
        a = np.radians(twist)
        m = -1.0 if flip else 1.0
        turned = lambda x, y: (m * x * np.cos(a) - y * np.sin(a), m * x * np.sin(a) + y * np.cos(a))  # noqa: E731
        x, y = turned(self.x[w], self.y[w])
        g = girth(np.clip(u, 0.0, 1.0)) / np.maximum(self.own(np.clip(u, 0.0, 1.0)), 1e-4)
        q = _along(c, u * at[-1]) + (g * x)[:, None] * us[k] + (g * y)[:, None] * vs[k]
        if not normals:
            return q
        nx, ny = turned(self.nx[w], self.ny[w])
        n = nx[:, None] * us[k] + ny[:, None] * vs[k] + self.nz[w][:, None] * d[k]
        return q, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
