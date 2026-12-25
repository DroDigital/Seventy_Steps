"""
A body put together from shells (2026-12-23, Phase 19a; the way of rhan_tegoth_whole.py and hastur_whole.py, made a kit for bodies that share
their pieces): each piece Tripo AI made, cut and brought down to its own share of the triangles, stands where it is laid as a closed or open
shell of its own. A `Shell` keeps beside its mesh the generated points it came from, laid the same way, with their colours, their places as
generated and what carries each: the skin's weights and the page are read from those. `Whole` gives build.py the mesh, the twins (a piece laid
more than once has one place on the page), the farther levels of detail (each shell collapsed by itself) and the weights; `Skin` is the skeleton
that is weighted by them; `painted` paints a page shell by shell.
"""

from __future__ import annotations

from dataclasses import dataclass
from types import SimpleNamespace

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

from rig import Skeleton

KEPT = 14000  # the most generated points of a shell the weights are read from


@dataclass
class Shell:
    name: str
    P: np.ndarray  # its mesh where it stands at rest
    T: np.ndarray
    cloud: tuple  # the generated points where they were laid: (points, normals, colours, places as generated)
    shares: dict  # {bone: how much of each of them it carries}
    kin: str = ''  # what it is a copy of (one place on the page); itself if nothing is said
    far: tuple = (0.45, 0.18)  # the triangles of the two farther levels, a share of its own
    skin: np.ndarray | None = None  # the points `shares` is told at, where they are not the cloud's

    def __post_init__(self):
        self.P, self.T = np.asarray(self.P, float), np.asarray(self.T, int)
        self.kin = self.kin or self.name


def labels(n, faces):
    """Which connected piece each of `n` points is of: (how many, each point's)."""
    faces = np.asarray(faces, int)
    a, b = np.concatenate([faces[:, 0], faces[:, 1]]), np.concatenate([faces[:, 1], faces[:, 2]])
    return connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(n, n)), directed=False)


class Whole:
    def __init__(self, shells):
        self.shells = list(shells)
        self.names = [s.name for s in self.shells]
        assert len(set(self.names)) == len(self.names), 'two shells of one name'
        self.n = np.cumsum([0] + [len(s.P) for s in self.shells])
        self.P = np.concatenate([s.P for s in self.shells])
        self.T = np.concatenate([s.T + k for s, k in zip(self.shells, self.n)])
        self.tree = cKDTree(self.P)
        self.of = np.repeat(np.arange(len(self.shells)), [len(s.P) for s in self.shells])
        self._near = {}

    def body(self):
        """The mesh build.py takes: its points set so that the builder's smoothing gives them back as they are."""
        import sys
        import os
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'creatures'))
        import hypnos_body
        return hypnos_body.sharpened(self.P, self.T), self.T

    def shell_of(self, points, faces=None):
        """Which shell each point of a mesh is of: its whole connected piece goes to the shell most of its points lie on."""
        near = self.of[self.tree.query(points)[1]]
        if faces is None:
            return near
        count, label = labels(len(points), faces)
        votes = np.zeros((count, len(self.shells)), np.float32)
        np.add.at(votes, (label, near), 1.0)
        return votes.argmax(1)[label]

    # -- one place on the page for every copy ----------------------------------------------------------------------------------------

    def twins(self, points, tris):
        """For each triangle, the one whose place on the page it takes (itself, if it has its own), and which of its corners each is."""
        at = self.tree.query(points)[1]
        votes = self.of[at][tris]
        of = np.where(votes[:, 1] == votes[:, 2], votes[:, 1], votes[:, 0])
        first = {}
        copy = np.array([first.setdefault(s.kin, k) for k, s in enumerate(self.shells)])
        local = at[tris] - self.n[of][:, None]
        seen = {(int(of[t]), tuple(sorted(local[t]))): t for t in range(len(tris)) if copy[of[t]] == of[t]}
        which, corner = np.arange(len(tris)), np.tile(np.arange(3), (len(tris), 1))
        for t in np.flatnonzero(copy[of] != of):
            m = seen[int(copy[of[t]]), tuple(sorted(local[t]))]
            which[t] = m
            corner[t] = [int(np.flatnonzero(local[m] == c)[0]) for c in local[t]]
        return which, corner

    # -- the farther levels ----------------------------------------------------------------------------------------------------------

    def lighter(self, level, points, tris, corner_uv, target):
        """A farther level of detail: each shell collapsed by itself to its share, the whole within `target`."""
        import mesh_close
        import mesh_ops
        votes = self.of[self.tree.query(points)[1]][tris]
        of = np.where(votes[:, 1] == votes[:, 2], votes[:, 1], votes[:, 0])
        want = np.array([max(len(s.T) * s.far[level - 1], 4.0) for s in self.shells])
        want *= min(1.0, target / want.sum())
        out = []
        for k in range(len(self.shells)):
            on = np.flatnonzero(of == k)
            used, local = np.unique(tris[on], return_inverse=True)
            p, t, uv = points[used], local.reshape(-1, 3), corner_uv[on]
            q, s = mesh_close._collapsed(mesh_ops, p, t, int(want[k]))
            if len(s) > 1.2 * want[k]:
                q, s = mesh_close._collapsed(mesh_ops, *parted(p, t), int(want[k]))
            q = np.clip(q, p.min(0), p.max(0))  # (a few triangles for a hat stand prouder than the hat: no farther than it reaches)
            out.append((q, s, mesh_ops.uvs_by_chart(p, t, uv, q, s)))
        n = np.cumsum([0] + [len(p) for p, _, _ in out])
        return (np.concatenate([p for p, _, _ in out]), np.concatenate([np.asarray(t, int) + k for (_, t, _), k in zip(out, n)]),
                np.concatenate([uv for _, _, uv in out]))

    # -- what carries it -------------------------------------------------------------------------------------------------------------

    def table(self, k, names):
        """The shell's generated points (a good many of them) and their weights over the skeleton's bones."""
        if k not in self._near:
            s = self.shells[k]
            Q = s.cloud[0] if s.skin is None else np.asarray(s.skin, float)
            i = np.arange(len(Q)) if len(Q) <= KEPT else np.sort(np.random.default_rng(5).choice(len(Q), KEPT, replace=False))
            w = np.zeros((len(i), len(names)), np.float32)
            for bone, share in s.shares.items():
                w[:, names.index(bone)] += np.broadcast_to(np.asarray(share, float), (len(Q),))[i]
            total = w.sum(1, keepdims=True)
            assert (total > 1e-4).all(), f'{s.name}: {int((total <= 1e-4).sum())} points nothing carries'
            self._near[k] = (Q[i], w / total, cKDTree(Q[i]))
        return self._near[k]

    def weigh(self, names, points, faces=None):
        """Every point's share of every bone (N, bones)."""
        points = np.asarray(points, float)
        of = self.shell_of(points, faces)
        w = np.zeros((len(points), len(names)))
        for k in np.unique(of):
            on = of == k
            _, shares, tree = self.table(k, names)
            d, i = tree.query(points[on], k=min(4, len(shares)))
            d, i = d.reshape(on.sum(), -1), i.reshape(on.sum(), -1)
            near = 1.0 / (d ** 2 + 1e-6)
            near /= near.sum(1, keepdims=True)
            w[on] = (shares[i] * near[:, :, None]).sum(1)
        return w


def parted(P, T):
    """A shell whose thin places closed up on themselves (four faces at one edge: a coat's skirt brought down to few triangles), its two sides
    given points of their own there, or it cannot be thinned past them: each face stays with the one across the edge that it bends to least."""
    T = np.asarray(T, int)
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    root = np.arange(T.size)

    def find(i):
        while root[i] != i:
            root[i] = i = root[root[i]]
        return i
    at = {}
    for t, tri in enumerate(T):
        for i in range(3):
            a, b = i, (i + 1) % 3
            at.setdefault((min(tri[a], tri[b]), max(tri[a], tri[b])), []).append((t, tri[a] < tri[b], 3 * t + (a if tri[a] < tri[b] else b), 3 * t + (b if tri[a] < tri[b] else a)))
    for faces in at.values():
        on, off = [f for f in faces if f[1]], [f for f in faces if not f[1]]
        for _, i, j in sorted((-float(n[p[0]] @ n[q[0]]), i, j) for i, p in enumerate(on) for j, q in enumerate(off)):
            if on[i] and off[j]:
                for e in (2, 3):
                    root[find(on[i][e])] = find(off[j][e])
                on[i] = off[j] = None
    corner = np.array([find(i) for i in range(T.size)])
    own, tris = np.unique(corner, return_inverse=True)
    return P[T.reshape(-1)[own]], tris.reshape(-1, 3)


class Skin(Skeleton):
    """A skeleton weighted by a `Whole` (`sk.whole = lambda: ...`, set where the skeleton is made)."""

    MESHED = True

    def dense(self):
        """The weights of the generated points of every shell, for the parts' capsules."""
        if getattr(self, '_dense', None) is None:
            whole = self.whole()
            tables = [whole.table(k, self.names) for k in range(len(whole.shells))]
            self._dense = (np.concatenate([t[0] for t in tables]), np.concatenate([t[1] for t in tables]))
        return self._dense[1]

    @property
    def body(self):
        self.dense()
        return SimpleNamespace(P=self._dense[0])

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        w = self.whole().weigh(self.names, points, faces)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py; the generated points stay behind)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_dense', 'whole')})


# -- the page ------------------------------------------------------------------------------------------------------------------------------


def painted(surf, whole, colour):
    """A page painted shell by shell: `colour(shell, p, n, ao)` gives each texel's colour (N, 3) and its own light (N,) or None."""
    page, glow = np.zeros(surf.pos.shape), np.zeros(surf.mask.shape)
    lod = surf.lod
    _, at = np.unique(np.round(lod['pos'], 5), axis=0, return_inverse=True)
    at = at.ravel()
    mine = whole.shell_of(np.stack([np.bincount(at, lod['pos'][:, a]) / np.bincount(at) for a in range(3)], 1), at[lod['tris']])[at]
    which = np.full(surf.mask.shape, -1)
    which[surf.mask] = mine[lod['tris'][surf.tri[surf.mask], 0]]
    for k in np.unique(which[surf.mask]):
        m = which == k
        col, own = colour(whole.shells[k], surf.pos[m], surf.nrm[m], surf.ao[m])
        page[m] = col
        if own is not None:
            glow[m] = own
    return np.clip(page, 0.0, 1.0), glow
