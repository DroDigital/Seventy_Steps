"""
How a Tripo piece is laid where a body wants it (2026-12-24, the Yithian's and the Dunwich Horror's remodels): a limb's curve at rest with its
joints along it (`Line`), the normals a change of shape carries (`turned`), a round piece's relief read off as a table by how far along it and
which way round (`relief`) and read again (`on`), and a mesh's faces turned out (`faces_out`).
"""

from __future__ import annotations

import numpy as np

from pieces import unit

FINE = 240  # places a line is measured at


def faces_out(P, T):
    v = np.einsum('nk,nk->n', P[T[:, 0]] - P.mean(0), np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])).sum()
    return T if v > 0 else T[:, ::-1]


def relief(turn, up, r, shape, wide):
    """How far out a round thing stands, by how high (0 to 1) and which way round: a table smoothed by `wide` cells, its gaps filled."""
    from scipy.ndimage import gaussian_filter
    n, m = shape
    i = np.clip((up * n).astype(int), 0, n - 1)
    j = np.floor((turn / (2 * np.pi)) % 1.0 * m).astype(int) % m
    total, count = np.zeros(shape), np.zeros(shape)
    np.add.at(total, (i, j), r)
    np.add.at(count, (i, j), 1.0)
    mode = ('nearest', 'wrap')
    return gaussian_filter(total, wide, mode=mode) / np.maximum(gaussian_filter(count, wide, mode=mode), 1e-6)


def on(table, turn, up):
    from scipy.ndimage import map_coordinates
    n, m = table.shape
    j = (turn / (2 * np.pi)) % 1.0 * m - 0.5
    wrapped = np.concatenate([table[:, -2:], table, table[:, :2]], 1)
    return map_coordinates(wrapped, [np.clip(up * n - 0.5, 0, n - 1), j + 2], order=1, mode='nearest')


def turned(place, q, n, e):
    """Normals carried by a change of shape: by where two ways across each point go."""
    a = np.cross(n, [0.0, 1.0, 0.0])
    a = np.where(np.linalg.norm(a, axis=1, keepdims=True) < 0.1, np.cross(n, [1.0, 0.0, 0.0]), a)
    a = unit(a)
    b = np.cross(n, a)
    p = place(q)
    m = unit(np.cross(place(q + e * a) - p, place(q + e * b) - p))
    s = np.sign(np.einsum('nk,nk->n', np.cross(a, b), n))
    return m * s[:, None]


def carried_along(points, first):
    """Frames carried along a curve without turning about it: (N, 3, 3), rows across, along, out; `first` the way `across` starts nearest."""
    tang = np.gradient(points, axis=0)
    tang = unit(tang)
    out = np.zeros((len(points), 3, 3))
    a = unit(first - tang[0] * (np.asarray(first, float) @ tang[0]))
    for k, t in enumerate(tang):
        if k:
            axis = np.cross(tang[k - 1], t)
            s, c = np.linalg.norm(axis), float(tang[k - 1] @ t)
            if s > 1e-9:
                axis = axis / s
                a = a * c + np.cross(axis, a) * s + axis * (axis @ a) * (1 - c)
            a = unit(a - t * (a @ t))
        out[k] = np.stack([a, t, np.cross(a, t)])
    return out


class Line:
    """A member at rest: a smooth curve through `points`, with `bones` at even lengths along it, the first at its root, the last at its end."""

    def __init__(self, points, bones, across=(1.0, 0.0, 0.0)):
        from scipy.interpolate import CubicSpline
        p = np.asarray(points, float)
        t = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        fine = CubicSpline(t, p)(np.linspace(0.0, t[-1], 2000))
        s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))])
        at = np.linspace(0.0, s[-1], FINE)
        self.P = np.stack([np.interp(at, s, fine[:, k]) for k in range(3)], 1)
        self.length, self.bones, self.across = float(s[-1]), list(bones), np.asarray(across, float)
        self.F = carried_along(self.P, self.across)
        self.u = np.linspace(0.0, 1.0, len(self.bones))  # where along it each bone's joint is

    def at(self, u):
        """The places at shares `u` of its length."""
        x = np.asarray(u, float) * (FINE - 1)
        return np.stack([np.interp(x, np.arange(FINE), self.P[:, k]) for k in range(3)], -1)

    def frame(self, u):
        """The frames there (rows across, along, out)."""
        x = np.clip(np.asarray(u, float), 0.0, 1.0) * (FINE - 1)
        i = np.minimum(x.astype(int), FINE - 2)
        f = self.F[i] * (1 - (x - i))[..., None, None] + self.F[i + 1] * (x - i)[..., None, None]
        t = unit(f[..., 1, :])
        a = unit(f[..., 0, :] - t * (f[..., 0, :] * t).sum(-1, keepdims=True))
        return np.stack([a, t, np.cross(a, t)], -2)

    def along(self, p):
        """How far along it each point lies (0 to 1), and how far from it."""
        from scipy.spatial import cKDTree
        d, i = cKDTree(self.P).query(np.asarray(p, float))
        return i / (FINE - 1), d

    def between(self, u):
        """Each bone's share of what lies at `u`, for a chain whose bones turn: whole in the middle of its length, shared at the joints."""
        n = len(self.bones) - 1
        x = np.clip(np.clip(u, 0.0, 1.0) * n - 0.5, 0.0, n - 1.0)
        return {b: np.clip(1.0 - np.abs(x - k), 0.0, 1.0) for k, b in enumerate(self.bones[:-1])}

    def shares(self, u):
        """Each joint's share of what lies at `u`: whole at its own place, none at the next."""
        x = np.clip(u, 0.0, 1.0) * (len(self.bones) - 1)
        return {b: np.clip(1.0 - np.abs(x - k), 0.0, 1.0) for k, b in enumerate(self.bones)}
