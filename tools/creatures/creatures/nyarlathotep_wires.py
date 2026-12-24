"""
The Pharaoh's instrument brought down for the farther levels (docs/creature_models/nyarlathotep.md, Phase 20e): bulbs in rings of wire. Blender's collapse
will not close a ring's wire up, and stops at some 1,700 triangles; this one goes on, by the same measure (how far a merged point would lie from the planes
that met there), the wires drawn thicker while it is done so that they are shortened before they are thinned, and lets a wire end as a ribbon. Pure numpy.
"""

from __future__ import annotations

import heapq

import numpy as np

import mesh_ops

SWELL = 0.012  # as generated: how much thicker the wires are for the measure
LONG = 2e-6  # what an edge's own length costs, so that flat places are not left in slivers


def _planes(P, T):
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    n = np.cross(b - a, c - a)
    area = np.linalg.norm(n, axis=1)
    n = n / np.maximum(area, 1e-12)[:, None]
    p = np.concatenate([n, -(n * a).sum(1)[:, None]], 1)
    return p[:, :, None] * p[:, None, :] * area[:, None, None]


def fewer(P, T, target):
    """Brought down to `target` triangles: points, triangles."""
    P, T = np.asarray(P, float), np.asarray(T, int)
    D = P + mesh_ops.normals(P, T) * SWELL
    Q = np.zeros((len(P), 4, 4))
    planes = _planes(D, T)
    for k in range(3):
        np.add.at(Q, T[:, k], planes)
    tris = {i: tuple(t) for i, t in enumerate(T)}
    of = [set() for _ in P]
    for i, t in tris.items():
        for v in t:
            of[v].add(i)
    age = np.zeros(len(P), int)

    def best(a, b):
        q = Q[a] + Q[b]
        out = []
        for t in (0.5, 0.0, 1.0):
            p = np.append(D[a] * (1 - t) + D[b] * t, 1.0)
            out.append((float(p @ q @ p), t))
        cost, t = min(out)
        return cost + LONG * float(np.linalg.norm(D[a] - D[b])), t

    heap = []

    def offer(a, b):
        cost, t = best(a, b)
        heapq.heappush(heap, (cost, a, b, t, int(age[a]), int(age[b])))

    for a, b in {tuple(sorted((t[i], t[(i + 1) % 3]))) for t in tris.values() for i in range(3)}:
        offer(a, b)
    while len(tris) > target and heap:
        _, a, b, t, x, y = heapq.heappop(heap)
        if age[a] != x or age[b] != y:
            continue
        P[a], D[a], Q[a] = P[a] * (1 - t) + P[b] * t, D[a] * (1 - t) + D[b] * t, Q[a] + Q[b]
        for i in list(of[b]):
            new = tuple(a if v == b else v for v in tris[i])
            if len(set(new)) < 3:
                for v in tris[i]:
                    of[v].discard(i)
                del tris[i]
            else:
                tris[i] = new
                of[a].add(i)
        of[b] = set()
        age[a], age[b] = age[a] + 1, -1
        seen = {}
        for i in list(of[a]):  # one triangle once
            low = tris[i].index(min(tris[i]))
            key = tris[i][low:] + tris[i][:low]
            if key in seen:
                for v in tris[i]:
                    of[v].discard(i)
                del tris[i]
            seen[key] = i
        for v in {v for i in of[a] for v in tris[i]} - {a}:
            offer(min(a, v), max(a, v))
    keep = np.array(list(tris.values()), int)
    used, back = np.unique(keep, return_inverse=True)
    return P[used], back.reshape(-1, 3)
