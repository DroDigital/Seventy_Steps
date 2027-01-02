"""
An original as the generator made it, where it lies on a creature (tools/creatures/wear.py): its dense points and triangles, its own unwrap, and the
islands that unwrap is cut into. What is asked of it is what lies under a point of the creature's mesh (`look`): which island, where on its texture, and how
the texture runs there; and, for the corners of a triangle that is to lie on one stretch of one island, the place each has on that stretch (`placed`).
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

from tripo import _closest

FACING = 0.03  # metres a point's normal may be turned away by, end for end, before the far side of a thin thing (an ear, a hem) is taken for it
SIDE = 2048  # texels: the grain the slacks below are said in
NEAR = 12  # triangles of an island tried for a corner's place on it
GRAIN = 1800  # dots a creature is high: about what its own original has, and the measure of what of a texture shows on it, however fine a piece of it is
MOST = 400000  # triangles of an original that are kept: a generated body of two million has one to every two texels, which tells no more than one to ten
ROUGH = 20000  # places of an original by which it is told roughly how far off it is
ABOUT = 0.5  # how far too far, as a share of it, one that lies far off may first be said to be


def islands(n, tris):
    """Which island of its unwrap each triangle is on: the generator gives a point two places only where its unwrap is cut, so an island is what holds
    together by the points' own numbers. (how many, each triangle's)"""
    a, b = np.concatenate([tris[:, 0], tris[:, 1]]), np.concatenate([tris[:, 1], tris[:, 2]])
    count, of = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(n, n)), directed=False)
    return count, of[tris[:, 0]]


def spread(p, uv):
    """How large each triangle is on the body and, with its sign (its turn), on the texture: (T,), (T,)."""
    e, f = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    return 0.5 * np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1), 0.5 * (e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0])


def straight_maps(tri, uv, tris, points, rounds=2):
    """How the texture runs at each triangle (T, 2, 3): how far a step on the body carries across it, evened over the triangles about it, which on so dense
    a mesh are each too small to say it alone."""
    e1, e2 = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    d00, d01, d11 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1)
    den = np.maximum(d00 * d11 - d01 * d01, 1e-24)[:, None]
    g1, g2 = (d11[:, None] * e1 - d01[:, None] * e2) / den, (d00[:, None] * e2 - d01[:, None] * e1) / den  # (what a step has of each edge)
    f1, f2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    m = f1[:, :, None] * g1[:, None, :] + f2[:, :, None] * g2[:, None, :]
    weight = np.sqrt(den[:, 0])  # (twice its area)
    good = (weight > 1e-14) & np.isfinite(m).all((1, 2))
    m[~good], weight[~good] = 0.0, 0.0
    for _ in range(rounds):
        flat = (m * weight[:, None, None]).reshape(len(m), 6)
        total = np.bincount(tris.reshape(-1), np.repeat(weight, 3), minlength=points)
        at = np.stack([np.bincount(tris.reshape(-1), np.repeat(flat[:, c], 3), minlength=points) for c in range(6)], 1) / np.maximum(total, 1e-18)[:, None]
        m = at[tris].mean(1).reshape(-1, 2, 3)
    return m


class Source:
    """One original where it is laid. `uv` is to a triangle's corner, v up; `sheet` names the texture it wears (its folder under build/)."""

    def __init__(self, sheet, points, tris, uv, facing=FACING):
        self.sheet, self.facing = sheet, facing
        T, UV = np.asarray(tris, np.int32), np.asarray(uv, float)
        tri = np.asarray(points, float)[T]
        n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        area = 0.5 * np.linalg.norm(n, axis=1)
        self.count, self.island = islands(len(points), T)
        there = spread(tri, UV)[1]
        self.per = float(np.sqrt(np.abs(there).sum() / area.sum()))  # how much of its texture's side a metre of it takes
        self.gap = float(np.sqrt(area.sum() / min(len(T), MOST)))  # about how far from one another the triangles stand that are kept
        self.turn = float(np.sign(there.sum()))
        run = straight_maps(tri, UV, T, len(points))
        kept = slice(None)
        if len(T) > MOST:
            kept = np.sort(np.argpartition(np.random.default_rng(4).exponential(size=len(T)) / np.maximum(area, 1e-18), MOST)[:MOST])  # (as many of a place as it is large)
        n, area, self.island = n[kept], area[kept], self.island[kept]
        self.tri, self.UV, self.N = (v.astype(np.float32) for v in (tri[kept], UV[kept], n / np.maximum(2.0 * area, 1e-18)[:, None]))
        self.map, self.mid = run[kept].astype(np.float32), self.tri.mean(1)
        self.tree = cKDTree(np.concatenate([self.mid, self.N * facing], 1))
        self._order = np.argsort(self.island, kind='stable')
        self._start = np.searchsorted(self.island[self._order], np.arange(self.count + 1))
        self._trees = {}
        self.rough = _Rough(self.mid[np.unique(np.random.default_rng(6).choice(len(area), ROUGH, p=area / area.sum()))].astype(float))

    def asked(self, q, n):
        """What lies under points that face the ways `n`: (how far off it is, the island, the place on the texture, how the texture runs, how much of its
        side a metre takes)."""
        who, share, far = self.near(q, n)
        return far, self.island[who], self.at(who, share, q)[0], self.map[who].astype(float), np.full(len(q), self.per)

    def near(self, q, n, k=6):
        """The place nearest each point that faces its way: (triangle, corners' shares, metres off, which what lies along the surface between the triangles
        that were kept is no part of)."""
        found = self.tree.query(np.concatenate([q, n * self.facing], 1), k=k, eps=0.05, workers=-1)[1].reshape(len(q), -1)
        far, who, share = np.full(len(q), np.inf), np.zeros(len(q), int), np.zeros((len(q), 3))
        for j in range(found.shape[1]):
            t = found[:, j]
            b = _closest(q, self.tri[t])
            d = np.linalg.norm(np.einsum('nk,nkd->nd', b, self.tri[t]) - q, axis=1)
            better = d < far
            far[better], who[better], share[better] = d[better], t[better], b[better]
        off = q - np.einsum('nk,nkd->nd', share, self.tri[who])
        up = np.abs((off * self.N[who]).sum(1))
        along = np.sqrt(np.maximum(far ** 2 - up ** 2, 0.0))
        return who, share, np.hypot(up, np.maximum(along - 2.0 * self.gap, 0.0))

    def at(self, who, share, q):
        """The place on the texture of the point `q` by the triangle nearest it, from whose edge the texture runs on as it does in it; and how far off the
        triangle is."""
        off = q - np.einsum('nk,nkd->nd', share, self.tri[who])
        far = np.linalg.norm(off, axis=1)
        off *= np.minimum(1.0, 3.0 * self.gap / np.maximum(far, 1e-12))[:, None]
        return np.einsum('nk,nkd->nd', share, self.UV[who]) + np.einsum('nij,nj->ni', self.map[who], off), far

    def placed(self, island, q, n, guess):
        """The place each point has on its island: of the triangles of it nearest, the one that is both near and where the texture was running (`guess`,
        its place by the straight map of the stretch it is to lie on), so that of an island's two edges along one cut the right one is taken."""
        uv = np.zeros((len(q), 2))
        for idx in _groups(island):
            mine = self._order[self._start[island[idx[0]]]:self._start[island[idx[0]] + 1]]
            h = int(island[idx[0]])
            if h not in self._trees:
                self._trees[h] = cKDTree(np.concatenate([self.mid[mine], self.N[mine] * self.facing], 1))
            found = self._trees[h].query(np.concatenate([q[idx], n[idx] * self.facing], 1), k=min(NEAR, len(mine)))[1].reshape(len(idx), -1)
            least = np.full(len(idx), np.inf)
            for j in range(found.shape[1]):
                t = mine[np.minimum(found[:, j], len(mine) - 1)]
                at, far = self.at(t, _closest(q[idx], self.tri[t]), q[idx])
                off = far * self.per + 0.5 * np.linalg.norm(at - guess[idx], axis=1)
                better = off < least
                least[better] = off[better]
                uv[idx[better]] = at[better]
        return uv


class _Rough:
    """How far off an original is, told by some of its places alone: no farther than this, and nearer by no more than `apart`, what they stand from
    one another."""

    def __init__(self, points, apart=None):
        self.tree = cKDTree(points)
        some = points[np.random.default_rng(2).permutation(len(points))[:2000]]
        self.apart = float(np.median(self.tree.query(some, k=2)[0][:, 1])) if apart is None else apart

    def __call__(self, q, within=0.0):
        """`within`: that share of it too far at the most, for a quick answer."""
        return self.tree.query(q, eps=within, workers=-1)[0]


class Carried:
    """An original as one part of a creature wears it that was cut from it, bent, drawn out or laid over a limb: told by a good many of its points, where each
    stands on the creature (`laid`, facing `ways`) and where it is on the original as generated (`raw`, in the frame `source` has it in). What is asked at a
    place on the creature is asked at the place it came from, which the points about it tell (`back`)."""

    NEAR, PLAIN = 14, 0.35  # how many of the points tell a place; and how much their facing weighs against them, of what lies along the surface

    def __init__(self, source, laid, ways, raw, faced=None):
        self.source, self.sheet, self.facing = source, source.sheet, source.facing
        self.L, self.R = np.asarray(laid, float), np.asarray(raw, float)
        self.W = np.asarray(ways, float) / np.maximum(np.linalg.norm(ways, axis=1, keepdims=True), 1e-9)
        self.RW = source.N[source.tree.query(np.concatenate([self.R, np.zeros_like(self.R)], 1))[1]].astype(float) if faced is None else np.asarray(faced, float)
        plain = cKDTree(self.L)
        some = np.random.default_rng(2).permutation(len(self.L))[:4000]
        d, i = plain.query(self.L[some], k=min(7, len(self.L)))
        self.apart = float(np.median(d[:, 1]))  # how far from one another the points stand
        r = np.linalg.norm(self.R[i] - self.R[some][:, None], axis=2)
        fine = (d > 1e-9) & (r > 1e-9)
        self.grown = float(np.median(r[fine] / d[fine]))  # how many of the original's lengths go to a metre here
        self.tree = cKDTree(np.concatenate([self.L, self.W * self.facing], 1))
        self.rough = _Rough(self.L, self.apart)
        self.count, self.per = source.count, source.per * self.grown
        self.turn = source.turn * self._handed(some)

    def _handed(self, some):
        """Whether it was laid as made (1) or as its mirror's image (-1)."""
        A = self.back(self.L[some], self.W[some])[2]
        return 1.0 if np.median(np.linalg.det(A)) > 0 else -1.0

    def back(self, q, n):
        """Where each place of the creature is on the original as generated, which way it faces there, how a step here is a step there (N, 3, 3), and which
        point is the nearest: of the points about it that belong together (a part laid twice has two that touch from its two ends), as straight as they
        tell it."""
        d, i = self.tree.query(np.concatenate([q, n * self.facing], 1), k=min(self.NEAR, len(self.L)), workers=-1)
        first = i[:, 0]
        dl, dr = self.L[i] - self.L[first][:, None], self.R[i] - self.R[first][:, None]
        long = np.linalg.norm(dl, axis=2)
        own = np.linalg.norm(dr, axis=2) <= 3.0 * self.grown * (long + 0.5 * self.apart)
        w = own / (d ** 2 + (0.7 * self.apart) ** 2)
        w /= w.sum(1, keepdims=True)
        size = (w * long ** 2).sum(1) + 1e-12
        ways, theirs = self.W[first], self.RW[first]
        M = np.einsum('nk,nki,nkj->nij', w, dl, dl) + (self.PLAIN * size)[:, None, None] * np.einsum('ni,nj->nij', ways, ways) + (1e-3 * size)[:, None, None] * np.eye(3)
        B = np.einsum('nk,nki,nkj->nij', w, dr, dl) + (self.PLAIN * size * self.grown)[:, None, None] * np.einsum('ni,nj->nij', theirs, ways)
        A = B @ np.linalg.inv(M)
        p = np.einsum('nk,nkd->nd', w, self.R[i] + np.einsum('nij,nkj->nki', A, q[:, None] - self.L[i]))
        m = np.einsum('nij,nj->ni', A, n)
        return p, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9), A, first

    def asked(self, q, n):
        """As a Source's, by the place it came from."""
        p, m, A, first = self.back(q, n)
        who, share, far = self.source.near(p, m)
        off = np.linalg.norm(self.L[first] - q, axis=1) - 2.0 * self.apart
        grown = np.cbrt(np.abs(np.linalg.det(A)))
        return np.maximum(far / self.grown, off), self.source.island[who], self.source.at(who, share, p)[0], self.source.map[who] @ A, self.source.per * np.maximum(grown, 0.2 * self.grown)

    def placed(self, island, q, n, guess):
        p, m = self.back(q, n)[:2]
        return self.source.placed(island, p, m, guess)


def _groups(keys):
    order = np.argsort(keys, kind='stable')
    return [g for g in np.split(order, np.flatnonzero(np.diff(keys[order])) + 1) if len(g)]


class Look:
    """What lies under each of many points `p`: `source` (which original, -1 where none is near), `island` (numbered over all of them), `uv` its place on
    that one's texture (v up), `map` how the texture runs there, `per` how much of its side a metre takes, `far` how far off it is."""

    def __init__(self, p, source, island, uv, run, per, far):
        self.p, self.source, self.island, self.uv, self.map, self.per, self.far = p, source, island, uv, run, per, far

    def __getitem__(self, i):
        return Look(self.p[i], self.source[i], self.island[i], self.uv[i], self.map[i], self.per[i], self.far[i])

    def and_(self, more):
        """These places and those of another."""
        return Look(*(np.concatenate([a, b]) for a, b in ((getattr(self, k), getattr(more, k)) for k in ('p', 'source', 'island', 'uv', 'map', 'per', 'far'))))

    def guess(self, q):
        """The place each of the points `q` would have if the texture ran on straight from here."""
        return self.uv + np.einsum('nij,nj->ni', self.map, q - self.p)


class Laid:
    """All the originals of one creature where they lie, asked as one. Past `reach` (of its height) nothing of the generator's is there: what the repository's
    own code made (a tongue, a blade, a cord) is told by that."""

    def __init__(self, sources, height, reach, apart=False):
        self.sources, self.reach, self.apart = list(sources), reach * height, apart  # (`apart`: each shell of the mesh is of one original, not of whichever is nearest)
        self.told = None  # (places) -> the number of the original each is of, where a creature's modules know it (wear_set.py, `as_told`)
        self.parted = None  # (level) -> the number of the original each of its triangles is of, where the mesh itself says it (tools/player/body/dressed.py)
        self.handmade = ()  # the numbers of the bones that carry what the repository's code made (a creature's `HANDMADE`: wear_bodies.py)
        self.pelts = ()  # what is laid over them where they would be drawn out (wear_pelt.py)
        self.hung = ()  # (the number of an original, the numbers of the bones that carry it) where the bones say it better than the place (a creature's `HUNG`)
        self.height, self.dots = height, GRAIN / height  # (to the metre)
        self.first = np.cumsum([0] + [s.count for s in self.sources])
        self.finest = max(s.per for s in self.sources)

    def look(self, q, n, of=None):
        """What lies under the points `q` that face the ways `n`: the nearest original's, or that of the one each is `of` (its number; -1: any)."""
        far, source, island = np.full(len(q), np.inf), np.full(len(q), -1), np.full(len(q), -1)
        uv, run, per = np.zeros((len(q), 2)), np.zeros((len(q), 2, 3)), np.ones(len(q))
        any_ = np.arange(len(q)) if of is None else np.flatnonzero(of < 0)
        asks = self._near(q[any_])
        for k, s in enumerate(self.sources):
            ask = any_[asks[:, k]]
            if of is not None:
                ask = np.concatenate([ask, np.flatnonzero(of == k)])
            if not len(ask):
                continue
            d, isl, at, m, p = s.asked(q[ask], n[ask])
            better = d < far[ask]
            i = ask[better]
            far[i], source[i], island[i], uv[i], run[i], per[i] = d[better], k, self.first[k] + isl[better], at[better], m[better], p[better]
        none = far > self.reach if of is None else (far > self.reach) & (of < 0)
        source[none], island[none] = -1, -1
        return Look(q, source, island, uv, run, per, far)

    def _near(self, q):
        """Which of the originals may be the nearest to each point: (points, originals)."""
        if len(self.sources) == 1 or not len(q):
            return np.ones((len(q), len(self.sources)), bool)
        slack = np.array([2.0 * s.rough.apart for s in self.sources])
        about = np.stack([s.rough(q, ABOUT) for s in self.sources], 1)  # (to find the nearest place of an original far off takes the longest, and is for nothing)
        may = about / (1.0 + ABOUT) - slack <= about.min(1, keepdims=True)
        rough = np.full(about.shape, np.inf)
        for k, s in enumerate(self.sources):
            rough[may[:, k], k] = s.rough(q[may[:, k]])
        return rough - slack <= rough.min(1, keepdims=True)

    def roughly(self, q):
        """About how far from each of the originals every point is: (points, originals)."""
        return np.stack([s.rough(q) for s in self.sources], 1)

    def places(self, on, tri, nrm):
        """Where each triangle's corners (T, 3, 3; their normals) lie on the stretch of an original it is `on` (a Look, one place of it to a triangle):
        (T, 3, 2), v up. One whose corners came out drawn apart, squashed or turned over is laid as the texture runs at that place instead."""
        uv = np.zeros((len(tri), 3, 2))
        for k, s in enumerate(self.sources):
            here = np.flatnonzero(on.source == k)
            if not len(here):
                continue
            each = np.repeat(here, 3)
            q = tri[here].reshape(-1, 3)
            guess = on[each].guess(q)
            at = s.placed(on.island[each] - self.first[k], q, nrm[here].reshape(-1, 3), guess).reshape(-1, 3, 2)
            large, there = spread(tri[here], at)
            per = on.per[here]
            long = np.linalg.norm(tri[here] - np.roll(tri[here], -1, 1), axis=2) * per[:, None]
            drawn = np.linalg.norm(at - np.roll(at, -1, 1), axis=2) > 2.0 * long + 3.0 / SIDE
            wrong = drawn.any(1) | (there * s.turn < 0.1 * large * per ** 2)
            at[wrong] = guess.reshape(-1, 3, 2)[wrong]
            uv[here] = at
        return uv
