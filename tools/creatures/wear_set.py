"""
An original set on a creature whole, as it was made but for its place, its turn, its size and which hand it is of (tools/creatures/wear.py): a horn, a
wing, a thing held. Where it stands tells exactly where on it any place of the creature is, so nothing need be fitted, as it must for one that was bent
(wear_source.py, `Carried`). And what else a creature put together in a way of its own has to say: an original bent as a mesh whose points are known in both
places (`bent`); the part of one that was used (`some`); the originals one skin was made of (`fused`); and what the repository's code made in the midst of the
generator's (`but_for`, and `Lacking`, of one original alone); and the round eyes of one, where the creature's mesh has them flat (`Globed`).
"""

from __future__ import annotations

import numpy as np

from tripo import _closest
from wear_laid import MANY, original
from wear_source import Carried, Laid, Source, _Rough


class Set:
    """`source` set by `place`, a function of its points as generated that carries straight lines to straight lines."""

    def __init__(self, source, place):
        self.source, self.sheet, self.facing, self.count = source, source.sheet, source.facing, source.count
        self.at = np.asarray(place(np.zeros((1, 3))), float)[0]
        self.M = (np.asarray(place(np.eye(3)), float) - self.at).T  # what a step on the original is on the creature
        some = source.mid[:: max(1, len(source.mid) // 500)].astype(float)
        off = np.linalg.norm(np.asarray(place(some), float) - (some @ self.M.T + self.at), axis=1).max()
        assert off < 1e-6 * max(1.0, float(np.ptp(some))), f'{source.sheet}: it was bent as it was set ({off:.2g})'
        self.back, grown = np.linalg.inv(self.M), float(np.cbrt(abs(np.linalg.det(self.M))))
        self.grown, self.per, self.turn = grown, source.per / grown, source.turn * float(np.sign(np.linalg.det(self.M)))
        self.rough = _Rough(np.asarray(place(np.asarray(source.rough.tree.data)), float))

    def _back(self, q, n):
        m = n @ self.M
        return (q - self.at) @ self.back.T, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)

    def asked(self, q, n):
        """As a Source's, by the place it has there."""
        far, island, at, run, per = self.source.asked(*self._back(q, n))
        return far * self.grown, island, at, run @ self.back, per / self.grown

    def placed(self, island, q, n, guess):
        return self.source.placed(island, *self._back(q, n), guess)


def set_by(piece, place, height=1.0):
    """The original of the folder `piece`, `height` high as its module read it, set by `place`."""
    return Set(original(piece, height), place)


def bent(piece, raw, points, tris, height=1.0, many=MANY):
    """The original of the folder `piece`, `height` high as its module read it (or a source of its own), as a mesh cut from it was bent and laid: `raw` its
    points as generated, `points` where they were laid, `tris` its triangles as laid (out of the body)."""
    raw, points, tris = np.asarray(raw, float), np.asarray(points, float), np.asarray(tris, int)
    flat = np.cross(points[tris[:, 1]] - points[tris[:, 0]], points[tris[:, 2]] - points[tris[:, 0]])
    area, ways = np.linalg.norm(flat, axis=1), np.zeros_like(points)
    for c in range(3):
        np.add.at(ways, tris[:, c], flat)
    ways /= np.maximum(np.linalg.norm(ways, axis=1, keepdims=True), 1e-12)
    r = np.random.default_rng(3)
    who, share = r.choice(len(tris), many, p=area / area.sum()), r.dirichlet(np.ones(3), many)
    at = lambda v: np.einsum('nk,nkd->nd', share, v[tris[who]])  # noqa: E731
    return Carried(original(piece, height) if isinstance(piece, str) else piece, at(points), at(ways), at(raw))


class Lacking:
    """A source with nothing of it where `bare` (places on the creature) -> whether says so: what was hidden on the original, under a veil or in a fold, and is
    the repository's own on the creature."""

    def __init__(self, source, bare):
        self.source, self.bare = source, bare

    def __getattr__(self, name):
        return getattr(self.source, name)

    def asked(self, q, n):
        far, *there = self.source.asked(q, n)
        return (np.where(self.bare(q), np.inf, far), *there)


class Globed:
    """A source with globes in it, an eye's ball each, that the creature's lighter mesh has as a few flat faces: one that cuts through the globe lies as near to
    the dark of the socket behind as to the white of the eye, and wore a black splinter of it. `globes`: the middle and the half width of each, on the
    creature. What lies about as far from a middle as the globe is asked where it would be on the globe, wherever that is bare on the original. `looks`: for a
    globe that needs it, by its number, the way the eye looks (`_under`)."""

    DEEP, BARE = 0.20, 0.07  # how far in or out of it, of its half width, a place is taken for the globe's; and how near to it the original must have a skin

    def __init__(self, source, globes, looks=()):
        self.source, self.globes = source, [(np.asarray(middle, float), float(half)) for middle, half in globes]
        self.looks = {i: np.asarray(way, float) for i, way in dict(looks).items()}

    def __getattr__(self, name):
        return getattr(self.source, name)

    def _on(self, q, n):
        q, n = np.array(q, float), np.array(n, float)
        for i, (middle, half) in enumerate(self.globes):
            off = q - middle
            long = np.linalg.norm(off, axis=1)
            here = np.flatnonzero(np.abs(long - half) < self.DEEP * half)
            if not len(here):
                continue
            way = off[here] / long[here, None]
            at = middle + half * way
            bare = (self.source.asked(at, way)[0] < self.BARE * half) & ((n[here] * way).sum(1) > 0.3)
            q[here[bare]], n[here[bare]] = at[bare], way[bare]
            if i in self.looks:
                self._under(q, n, here, way, ~bare & (long[here] < half) & ((n[here] * way).sum(1) > 0.3), middle, half, self.looks[i])
        return q, n

    def _under(self, q, n, here, way, lost, middle, half, look):
        """Where the ball goes in under its lid the original has the lid alone: a flat face of the ball that lies within the globe there takes the nearest of the
        white that is bare, toward where the eye looks."""
        for step in (0.08, 0.16, 0.26, 0.40, 0.60, 0.90):
            if not lost.any():
                return
            to = way[lost] + step * look
            to = to / np.linalg.norm(to, axis=1, keepdims=True)
            found = self.source.asked(middle + half * to, to)[0] < self.BARE * half
            some = np.flatnonzero(lost)[found]
            q[here[some]], n[here[some]] = middle + half * to[found], to[found]
            lost[some] = False

    def asked(self, q, n):
        return self.source.asked(*self._on(q, n))

    def placed(self, island, q, n, guess):
        return self.source.placed(island, *self._on(q, n), guess)


def some(body, keep, sheet=None):
    """Of a generated body (tripo.Body) as its module reads it, the triangles about whose middles `keep` (points) -> whether says so: a source."""
    on = np.asarray(keep(body.P[body.T].mean(1)), bool)
    used, own = np.unique(body.T[on], return_inverse=True)
    return Source(sheet or body.creature, body.P[used], own.reshape(-1, 3), body.UV[on])


def undone(back):
    """The way there, of `back`: where on an original a place of the creature was, by a function that carries straight lines to straight lines."""
    at = np.asarray(back(np.zeros((1, 3))), float)[0]
    M = np.linalg.inv((np.asarray(back(np.eye(3)), float) - at).T)
    return lambda p: (np.asarray(p, float) - at) @ M.T


class _Told(Laid):
    ours, among, kin = None, None, ()

    def look(self, q, n, of=None):
        on = super().look(q, n, of)
        if of is not None:
            for kin in self.kin:
                here = np.flatnonzero(np.isin(of, kin))
                for j in kin:
                    rest = here[of[here] != j]
                    if not len(rest):
                        continue
                    other = super().look(q[rest], n[rest], np.full(len(rest), j))
                    nearer = other.far < on.far[rest]
                    for k in ('source', 'island', 'uv', 'map', 'per', 'far'):
                        getattr(on, k)[rest[nearer]] = getattr(other, k)[nearer]
        if self.ours is not None and len(q):
            here = np.asarray(self.ours(q), bool)
            if self.among is not None:
                here = here & np.isin(np.full(len(q), -1) if of is None else of, self.among)
            on.source[here], on.island[here] = -1, -1
        return on


def but_for(body, ours, among=None):
    """A wear_bodies.Body with nothing of the generator's where `ours` (points) -> whether says so: what the repository's code cut into its skin, sewed to it
    or stood on it (the pocket of a mouth opened behind lips that were generated shut). `among`: only of the shells of the originals of these numbers."""
    body.laid.__class__, body.laid.ours, body.laid.among = _Told, ours, among
    return body


def fused(body, *kin):
    """A wear_bodies.Body whose shells are of one original each (`apart`), but for those made one skin of several: `kin`, the numbers of each such few. A shell
    of one of them is of whichever of them is nearest, at every place."""
    body.laid.__class__, body.laid.kin = _Told, tuple(np.array(k) for k in kin)
    return body


def as_told(body, parts):
    """A wear_bodies.Body whose shells are told by what they were made from: `parts`, for each the points of it where they lie, and the number of the original
    it wears (-2: none, it is the repository's own; -1: whichever is nearest). A shell is of the part most of its triangles are nearest to."""
    from scipy.spatial import cKDTree
    tree, of = cKDTree(np.concatenate([np.asarray(p, float) for p, _ in parts])), np.repeat([k for _, k in parts], [len(p) for p, _ in parts])
    body.laid.told = lambda mid: of[tree.query(mid, workers=-1)[1]]
    return body


def all_over(*pieces, many=20):
    """Points all over meshes (`points`, `tris`), for `as_told`. The corners alone will not do for what has few: a book's lie farther from the middle of its
    board than the sleeve it is held under."""
    r, out = np.random.default_rng(5), []
    for piece in pieces:
        tri = np.asarray(piece['points'], float)[np.asarray(piece['tris'], int)]
        out.append(np.einsum('tnk,tkd->tnd', r.dirichlet(np.ones(3), (len(tri), many)), tri).reshape(-1, 3))
    return np.concatenate(out)


def by_place(body, *ours):
    """A wear_bodies.Body whose shells are told, as in `as_told`, by where its originals lie. `ours`: points of what is the repository's own."""
    return as_told(body, [(np.asarray(s.rough.tree.data), k) for k, s in enumerate(body.laid.sources)] + [(p, -2) for p in ours])


def on_mesh(points, tris, within=5e-4):
    """(points) -> whether each lies on this mesh, to so many metres: what the repository's code made and stood among the generator's."""
    from scipy.spatial import cKDTree
    tri = np.asarray(points, float)[np.asarray(tris, int)]
    tree, reach = cKDTree(tri.mean(1)), float(np.linalg.norm(tri - tri.mean(1, keepdims=True), axis=2).max()) + within

    def lies(q):
        out = np.zeros(len(q), bool)
        d, i = tree.query(q, k=min(12, len(tri)), distance_upper_bound=reach, workers=-1)
        for j in range(i.shape[1]):
            k = np.flatnonzero(np.isfinite(d[:, j]) & ~out)
            t = tri[i[k, j]]
            out[k] = np.linalg.norm(np.einsum('nk,nkd->nd', _closest(q[k], t), t) - q[k], axis=1) < within
        return out
    return lies
