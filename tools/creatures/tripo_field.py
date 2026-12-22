"""
A body generated with Tripo AI as a distance field (2026-12-18, Phase 15c): its mesh remeshed closed on a voxel grid (Blender's), then
the signed distance to it at any points, so that a module can cut it (a mouth's slit), clear what Tripo spread about it, or join it to
clay of its own (a head study on a spine built in code) before the surface is drawn again (sdf.surface_nets). The sign is the nearest
surface points' side, which a closed, smooth shell gives truly at the scale of a voxel or two.
"""

from __future__ import annotations

import numpy as np


def closed(P, T, voxel):
    """The mesh remeshed closed at `voxel` metres, the largest shell kept: points, triangles, normals."""
    from mesh_ops import _apply, _drop, _object, normals
    obj = _object(P, T)
    m = obj.modifiers.new('voxels', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', voxel
    _apply(obj, m)
    _apply(obj, obj.modifiers.new('tri', 'TRIANGULATE'))
    Q = np.array([v.co[:] for v in obj.data.vertices], float)
    S = np.array([p.vertices[:] for p in obj.data.polygons], int)
    _drop(obj)
    Q, S = largest(Q, S)
    return Q, S, normals(Q, S)


def largest(P, F):
    """The largest shell alone of a mesh (triangles or quads): points, faces."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.concatenate([F[:, [k, (k + 1) % F.shape[1]]] for k in range(F.shape[1])])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P), len(P))), directed=False)[1]
    keep = label[F[:, 0]] == np.bincount(label[F[:, 0]]).argmax()
    used, local = np.unique(F[keep], return_inverse=True)
    return P[used], local.reshape(-1, F.shape[1])


def signed(Q, N, points, far=None):
    """The signed distance from each point to the closed shell (Q its points, N their normals): negative inside. `far`: points farther
    than this from it are given that distance, outside, without the sign's measure (a field over a grid much larger than the shell)."""
    from scipy.spatial import cKDTree
    tree = cKDTree(Q)
    out = np.empty(len(points), np.float32)
    for a in range(0, len(points), 400000):
        q = points[a:a + 400000]
        d, i = tree.query(q, k=4, distance_upper_bound=np.inf if far is None else far, workers=-1)  # (every core: the same answers)
        miss = ~np.isfinite(d[:, 0])
        i = np.where(np.isfinite(d), i, 0)
        side = np.einsum('nkd,nkd->nk', q[:, None, :] - Q[i], N[i]).mean(1)
        out[a:a + 400000] = np.where(miss, far if far is not None else 0.0, np.sign(side) * np.where(miss, 0.0, d[:, 0]))
    return out


def filled(f, shape, far):
    """`signed` over a whole grid (in `grid`'s order), measured no farther than `far`: the far cells the shell shuts in given as inside."""
    from scipy.ndimage import label
    F = np.asarray(f, np.float32).reshape(shape).copy()
    away = F >= far * 0.999
    marks, _ = label(away)
    F[away & (marks != marks[0, 0, 0])] = -far
    return F.reshape(-1)


def grid(lo, shape, step):
    """The points of a grid, in the order sdf.field_of lays its values (x, then y, then z)."""
    axes = [lo[a] + step * np.arange(shape[a]) for a in range(3)]
    return np.stack(np.meshgrid(*axes, indexing='ij'), -1).reshape(-1, 3)
