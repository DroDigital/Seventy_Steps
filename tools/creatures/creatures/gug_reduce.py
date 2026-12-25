"""
The gug's joined skin and its head brought down to what the budget gives each (docs/creature_models/gug.md, Phase 16b), before build.py's
own collapse: one pass over the whole would spend itself on the fur's lumps of the head and starve the great plain trunk. The fur's relief is
eased first (`eased`: the lumps are in the page), then each shell is collapsed alone; the paws and the feet are drawn larger while it is
done, so that the collapse, which weighs a mistake by its size, keeps their fingers, and set back. What comes out is cut fine again
without moving anything (`fine`), so that the smoothing build.py begins with only takes the edge off it.
"""

from __future__ import annotations

import numpy as np

JOINED, HEAD = 3560, 1060  # the triangles each shell is given (with the talons, the fangs, the eyes and the stone: the budget's 5000)
PAW, SOLE = 2.7, 1.7  # how much larger the paws and the feet are drawn while the joined skin is collapsed
FACE = 1.75  # and the front of the head
CUT = 5  # each triangle cut into this many along its edge
WAY = (JOINED, HEAD, PAW, SOLE, FACE, CUT, 'v2')  # what makes the result (its place in the work folder)


def eased(P, T, much, rounds):
    """The points moved toward their neighbours' mean and back a little further out (so that nothing shrinks), each by its share `much`."""
    from scipy.sparse import coo_matrix
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P), len(P))).tocsr()
    A.data[:] = 1.0
    n = np.maximum(np.asarray(A.sum(1)).ravel(), 1.0)
    out = np.asarray(P, float).copy()
    for k in range(2 * rounds):
        step = 0.60 if k % 2 == 0 else -0.615
        out += (step * much)[:, None] * (A @ out / n[:, None] - out)
    return out


def _drawn(P, centres):
    """The points with parts of them drawn larger: [(about, how much more, share (N,))]; and how much larger each point's own place is."""
    out, k = np.asarray(P, float).copy(), np.ones(len(P))
    for at, more, share in centres:
        g = 1.0 + (more - 1.0) * share
        on = share > 1e-6
        out[on] = at + (P[on] - at) * g[on][:, None]
        k[on] = g[on]
    return out, k


def collapsed(P, T, target, centres=(), seen=None):
    """The shell collapsed to about `target` triangles, parts of it drawn larger while it is done: points, triangles. Each point carries
    where it was (three vertex groups, which the collapse blends as it merges points), so that parts that run over one another while they
    are drawn larger are set back each to its own place. `seen`: the points as the collapse is to see them, where that is not as they lie (a
    cloth that a face will press into keeps points for the face: 'Umr at-Tawil's)."""
    import bpy  # noqa: F401
    from scipy.spatial import cKDTree
    from mesh_ops import _apply, _drop, _object
    D, k = _drawn(P if seen is None else seen, centres)
    obj = _object(D, T)
    lo, span = P.min(0) - 0.01, (P.max(0) - P.min(0) + 0.02).max()
    for a in range(3):
        group = obj.vertex_groups.new(name='xyz'[a])
        for i, v in enumerate((P[:, a] - lo[a]) / span):
            group.add((i,), float(v), 'REPLACE')
    dec = obj.modifiers.new('dec', 'DECIMATE')
    dec.decimate_type, dec.ratio, dec.use_collapse_triangulate = 'COLLAPSE', min(1.0, target / len(obj.data.polygons)), True
    _apply(obj, dec)
    p = np.array([v.co[:] for v in obj.data.vertices], float)
    was = np.zeros((len(p), 3))
    for i, v in enumerate(obj.data.vertices):
        for g in v.groups:
            was[i, g.group] = g.weight
    t = np.array([f.vertices[:] for f in obj.data.polygons], int)
    _drop(obj)
    d, i = cKDTree(P).query(lo + was * span, k=4)
    w = 1.0 / np.maximum(d, 1e-4) ** 2
    w /= w.sum(1, keepdims=True)
    back = P[i] + (p[:, None, :] - D[i]) / k[i][:, :, None]
    return (w[:, :, None] * back).sum(1), t


def fine(P, T, n=CUT):
    """Every triangle cut into n x n lying in it, their shared edges' points shared: points, triangles."""
    grid = [(i, j) for i in range(n + 1) for j in range(n + 1 - i)]
    at = {g: q for q, g in enumerate(grid)}
    bary = np.array([((n - i - j) / n, i / n, j / n) for i, j in grid])
    pts = np.einsum('gk,tkd->tgd', bary, P[T]).reshape(-1, 3)
    small = [(at[i, j], at[i + 1, j], at[i, j + 1]) for i in range(n) for j in range(n - i)]
    small += [(at[i + 1, j], at[i + 1, j + 1], at[i, j + 1]) for i in range(n) for j in range(n - i - 1)]
    tris = (np.array(small)[None] + (np.arange(len(T)) * len(grid))[:, None, None]).reshape(-1, 3)
    key = np.round(pts * 1e5).astype(np.int64)
    _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return pts[first], inverse.reshape(-1)[tris]
