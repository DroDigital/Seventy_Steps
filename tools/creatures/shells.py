"""
A body made of several pieces, each generated apart by Tripo AI and laid as a shell of its own (2026-12-24, Phase 20c; first done by hand for
Shub-Niggurath: creatures/shub_niggurath_pieces.py and _whole.py). A `Piece` is cut out of what was generated: closed on a grid
(tripo_field.py), cut, its largest shell drawn again, and brought down to its share of the triangles at each level of detail. A `Shell` is a piece
laid somewhere: where a point of it stands, and what bones carry it. `Laid` hands the lot to build.py (`body`, `few`, `twins`, `lighter`) and to the
page (`which`, `raw`, `own`); a piece laid twice is on the page once. `skin(laid)` is the skeleton that weights each connected shell by its own
piece. Pure numpy and scipy.
"""

from __future__ import annotations

import hashlib
import os
from dataclasses import dataclass
from functools import lru_cache
from types import SimpleNamespace
from typing import Callable

import numpy as np
from scipy.spatial import cKDTree

import tripo
from rig import Skeleton

BUILD = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build')


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def turned(P):
    """What was made facing its +x, turned to face +z."""
    return np.stack([-P[:, 2], P[:, 1], P[:, 0]], 1)


def steps(x, names, blend=0.4):
    """Down a chain: what each joint carries at `x` (0 its root, one a joint)."""
    x = np.clip(np.asarray(x, float), 0.0, len(names))
    out, left = {}, np.ones(len(x))
    for i, n in enumerate(names):
        over = smooth(i + 1 - blend, i + 1 + blend, x) if i < len(names) - 1 else np.zeros(len(x))
        out[n] = left * (1.0 - over)
        left = left * over
    return out


@dataclass
class Piece:
    source: str  # the folder of build/ it was brought down into
    voxel: float  # of its own height
    closed: float  # what is narrower than twice this is filled (0: nothing)
    cut: Callable  # (points, field) -> the field cut
    share: tuple  # the triangles one of it is given, at each level of detail
    faced: Callable | None = None
    larger: Callable | None = None  # (points) -> what is drawn larger while it is brought down (gug_reduce.collapsed)
    version: int = 1  # of the cut: raised when `cut` or `larger` changes
    far: Callable | None = None  # (points, triangles, how many) -> the same: how its farther levels are made from its first, where the collapse will not go so far


@dataclass
class Shell:
    name: str
    kind: str
    place: Callable  # its points as generated -> metres
    shares: Callable  # its points as generated -> {bone: how much of each it carries}


def filled(f, r, s):
    """A field with what is narrower than twice `r` filled: the shell grown by `r`, then drawn back by as much."""
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    if r <= 0.0:
        return f
    grown = distance_transform_edt(np.pad(f < r, 3)) * s
    back = (r - grown)[3:-3, 3:-3, 3:-3]
    return gaussian_filter(np.minimum(np.where(f < r, back, r), np.maximum(f, -r)).astype(np.float32), 0.7)


class Pieces:
    """The pieces of one creature, by kind; what is worked out is kept beside the first of them (build/<id>/)."""

    def __init__(self, id_, pieces):
        self.of, self.work = pieces, os.path.join(BUILD, id_)
        self._raw, self._kept = {}, {}

    def raw(self, kind):
        """A piece as generated, one high: its points, normals and colours, and its welded mesh."""
        if kind not in self._raw:
            import mesh_ops
            p = self.of[kind]
            b = tripo.Body(p.source, 1.0)
            uv = np.zeros((len(b.P), 2))
            uv[np.asarray(b.T).ravel()] = np.asarray(b.UV, float).reshape(-1, 2) if len(b.UV) != len(b.P) else np.asarray(b.UV, float)[np.asarray(b.T).ravel()]
            h, w = b.tex.shape[:2]
            rgb = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
            face = p.faced or (lambda q: q)
            P = face(b.P)
            q, t = b.welded()
            self._raw[kind] = (P, mesh_ops.normals(P, np.asarray(b.T, int)), rgb, face(q), t)
        return self._raw[kind]

    def kept(self, name, key, make):
        path = os.path.join(self.work, f'{name}_{hashlib.sha1(repr(key).encode()).hexdigest()[:10]}.npz')
        if path not in self._kept:
            if not os.path.exists(path):
                os.makedirs(self.work, exist_ok=True)
                np.savez(path, **make())
            d = np.load(path)
            self._kept[path] = {k: d[k] for k in d.files}
        return self._kept[path]

    def whole(self, kind):
        """A piece cut, dense."""
        p = self.of[kind]

        def make():
            import sdf
            import tripo_field
            s = p.voxel
            Q, _, N = tripo_field.closed(*self.raw(kind)[3:], s)
            lo, hi = Q.min(0) - 4 * s, Q.max(0) + 4 * s
            n = tuple(np.ceil((hi - lo) / s).astype(int) + 1)
            g = tripo_field.grid(lo, n, s)
            f = p.cut(g, filled(tripo_field.signed(Q, N, g, far=0.12).reshape(n), p.closed, s).reshape(-1))
            P, F = tripo_field.largest(*sdf.surface_nets(np.asarray(f, np.float32).reshape(n), lo, s))
            T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
            v = np.einsum('nk,nk->n', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum()
            return {'P': P, 'T': T if v > 0 else T[:, ::-1]}
        d = self.kept('cut_' + kind, (p.source, p.voxel, p.closed, p.version), make)
        return d['P'], np.asarray(d['T'], int)

    def mesh(self, kind, level=0):
        """One of a kind at a level of detail, in its own frame: points, triangles."""
        p = self.of[kind]
        far = level > 0 and p.far is not None

        def make():
            import gug_reduce
            import mesh_ops
            if far:
                q, t = p.far(*self.mesh(kind, 0), p.share[level])
                return {'P': q, 'T': t}
            P, T = self.whole(kind)
            many = max(6000, 5 * p.share[0])
            if len(T) > many:
                P, T = mesh_ops.decimate(P, T, many)
            q, t = gug_reduce.collapsed(P, T, p.share[level], p.larger(P) if p.larger else ())
            return {'P': q, 'T': t}
        d = self.kept(f'{kind}{level}{"far" if far else ""}', (p.source, p.voxel, p.closed, p.version, p.share), make)
        return d['P'], np.asarray(d['T'], int)

    def own(self, kind, at, power=0.6, least=0.3, most=1.5):
        """The piece's own light and dark at points of it as generated, about its middle one, and its own colour there."""
        import tripo_paint
        P, _, rgb = self.raw(kind)[:3]
        d, i = cKDTree(P).query(at, k=14)
        w = 1.0 / (d + 0.003)
        w /= w.sum(1, keepdims=True)
        lum = tripo_paint.luma(rgb)
        return np.clip(((lum[i] * w).sum(1) / max(float(np.median(lum)), 1e-3)) ** power, least, most), (rgb[i] * w[:, :, None]).sum(1)


STAYS = dict(share=0.20, knee=50.0, top=60.0)  # a piece's light as Tripo painted it, but that no one flank is lit and the other in shade: what `coloured` is asked for


def coloured(cloud, raw, faced, middle, reach=0.3, share=0.75, most=0.12, cast=None, thin=3, knee=1.5, top=2.2):
    """The colours a piece was generated with, at points of it as generated (`raw`, facing `faced`), brought to the brightness `middle` (tripo_colours.py
    `own`: the author's rule of 2026-12-24), and how light each is about its middle one. A colour stronger than half of `most` is bent over, so that it
    never passes that: pieces generated apart are of one body then. `cast`: the colour the piece's middle leans to, where what it was made with is not its
    sheet's (a grey with no lean at all is plain blue under the game's moon); every point is turned by as much, so what differs in it differs still.
    `share`: how much of the broad light it was painted with is evened; `knee` and `top`: from where, in middles, its highlights are bent over, and to
    what they are held (the author, 2026-12-24: they are liked, and stay; a new page asks for little of the one and a `knee` out of reach).
    `cloud` is the piece's points, normals and colours."""
    import tripo_colours
    P, N, rgb = (np.asarray(v)[::thin] for v in cloud)
    col, lum, _ = tripo_colours.own(raw, faced, (P, N, rgb, P), middle, reach=reach, share=share, knee=knee, top=top)
    grey = tripo_colours.luma(col)[:, None]
    if cast is not None:
        was = tripo_colours.luma(rgb)[:, None]
        lean = np.asarray(cast, float) - tripo_colours.luma(cast)
        col = col + (lean / middle - np.median((rgb - was) / np.maximum(was, 0.05), 0)) * grey
        grey = tripo_colours.luma(col)[:, None]
    strong = np.linalg.norm(col - grey, axis=1)
    drawn = np.where(strong > most / 2, most - (most / 2) ** 2 / np.maximum(strong, 1e-6), strong)
    return np.clip(grey + (col - grey) * (drawn / np.maximum(strong, 1e-6))[:, None], 0.0, 1.0), lum


def _out(P, T):
    """Whether a shell's faces look out of it."""
    c = P.mean(0)
    return np.einsum('nk,nk->n', P[T[:, 0]] - c, np.cross(P[T[:, 1]] - c, P[T[:, 2]] - c)).sum() > 0


class Laid:
    """Shells of pieces, joined."""

    def __init__(self, pieces, shells):
        self.pieces, self.shells = pieces, shells
        self.meshes = lru_cache(maxsize=3)(self._meshes)
        self.body = lru_cache(maxsize=1)(self._body)

    def _meshes(self, level=0):
        """Every shell where it stands: [(name, points, triangles, its kind, its points as generated)]."""
        out = []
        for s in self.shells:
            raw, T = self.pieces.mesh(s.kind, level)
            P = s.place(raw)
            out.append((s.name, P, T if _out(P, T) else T[:, ::-1], s.kind, raw))
        return out

    def joined(self, level=0):
        shells = self.meshes(level)
        n = np.cumsum([0] + [len(s[1]) for s in shells])
        return np.concatenate([s[1] for s in shells]), np.concatenate([s[2] + k for s, k in zip(shells, n)]), n

    def _body(self):
        """The mesh build.py takes: the shells joined, their points set so that its smoothing gives them back as they are."""
        import hypnos_body
        P, T, _ = self.joined()
        return hypnos_body.sharpened(P, T), T

    def few(self, _target):
        P, T, _ = self.joined()
        return P, T

    def told(self, points, level=0):
        """Which shell each point is of."""
        P, _, n = self.joined(level)
        return np.searchsorted(n, cKDTree(P).query(points)[1], side='right') - 1

    def twins(self, points, tris):
        """For each triangle, the one whose place on the page it takes (itself, if it has its own), and which of its corners each corner is."""
        shells = self.meshes()
        _, T, _ = self.joined()
        assert len(T) == len(tris) and (T == tris).all(), 'the builder kept the triangles in their order'
        first, at, start = {}, 0, []
        for _, _, t, kind, _ in shells:
            start.append(at)
            first.setdefault(kind, len(start) - 1)
            at += len(t)
        which, corner = np.arange(len(tris)), np.tile(np.arange(3), (len(tris), 1))
        for k, (_, _, t, kind, _) in enumerate(shells):
            one = first[kind]
            on = slice(start[k], start[k] + len(t))
            which[on] = start[one] + np.arange(len(t))
            if not (t == shells[one][2]).all():
                corner[on] = [2, 1, 0]
        return which, corner

    def lighter(self, level, points, tris, corner_uv, _target):
        """A farther level: each piece brought down further, its corners' places on the page found on the first level's."""
        import mesh_ops
        near, far = self.meshes(), self.meshes(level)
        P, T, _ = self.joined(level)
        start, page = 0, {}
        for _, _, t, kind, raw in near:
            if kind not in page:
                p, f = self.pieces.mesh(kind, level)
                page[kind] = (f, mesh_ops.uvs_by_chart(raw, t, corner_uv[start:start + len(t)], p, f))
            start += len(t)
        return P, T, np.concatenate([page[kind][1] if (t == page[kind][0]).all() else page[kind][1][:, ::-1] for _, _, t, kind, _ in far])

    def dense(self, names):
        """Points of every shell with what carries them: [(points, weights)] in the shells' order."""
        out = []
        for s in self.shells:
            raw = np.concatenate([self.pieces.mesh(s.kind, 0)[0], self.pieces.whole(s.kind)[0][::23]])
            w = np.zeros((len(raw), len(names)), np.float32)
            for bone, share in s.shares(raw).items():
                w[:, names.index(bone)] += share
            out.append((s.place(raw), w / np.maximum(w.sum(1, keepdims=True), 1e-6)))
        return out

    # -- for its page -----------------------------------------------------------------------------------------------------------------------

    def which(self, surf):
        """The number of the shell each texel is of: the mesh's connected shells (its points welded), each the one its points lie by."""
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        lod = surf.lod
        _, at = np.unique(np.round(lod['pos'], 5), axis=0, return_inverse=True)
        at = at.ravel()
        tris = at[lod['tris']]
        a, b = np.concatenate([tris[:, 0], tris[:, 1]]), np.concatenate([tris[:, 1], tris[:, 2]])
        label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(at.max() + 1,) * 2), directed=False)[1][at]
        votes = np.zeros((label.max() + 1, len(self.shells)), np.float32)
        np.add.at(votes, (label, self.told(lod['pos'])), 1.0)
        mine = votes.argmax(1)[label]
        out = np.full(surf.mask.shape, -1)
        out[surf.mask] = mine[lod['tris'][surf.tri[surf.mask], 0]]
        return out

    def raw(self, shell, p):
        """Where points of a laid shell were on its piece as generated."""
        q = self.pieces.whole(shell.kind)[0]
        d, i = cKDTree(shell.place(q)).query(p, k=4)
        w = 1.0 / (d + 0.0004 * np.ptp(p[:, 1]))
        return (q[i] * (w / w.sum(1, keepdims=True))[:, :, None]).sum(1)

    def faced(self, shell, p):
        """And which way they faced there."""
        import mesh_ops
        q, t = self.pieces.whole(shell.kind)[:2]
        return mesh_ops.normals(np.asarray(q, float), np.asarray(t, int))[cKDTree(shell.place(q)).query(p)[1]]


class Skin(tripo.Fitted):
    """A skeleton, each connected shell of a mesh weighted by the points of the piece it is (`MESHED`). `laid` is its class's."""

    MESHED = True
    laid: Laid

    def dense(self):
        if getattr(self, '_w', None) is None:
            own = self.laid.dense(self.names)
            self._w = np.concatenate([w for _, w in own])
            self._P = np.concatenate([p for p, _ in own])
            self._own = [(cKDTree(p), w) for p, w in own]
        return self._w

    @property
    def body(self):
        self.dense()
        return SimpleNamespace(P=self._P)

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        self.dense()
        points = np.asarray(points, float)
        shell = self.laid.told(points) if faces is None else self._shells(points, np.asarray(faces, int))
        w = np.zeros((len(points), len(self.names)))
        for k in np.unique(shell):
            on = shell == k
            tree, own = self._own[k]
            d, i = tree.query(points[on], k=3)
            near = 1.0 / (d + 0.0006 * float(np.ptp(self._P[:, 1])))
            near /= near.sum(1, keepdims=True)
            w[on] = (own[i] * near[:, :, None]).sum(1)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def _shells(self, points, faces):
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        a, b = faces.ravel(), np.roll(faces, 1, 1).ravel()
        count, label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(len(points),) * 2), directed=False)
        d = np.stack([tree.query(points)[0] for tree, _ in self._own], 1)
        votes = np.zeros((count, d.shape[1]))
        np.add.at(votes, label, np.minimum(d, 0.06 * float(np.ptp(self._P[:, 1]))))
        return votes.argmin(1)[label]

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_w', '_P', '_own')})


def skin(sk, laid_):
    """The skeleton `sk`, carrying what is laid."""
    class Own(Skin):
        laid = laid_
    sk.__class__ = Own
    return sk


# -- for a page -----------------------------------------------------------------------------------------------------------------------------------


def hexed(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255]) / 255


def over(col, to, share):
    return col + (to - col) * np.clip(share, 0.0, 1.0)[:, None]


def mist(p, per_metre, seed, octaves=3):
    """Smooth noise at points of the body's own space, 0..1 (paint.Kit.noise, for a few points at a time)."""
    from paint import _value_noise
    out, amp, total = np.zeros(len(p)), 1.0, 0.0
    for o in range(octaves):
        out += amp * _value_noise((p * per_metre * 2 ** o)[None], seed + 17 * o)[0]
        total += amp
        amp *= 0.5
    return out / total
