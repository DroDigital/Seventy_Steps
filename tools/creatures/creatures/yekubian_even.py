"""
The Yekubian's collapsed skin made even (docs/creature_models/yekubian.md, Phase 18a). Blender's collapse leaves slivers on a plain round
skin, and a sliver is lit as a scratch: a disc "blank" and bare shows every one. Here the edges of the collapsed skin are turned where the
other way across makes the better pair of triangles, and its points are drawn toward the middle of their neighbours along the surface and
set back on the dense shell they came from. Nothing sharp is touched: an edge that bends more than SHARP stays, and so do its ends.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

SHARP = 42.0  # degrees between two triangles over which their edge is a fold of the body, not of the mesh
EASE = 0.55  # how far a point goes toward the middle of its neighbours in a round


def _normals(P, T):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def _edges(T):
    """Each edge's triangles with the point across from it: {(a, b): [(triangle, point), ...]}."""
    out = {}
    for t, tri in enumerate(T):
        for k in range(3):
            a, b, c = int(tri[k]), int(tri[(k + 1) % 3]), int(tri[(k + 2) % 3])
            out.setdefault((a, b) if a < b else (b, a), []).append((t, c))
    return out


def _angle(p, a, b):
    """The angle at p between a and b."""
    u, v = a - p, b - p
    return np.arccos(np.clip(u @ v / max(np.linalg.norm(u) * np.linalg.norm(v), 1e-12), -1.0, 1.0))


def flipped(P, T):
    """One pass over the edges: each turned where that takes the two angles across from it under a half turn. How many were."""
    T = T.copy()
    edges, N, cos = _edges(T), _normals(P, T), np.cos(np.radians(SHARP))
    done, many = set(), 0
    for (a, b), sides in edges.items():
        if len(sides) != 2 or sides[0][0] in done or sides[1][0] in done:
            continue
        (t0, c), (t1, d) = sides
        if N[t0] @ N[t1] < cos or c == d or ((c, d) if c < d else (d, c)) in edges:
            continue
        if _angle(P[c], P[a], P[b]) + _angle(P[d], P[a], P[b]) < np.pi + 0.02:
            continue
        tri = T[t0]
        k = [i for i in range(3) if tri[i] == c][0]
        x, y = int(tri[(k + 1) % 3]), int(tri[(k + 2) % 3])  # (the edge as the first triangle runs along it)
        new = np.array([[c, x, d], [d, y, c]])
        m = _normals(P, new)
        mean = N[t0] + N[t1]
        if (m @ (mean / np.linalg.norm(mean))).min() < 0.6:  # (it would fold)
            continue
        T[t0], T[t1] = new
        done.update((t0, t1))
        many += 1
    return T, many


def relaxed(P, T, tree, Q, M, held=None):
    """Every point that lies on no fold drawn along the surface toward its neighbours' middle, and set on the dense shell."""
    edges, N, cos = _edges(T), _normals(P, T), np.cos(np.radians(SHARP))
    n = len(P)
    fixed = np.zeros(n, bool) if held is None else held.copy()
    total, many = np.zeros((n, 3)), np.zeros(n)
    for (a, b), sides in edges.items():
        if len(sides) != 2 or N[sides[0][0]] @ N[sides[1][0]] < cos:
            fixed[[a, b]] = True
        total[a] += P[b]
        total[b] += P[a]
        many[[a, b]] += 1
    step = EASE * (total / np.maximum(many, 1)[:, None] - P)
    normal = np.zeros((n, 3))
    for k in range(3):
        np.add.at(normal, T[:, k], N)
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-9)
    to = P + step - normal * np.einsum('ij,ij->i', step, normal)[:, None]
    _, i = tree.query(to)
    to = to - M[i] * np.einsum('ij,ij->i', to - Q[i], M[i])[:, None]
    return np.where(fixed[:, None], P, to)


def evened(P, T, Q, M, rounds=6, held=None):
    """The skin (P, T) made even on the dense shell of points Q and normals M: points, triangles."""
    tree = cKDTree(Q)
    P, T = np.asarray(P, float).copy(), np.asarray(T, int).copy()
    for _ in range(rounds):
        for _ in range(4):
            T, many = flipped(P, T)
            if not many:
                break
        P = relaxed(P, T, tree, Q, M, held)
    for _ in range(4):
        T, many = flipped(P, T)
        if not many:
            break
    return P, T


def slivers(P, T, under=14.0):
    """How many triangles have an angle under `under` degrees."""
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    e = [np.linalg.norm(b - c, axis=1), np.linalg.norm(c - a, axis=1), np.linalg.norm(a - b, axis=1)]
    out = []
    for k in range(3):
        x, y, z = e[k], e[(k + 1) % 3], e[(k + 2) % 3]
        out.append(np.degrees(np.arccos(np.clip((y * y + z * z - x * x) / np.maximum(2 * y * z, 1e-12), -1, 1))))
    return int((np.min(out, 0) < under).sum())
