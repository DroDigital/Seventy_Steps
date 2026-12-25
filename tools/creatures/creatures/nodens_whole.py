"""
Nodens's pieces joined (docs/creature_models/nodens.md, Phase 21a): the god, the shell he stands in, the two dolphins under it, his twelve locks
and the flames on them, each a shell of its own, already brought down to its share of the triangles and set where it belongs. What each of their
points is carried by is told here too (nodens_skin.py for the god; the shell is stiff). The right dolphin is the left one's looking-glass self and
takes its place on the page, and so do the locks and the flames each a first one's (`twins`), so that a page of 1024 has room for his face and hands.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import nodens_locks as locks
import nodens_pieces as pieces
import nodens_plan as plan
import region_skin as rs


@lru_cache(maxsize=None)
def meshes(level=0):
    """Every shell where it stands: [(name, points, triangles, what it is a copy of)]."""
    p, t = pieces.low('god', level)
    out = [('god', plan.man(p), t, 'god')]
    p, t = pieces.low('shell', level)
    out.append(('shell', p + [0.0, plan.SHELL_BOTTOM, 0.0], t, 'shell'))
    p, t = pieces.low('dolphin', level)
    out += [('dolphinL', plan.dolphin(p, 'L'), t, 'dolphin'), ('dolphinR', plan.dolphin(p, 'R'), t[:, ::-1], 'dolphin')]
    return out + locks.meshes(level) + [f[:4] for f in locks.flames(level)]


def joined(shells):
    n = np.cumsum([0] + [len(s[1]) for s in shells])
    return np.concatenate([s[1] for s in shells]), np.concatenate([np.asarray(s[2], int) + k for s, k in zip(shells, n)]), n


def few(level=0):
    P, T, _ = joined(meshes(level))
    return P, T


# -- which shell a point is of ------------------------------------------------------------------------------------------------------------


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
    first, at = {}, np.cumsum([0] + [len(s[2]) for s in shells])
    which, corner = np.arange(len(tris)), np.tile(np.arange(3), (len(tris), 1))
    for k, s in enumerate(shells):
        f = first.setdefault(s[3], k)
        if f == k:
            continue
        rows = np.arange(at[k], at[k + 1])
        which[rows] = np.arange(at[f], at[f + 1])
        own, theirs = tris[rows] - n[k], tris[which[rows]] - n[f]
        corner[rows] = (own[:, :, None] == theirs[:, None, :]).argmax(2)
    return which, corner


def lighter(level, points, tris, corner_uv, target):
    """A farther level of detail: each piece as it was brought down, its corners given the page's places where they lie on the finer one."""
    import mesh_ops
    near, far = meshes(0), meshes(level)
    at = np.cumsum([0] + [len(s[2]) for s in near])
    kin = {}
    for k, s in enumerate(near):
        kin.setdefault(s[3], k)
    by_name = {s[0]: k for k, s in enumerate(near)}
    uv, had = [], {}
    for name, p, t, kind in far:
        f = kin[kind]
        if kind in had:
            _, ft = had[kind]
            order = (np.asarray(t)[:, :, None] == ft[:, None, :]).argmax(2)
            uv.append(np.take_along_axis(had[kind + '_uv'], order[:, :, None], 1))
            continue
        assert by_name[name] == f, f'{name}: the first of its kind at a far level is not the first at the near one'
        got = mesh_ops.uvs_by_chart(near[f][1], np.asarray(near[f][2], int), corner_uv[at[f]:at[f + 1]], p, np.asarray(t, int))
        had[kind], had[kind + '_uv'] = (p, np.asarray(t, int)), got
        uv.append(got)
    P, T, _ = joined(far)
    return P, T, np.concatenate(uv)


# -- what carries each point ----------------------------------------------------------------------------------------------------------------


def dolphin_shares(p, s):
    """A dolphin's own bones, by where a point is along it; its fins by how far out they go."""
    q = plan.dolphin_back(p, s)
    x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]
    out = {}
    head = rs.smooth(0.44, 0.68, z)
    out['dhd' + s] = head
    left = np.ones(len(q))
    before = 'dol' + s
    tail = {}
    joints = [plan.TAIL_J[k][2] for k in range(5)]
    for k, b in enumerate(plan.DTAIL):
        soft = 0.085 if k < 4 else 0.05
        over = rs.smooth(joints[k] + soft, joints[k] - soft, z)
        tail[before] = left * (1.0 - over)
        left = left * over
        before = b + s
    tail[before] = left
    tail['dol' + s] = tail['dol' + s] * (1.0 - head)
    a, b, c = (np.array(v) for v in plan.DOLPHIN_J['fin'])
    along = (np.stack([x, y, z], 1) - a) @ ((c - a) / np.linalg.norm(c - a))
    fin = rs.smooth(-0.005, 0.055, along) * rs.smooth(0.27, 0.21, y) * rs.smooth(0.26, 0.34, z) * rs.smooth(0.66, 0.60, z)
    half = float((b - a) @ ((c - a) / np.linalg.norm(c - a)))
    tip = rs.smooth(half - 0.05, half + 0.05, along)
    for k in tail:
        out[k] = out.get(k, 0.0) + tail[k] * (1.0 - fin)
    out['dhd' + s] = out['dhd' + s] * (1.0 - fin)
    out['dfa' + s], out['dfb' + s] = fin * (1.0 - tip), fin * tip
    return out


def shares(points, tris, names):
    """The weights of a mesh of him: (N, bones)."""
    import nodens_skin
    points = np.asarray(points, float)
    of, level = told(points, tris)
    shells = meshes(level)
    on_flame = {f[0]: f[4] for f in locks.flames(0)}
    w = np.zeros((len(points), len(names)))
    col = {n: k for k, n in enumerate(names)}
    for k in np.unique(of):
        name, on = shells[k][0], of == k
        if name == 'god':
            part = nodens_skin.shares(plan.man_back(points[on]))
        elif name == 'shell':
            part = {'shell': np.ones(on.sum())}
        elif name.startswith('dolphin'):
            part = dolphin_shares(points[on], name[-1])
        elif name.startswith('flame'):
            part = {on_flame[name]: np.ones(on.sum())}
        else:
            part = locks.shares(name, points[on])
        for b, v in part.items():
            w[on, col[b]] += v
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
