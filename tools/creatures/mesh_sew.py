"""
Meshes cut and sewn (2026-12-22, Phase 16d): what a module needs that makes one body out of two that Tripo AI generated, keeping both
as they were made but for the seam. A part is cut away clean through its triangles, the open rim it leaves is sewn to another part's,
or closed with a few rings drawn in to a point.

    clipped(p, t, g)          the part of a mesh where `g`, a number a point, is above nought (first the robed High Priest's silk's)
    whole(p, t)               the greatest connected piece alone
    rims(t)                   the open edges as rings of points, each in the way its triangles run, the longest first
    sewn(a, b)                two open parts made one along the longest rim of the second and the rim of the first that lies nearest it
    capped(p, t, rings)       the longest rim closed: rings of it moved as `rings` says, then a point
"""

from __future__ import annotations

import numpy as np


def clipped(p, t, g, more=()):
    """The part of a mesh where `g`, a number a point, is above nought, cut clean through its triangles: points, triangles, then each of
    `more` (arrays a point) carried along."""
    into = g[t] > 0.0
    count = into.sum(1)
    odd = np.where(count == 1, into.argmax(1), (~into).argmax(1))  # the corner that lies alone on its side
    turned = np.stack([t[np.arange(len(t)), (odd + k) % 3] for k in range(3)], 1)
    one, two = turned[count == 1], turned[count == 2]
    edges = np.concatenate([one[:, [0, 1]], one[:, [0, 2]], two[:, [0, 1]], two[:, [0, 2]]])
    pairs, back = np.unique(np.sort(edges, 1), axis=0, return_inverse=True)
    ga, gb = g[pairs[:, 0]], g[pairs[:, 1]]
    f = np.clip(ga / np.where(np.abs(ga - gb) < 1e-12, 1e-12, ga - gb), 0.0, 1.0)
    new = back.reshape(-1) + len(p)
    k, m = len(one), len(two)
    ab1, ac1, ab2, ac2 = new[:k], new[k:2 * k], new[2 * k:2 * k + m], new[2 * k + m:]
    tris = np.concatenate([t[count == 3], np.stack([one[:, 0], ab1, ac1], 1), np.stack([ab2, two[:, 1], two[:, 2]], 1), np.stack([ab2, two[:, 2], ac2], 1)])
    used, local = np.unique(tris, return_inverse=True)
    out = [local.reshape(-1, 3)]
    for a in (p, *more):
        a = np.asarray(a, float)
        cut = a[pairs[:, 0]] + (a[pairs[:, 1]] - a[pairs[:, 0]]) * (f[:, None] if a.ndim > 1 else f)
        out.append(np.concatenate([a, cut])[used])
    return (out[1], out[0], *out[2:])


def whole(p, t):
    """The greatest connected piece of a mesh alone: points, triangles."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]]])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(p), len(p))), directed=False)[1][t[:, 0]]
    used, local = np.unique(t[label == np.bincount(label).argmax()], return_inverse=True)
    return p[used], local.reshape(-1, 3)


def rims(t):
    """The open edges of a mesh as rings of its points, each in the way its triangles run along it, the longest first."""
    t = np.asarray(t, np.int64)
    n = int(t.max()) + 1
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    open_ = e[~np.isin(e[:, 0] * n + e[:, 1], e[:, 1] * n + e[:, 0])]
    on = {}
    for a, b in open_.tolist():
        on.setdefault(a, []).append(b)
    out = []
    while on:
        first = next(iter(on))
        ring, at = [first], first
        while at in on:
            to = on[at].pop()
            if not on[at]:
                del on[at]
            if to == first:
                break
            ring.append(to)
            at = to
        out.append(np.array(ring))
    return sorted(out, key=len, reverse=True)


def sewn(a, b):
    """Two open parts, each (points, triangles), made one: a band of triangles between the longest rim of the second and that rim of the
    first whose middle lies nearest its own (a body cut open in two places has the other one left open)."""
    (pa, ta), (pb, tb) = a, b
    p = np.concatenate([pa, pb])
    tb = np.asarray(tb) + len(pa)
    rb = rims(tb)[0][::-1]  # (the two rims run opposite ways, their parts facing alike)
    ra = min(rims(ta), key=lambda r: np.linalg.norm(p[r].mean(0) - p[rb].mean(0)) + (len(r) < 9))
    k = int(np.linalg.norm(p[rb] - p[ra[0]], axis=1).argmin())
    rb = np.roll(rb, -k)
    ra, rb = np.append(ra, ra[0]), np.append(rb, rb[0])
    i = j = 0
    band = []
    while i < len(ra) - 1 or j < len(rb) - 1:
        by_a = np.linalg.norm(p[ra[i + 1]] - p[rb[j]]) if i < len(ra) - 1 else np.inf
        by_b = np.linalg.norm(p[ra[i]] - p[rb[j + 1]]) if j < len(rb) - 1 else np.inf
        if by_a <= by_b:
            band.append((ra[i + 1], ra[i], rb[j]))
            i += 1
        else:
            band.append((rb[j], rb[j + 1], ra[i]))
            j += 1
    return p, np.concatenate([ta, tb, np.array(band)])


def capped(p, t, rings):
    """The longest rim closed: `rings`, each a function of the rim's points as they stand giving where the next ring's are, and then the
    last ring's own middle."""
    rim = rims(t)[0]
    was, out, tris = p[rim], [np.asarray(p, float)], [np.asarray(t)]
    before, n, at = rim, len(rim), len(p)
    turn = np.roll(np.arange(n), -1)
    for ring in rings:
        now = np.arange(at, at + n)
        out.append(ring(was))
        tris += [np.stack([before[turn], before, now], 1), np.stack([before[turn], now, now[turn]], 1)]
        before, at = now, at + n
    out.append(out[-1].mean(0)[None] if rings else was.mean(0)[None])
    tris.append(np.stack([before[turn], before, np.full(n, at)], 1))
    return np.concatenate(out), np.concatenate(tris)
