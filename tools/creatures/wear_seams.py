"""
The edges of a level that was cut along an original's islands (tools/creatures/wear_cut.py), closed again: where a sliver was let go, the triangle over the edge
may be left without a corner that the ones on this side have, and as the file rounds the places of both, the ground shows between them as a pixel now and then.
Such a triangle is given that corner.
"""

from __future__ import annotations

import numpy as np

ROUNDS = 40  # (a triangle that is open on two sides is mended on one at a time)
STEPS = 3.0  # of the file's grid of places: a point no farther than this from an edge lies on it


def closed(pos, box, given):
    """`pos` (T, 3, 3), the corners of the triangles, with those they lacked, and each of `given` (arrays that go with the triangles: one a triangle, or one a
    corner, run on straight along the edge) as it is for them."""
    step = float((np.asarray(box[3:]) - np.asarray(box[:3])).max()) / 65535
    for _ in range(ROUNDS):
        halves = _open(pos, step)
        if not halves:
            break
        t, c, at, point = (np.array(v) for v in zip(*halves))
        n, first, second = np.arange(len(t)), pos[t].copy(), pos[t].copy()
        first[n, (c + 1) % 3], second[n, c] = point, point
        stays = np.ones(len(pos), bool)
        stays[t] = False
        pos = np.concatenate([pos[stays], first, second])
        given = [_halved(v, stays, t, c, at) for v in given]
    return pos, given


def _halved(v, stays, t, c, at):
    if v.ndim < 3:
        return np.concatenate([v[stays], v[t], v[t]])
    n, first, second = np.arange(len(t)), v[t].copy(), v[t].copy()
    point = v[t, c] + at[:, None] * (v[t, (c + 1) % 3] - v[t, c])
    first[n, (c + 1) % 3], second[n, c] = point, point
    return np.concatenate([v[stays], first, second])


def _open(pos, step):
    """The triangles, one edge of each, that lack a corner there: [(triangle, the corner the edge begins at, how far along it, the point)]."""
    corner = pos.reshape(-1, 3)
    _, first, of = np.unique(np.round(corner / step).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    f = of.reshape(-1, 3)
    plain = np.flatnonzero((f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]))
    t, c = np.repeat(plain, 3), np.tile(np.arange(3), len(plain))
    ends = np.sort(np.stack([f[t, c], f[t, (c + 1) % 3]], 1), 1)
    _, edge, count = np.unique(ends, axis=0, return_inverse=True, return_counts=True)
    once = np.flatnonzero(count[edge.reshape(-1)] == 1)
    if not len(once):
        return []
    points = np.unique(ends[once])
    q, a = corner[first[points]], pos[t[once], c[once]]
    run = pos[t[once], (c[once] + 1) % 3] - a
    long = np.linalg.norm(run, axis=1)
    out, had = [], set()
    for i, o in enumerate(once):
        if t[o] in had or long[i] < 2 * step:
            continue
        along = (q - a[i]) @ run[i] / long[i] ** 2
        off = np.linalg.norm(q - a[i] - along[:, None] * run[i], axis=1)
        on = np.flatnonzero((off < STEPS * step) & (along * long[i] > step) & ((1 - along) * long[i] > step) & ~np.isin(points, ends[o]))
        if len(on):
            k = on[np.abs(along[on] - 0.5).argmin()]
            out.append((t[o], c[o], along[k], q[k]))
            had.add(t[o])
    return out
