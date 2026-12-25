"""
Hastur's pieces as Tripo AI made them (docs/creature_models/hastur.md, Phase 18c), and the one cut they all need: a garment came as a thin solid
wall with an outside and an inside, and what is wanted of it is a single sheet of cloth, the outside, whose back is drawn dark by the game
(`LINED`). `outside` tells the two walls apart. `kept` keeps what is slow to make beside the body, under what it was made from.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'hastur')
SHAPE = 'v1'
_PIECES, _KEPT = {}, {}


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def piece(name):
    """A piece as generated, one high: its points, normals and colours, and its welded mesh."""
    if name not in _PIECES:
        import mesh_ops
        b = tripo.Body('hastur_' + name, 1.0)
        uv = np.zeros((len(b.P), 2))
        uv[np.asarray(b.T).ravel()] = np.asarray(b.UV, float).reshape(-1, 2)
        h, w = b.tex.shape[:2]
        rgb = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
        _PIECES[name] = (b.P, mesh_ops.normals(b.P, np.asarray(b.T, int)), rgb, *b.welded())
    return _PIECES[name]


def kept(name, key, make):
    """What `make` gives ({name: array}), kept beside the body under what it was made from."""
    path = os.path.join(WORK, f'{name}_{hashlib.sha1(repr((SHAPE, key)).encode()).hexdigest()[:10]}.npz')
    if path not in _KEPT:
        if not os.path.exists(path):
            os.makedirs(WORK, exist_ok=True)
            np.savez(path, **make())
        d = np.load(path)
        _KEPT[path] = {k: d[k] for k in d.files}
    return _KEPT[path]


def only(P, T, keep):
    """The triangles kept, with the points they use alone: points, triangles, which points they were."""
    used, local = np.unique(T[keep], return_inverse=True)
    return P[used], local.reshape(-1, 3), used


def shells(P, T):
    """Each triangle's shell, numbered from the largest."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]]])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P), len(P))), directed=False)[1][T[:, 0]]
    size = np.bincount(label)
    order = np.empty(len(size), int)
    order[np.argsort(-size)] = np.arange(len(size))
    return order[label]


def _beside(T):
    """The pairs of triangles that share an edge."""
    e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
    f = np.tile(np.arange(len(T)), 3)
    order = np.lexsort((e[:, 1], e[:, 0]))
    e, f = e[order], f[order]
    same = (e[1:] == e[:-1]).all(1)
    return f[:-1][same], f[1:][same]


def outside(P, T, thick):
    """Which triangles of a thin wall of cloth are its outside. A triangle that looks away from the middle and sees nothing before it is
    outside for certain; the one behind it, through the cloth, is inside for certain; every other settles between those beside it, who are on its
    side unless the cloth turns there (an edge), and the one behind it, who is not."""
    import bpy  # noqa: F401  (mathutils comes with it)
    from mathutils.bvhtree import BVHTree
    from scipy.sparse import coo_matrix, diags
    from scipy.sparse.linalg import cg
    v = P[T]
    c, n = v.mean(1), unit(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]))
    tree = BVHTree.FromPolygons(P.tolist(), T.tolist(), all_triangles=True)
    m = len(T)
    back, seen = np.full(m, -1), np.zeros(m, bool)
    middle = 0.5 * (P.min(0) + P.max(0))
    away = (c - middle) * [1.0, 0.0, 1.0]
    for i in range(m):
        hit = tree.ray_cast((c[i] - 1e-4 * n[i]).tolist(), (-n[i]).tolist(), thick)[2]
        if hit is not None and n[hit] @ n[i] < -0.5:
            back[i] = hit
        if n[i] @ away[i] > 0.4 * np.linalg.norm(away[i]):
            seen[i] = tree.ray_cast((c[i] + 1e-4 * n[i]).tolist(), n[i].tolist(), 4.0)[2] is None
    seen &= back >= 0
    pull = np.zeros(m)
    pull[seen] += 1.0
    np.add.at(pull, back[seen], -1.0)
    a, b = _beside(T)
    same = np.where((back[a] >= 0) & (back[b] >= 0), np.clip(np.einsum('ij,ij->i', n[a], n[b]), 0.0, 1.0) ** 4, 0.02) + 1e-4
    w = np.nonzero(back >= 0)[0]
    i, j = np.concatenate([a, b, w, back[w]]), np.concatenate([b, a, back[w], w])
    s = np.concatenate([same, same, np.full(2 * len(w), -0.3)])
    links = coo_matrix((s, (i, j)), shape=(m, m)).tocsr()
    held = np.abs(pull)
    whole = diags(np.asarray(np.abs(links).sum(1)).ravel() + held + 1e-6)
    x = cg(whole - links, pull, rtol=1e-4, maxiter=3000)[0]
    return x > 0
