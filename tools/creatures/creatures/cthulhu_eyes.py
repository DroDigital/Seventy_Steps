"""
Cthulhu's eyes (docs/creature_models/cthulhu.md): six balls, three a side under the brow, and the heavy upper lid of each, which shuts over it.
What closes them from below is a fold of the skin itself (cthulhu_flesh.py). The same in every level of detail. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import cthulhu_flesh as flesh
import cthulhu_source as source
import own_charts

RINGS = (24.0, 54.0, 90.0)  # degrees from where an eye looks: the rings of its ball
SIDES = 8
EDGE, BACK = 17.0, 118.0  # a lid as made: how high its edge stands over where the eye looks, and how far back it runs (degrees)
LIFT = (0.075, 0.020)  # metres a lid's skin and the under side of its edge stand off the ball
ACROSS = (-78.0, -40.0, 0.0, 40.0, 78.0)
NAMES = [s + k for s in 'LR' for k in source.EYES]


def _outward(P, T, c):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    back = (n * (P[T].mean(1) - c)).sum(1) < 0
    T = T.copy()
    T[back] = T[back][:, ::-1]
    return T


def ball(name):
    """An eye's ball, the half that shows, its pole where it looks: points, triangles, their places on the page."""
    c, radius, way = source.eye(name[0], name[1])
    r, u, f = flesh.frame(way, name[0])
    a = 2 * np.pi * (np.arange(SIDES) + 0.5) / SIDES
    P = [c + f * radius]
    for t in np.radians(RINGS):
        P += list(c + radius * (np.cos(t) * f + np.sin(t) * (np.cos(a)[:, None] * r + np.sin(a)[:, None] * u)))
    T = [(0, 1 + j, 1 + (j + 1) % SIDES) for j in range(SIDES)]
    for k in range(len(RINGS) - 1):
        for j in range(SIDES):
            p, q = 1 + k * SIDES + j, 1 + k * SIDES + (j + 1) % SIDES
            T += [(p, p + SIDES, q), (q, p + SIDES, q + SIDES)]
    P = np.array(P)
    T = _outward(P, np.array(T), c)
    d = (P - c) / radius
    far = np.arccos(np.clip(d @ f, -1, 1))
    flat = np.stack([d @ r, d @ u], 1)
    flat *= (far / np.maximum(np.linalg.norm(flat, axis=1), 1e-9) * radius)[:, None]
    return P, T, flat[T]


def lid(name):
    """The upper lid of an eye: a strip of a larger ball, its edge turned in to the eye."""
    c, radius, way = source.eye(name[0], name[1])
    r, u, f = flesh.frame(way, name[0])
    rows = [(EDGE, LIFT[1]), (EDGE + 4.0, LIFT[0]), (0.5 * (EDGE + BACK), LIFT[0]), (BACK, LIFT[0] * 0.3)]
    x = np.radians(ACROSS)
    P, flat, run = [], [], 0.0
    for k, (t, lift) in enumerate(rows):
        a, R = np.radians(t), radius + lift
        P += [c + R * (np.sin(v) * r + np.cos(v) * (np.sin(a) * u + np.cos(a) * f)) for v in x]
        run += 0.0 if k == 0 else max(0.08, R * abs(a - np.radians(rows[k - 1][0])))
        flat += [(R * v, run * (0.3 + 0.7 * np.cos(v))) for v in x]
    n = len(x)
    T = [t for k in range(len(rows) - 1) for j in range(n - 1) for t in ((k * n + j, k * n + j + 1, (k + 1) * n + j), (k * n + j + 1, (k + 1) * n + j + 1, (k + 1) * n + j))]
    P = np.array(P)
    T = np.array(T)
    return P, _outward(P, T.copy(), c), own_charts.relaxed(P, T, np.array(flat))[T]


def pieces():
    out = []
    for name in NAMES:
        for bone, (p, t, uv) in (('eye' + name, ball(name)), ('lid' + name, lid(name))):
            out.append({'kind': bone[:3], 'points': p, 'tris': t, 'bones': [bone] * len(p), 'blend': [[]] * len(p), 'uv': uv, 'like': None})
    return out
