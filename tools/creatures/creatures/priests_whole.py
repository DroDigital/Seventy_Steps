"""
The priests' pieces joined (docs/creature_models/nasht_kaman_thah.md, Phase 21c): each man, his feet and his crown, a shell of its own, already
brought down to its share of the triangles and set where he stands (priests_pieces.py, priests_plan.py), and what each point is carried by
(priests_skin.py; a crown is stiff, on a bone of its own). The crowns are one, laid twice, and take one place on the page (`twins`).
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import priests_pieces as pieces
import priests_skin
from priests_plan import CROWN_AT, CROWN_SIZE, CROWN_TILT, MEN, back, put


def _tilt(m):
    a = np.radians(CROWN_TILT[m])
    return np.array([[1.0, 0.0, 0.0], [0.0, np.cos(a), -np.sin(a)], [0.0, np.sin(a), np.cos(a)]])


def worn(m, p):
    """Places on the crown, on man `m`'s head, in his own frame."""
    return (np.asarray(p, float) * CROWN_SIZE[m]) @ _tilt(m).T + CROWN_AT[m]


def crown_back(m, p):
    return ((np.asarray(p, float) - CROWN_AT[m]) @ _tilt(m)) / CROWN_SIZE[m]


@lru_cache(maxsize=None)
def meshes(level=0):
    """Every shell where it stands: [(name, points, triangles, what it is a copy of)]."""
    out = []
    for m in MEN:
        p, t = pieces.low(m, level)
        out.append((m, put(m, p), t, m))
    for m in MEN:
        p, t = pieces.low(m + 'feet', level)
        out.append((m + 'feet', put(m, p), t, m + 'feet'))
    for m in MEN:
        p, t = pieces.low('crown', level)
        out.append((m + 'crown', put(m, worn(m, p)), t, 'crown'))
    return out


def joined(shells):
    n = np.cumsum([0] + [len(s[1]) for s in shells])
    return np.concatenate([s[1] for s in shells]), np.concatenate([np.asarray(s[2], int) + k for s, k in zip(shells, n)]), n


def few(level=0):
    P, T, _ = joined(meshes(level))
    return P, T


def told(points, tris=None):
    """Each point's shell (its number in `meshes()`), by the mesh of the level it is of: its whole connected piece lies on one."""
    from scipy.spatial import cKDTree
    points = np.asarray(points, float)
    for level in (0, 1, 2):
        P, _, n = joined(meshes(level))
        if len(P) == len(points) and np.abs(P - points).max() < 1e-4:  # (as they were laid)
            return np.searchsorted(n, np.arange(len(P)), side='right') - 1, level
    P, _, n = joined(meshes(0))
    of = np.searchsorted(n, cKDTree(P).query(points)[1], side='right') - 1
    if tris is not None:
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        e = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]]])
        count, label = connected_components(coo_matrix((np.ones(len(e), np.int8), (e[:, 0], e[:, 1])), shape=(len(points), len(points))), directed=False)
        votes = np.zeros((count, len(n) - 1))
        np.add.at(votes, (label, of), 1.0)
        of = votes.argmax(1)[label]
    return of, 0


def twins(points, tris):
    """For each triangle, the one whose place on the page it takes (itself, if it has its own), and which of its corners each corner is."""
    shells = meshes(0)
    _, T, n = joined(shells)
    assert len(T) == len(tris) and (T == tris).all(), 'the mesh is not as it was laid'
    at = np.cumsum([0] + [len(s[2]) for s in shells])
    which, corner = np.arange(len(tris)), np.tile(np.arange(3), (len(tris), 1))
    first, second = (k for k, s in enumerate(shells) if s[3] == 'crown')
    which[at[second]:at[second + 1]] = np.arange(at[first], at[first + 1])
    return which, corner


def lighter(level, points, tris, corner_uv, target):
    """A farther level of detail: each piece as it was brought down, its corners given the page's places where they lie on the finer one."""
    import mesh_ops
    near, far = meshes(0), meshes(level)
    at = np.cumsum([0] + [len(s[2]) for s in near])
    uv, had = [], {}
    for k, (name, p, t, kind) in enumerate(far):
        if kind not in had:
            had[kind] = mesh_ops.uvs_by_chart(near[k][1], np.asarray(near[k][2], int), corner_uv[at[k]:at[k + 1]], p, np.asarray(t, int))
        uv.append(had[kind])
    P, T, _ = joined(far)
    return P, T, np.concatenate(uv)


def shares(points, tris, names):
    """The weights of a mesh of them: (N, bones)."""
    points = np.asarray(points, float)
    of, level = told(points, tris)
    shells = meshes(level)
    w = np.zeros((len(points), len(names)))
    col = {n: k for k, n in enumerate(names)}
    for k in np.unique(of):
        name, on = shells[k][0], of == k
        m = name[0]
        p = back(m, points[on])
        if name.endswith('crown'):
            part = {'crown': np.ones(on.sum())}
        elif name.endswith('feet'):
            part = priests_skin.feet(m, p)
        else:
            part = priests_skin.man(m, p, shells[k][2] if len(shells[k][2]) and len(shells[k][1]) == on.sum() else None)
        for b, v in part.items():
            w[on, col[f'{m}_{b}']] += v
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
