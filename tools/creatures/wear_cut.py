"""
A shipped mesh cut along the edges of the original's islands (tools/creatures/wear.py), so that every triangle lies on one stretch of one island and can
wear the generator's own unwrap: the mesh was made few from many without regard to it, and its triangles run over from one island to the next, or over the
cut where an island that goes round a limb meets itself.

The edge between two stretches is found on the triangles' own edges, once for both triangles that share one, so no seam opens: a crossing is one point, set
by one reckoning. Within a triangle two crossings are joined by a line; where three stretches meet, or more, the cuts meet in a point between them. What
each new point carries (its place, normal, shade, bones, morphs) is the share of the corners it lies between: the surface is where it was.
"""

from __future__ import annotations

import numpy as np

from wear_source import SIDE

STEP = 10.0  # dots (wear_source.py, GRAIN) between the places along an edge where the original is asked
FEWEST, MOST = 4, 32  # of those places to an edge
HALVINGS = 6  # and how often the stretch with a crossing in it is halved to find it
DRAWN = 2.5  # times over what a step asks that a place may move along an edge without the texture having been cut between
SLACK = 5.0 / SIDE
FACES = 0.5  # how far (the cosine) a shaded normal may lean from the triangle's own and still say which side of a cloth is meant


def welded(points):
    """The points a seam of the page or the shading doubled made one again: (the first of each, each point's)."""
    _, first, of = np.unique(np.round(np.asarray(points, float), 6), axis=0, return_index=True, return_inverse=True)
    return first, of.reshape(-1)


class Mesh:
    """The mesh as it is cut: welded points (`W`, their normals `N`), triangles of them (`F`), and for each the shipped triangle it lies in (`tri`) and its
    corners' shares of that one's three (`share`): the same at first, finer where `finer` was asked. `of`: which original each point is of (-1: any)."""

    def __init__(self, pos, nrm, tris, whose):
        first, of = welded(pos)
        N = np.zeros((len(first), 3))
        np.add.at(N, of, nrm)
        both, corner = np.unique(np.stack([of[tris].reshape(-1), np.repeat(whose, 3)], 1), axis=0, return_inverse=True)  # (a point between two originals is one for each)
        self.W, self.N, self.of = np.asarray(pos, float)[first][both[:, 0]], _unit(N)[both[:, 0]], both[:, 1]
        self.F, self.tri, self.share = corner.reshape(-1, 3), np.arange(len(tris)), np.tile(np.eye(3), (len(tris), 1, 1))

    def finer(self, marked):
        """The triangles `marked` made four each, and their neighbours cut to match."""
        both = np.sort(np.stack([self.F, np.roll(self.F, -1, 1)], 2).reshape(-1, 2), 1)
        ends, of = np.unique(both, axis=0, return_inverse=True)
        of = of.reshape(-1, 3)
        halved = np.zeros(len(ends), bool)
        halved[of[marked]] = True
        at = np.cumsum(halved) - 1 + len(self.W)
        a, b = ends[halved].T
        self.W, self.N = np.concatenate([self.W, (self.W[a] + self.W[b]) / 2]), np.concatenate([self.N, _unit(self.N[a] + self.N[b])])
        self.of = np.concatenate([self.of, self.of[a]])
        corner = np.eye(3)
        F, tri, share = [], [], []
        self.whole = whole = ~halved[of].any(1)  # (these stay as they were, and come first)
        for t in np.flatnonzero(~whole):
            f, h = self.F[t], halved[of[t]]
            rim = []
            for s in range(3):
                rim.append((f[s], corner[s]))
                if h[s]:
                    rim.append((at[of[t, s]], (corner[s] + corner[(s + 1) % 3]) / 2))
            if len(rim) == 6:
                cuts = [(1, 3, 5), (0, 1, 5), (1, 2, 3), (3, 4, 5)]
            else:
                shares = [tuple(r[1]) for r in rim]
                cuts = [tuple(shares.index(p) for p in c) for c in _split(shares)]
            for c in cuts:
                F.append([rim[i][0] for i in c]), tri.append(self.tri[t]), share.append(np.stack([rim[i][1] for i in c]) @ self.share[t])
        self.F = np.concatenate([self.F[whole], np.array(F, int).reshape(-1, 3)])
        self.tri = np.concatenate([self.tri[whole], np.array(tri, int)])
        self.share = np.concatenate([self.share[whole], np.array(share, float).reshape(-1, 3, 3)])


def _unit(n):
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)


def faced(smooth, way):
    """The way a place is asked for: its shaded normal, but where that has little to do with the way its triangles face (at a hem, where the outside of a coat
    and its lining share their points, or in a fold the shading runs over) as they do."""
    way = _unit(way)
    return np.where((smooth * way).sum(-1, keepdims=True) > FACES, smooth, _unit(way + 0.25 * smooth))


class Edges:
    """Every edge of the triangles `F` of the mesh once: where along it the texture is cut (`cuts`, shares from its first end) and, for each stretch between,
    one place that was asked there (`runs`, numbers into `seen`)."""

    def __init__(self, laid, mesh, F, least, near=None):
        W, N = mesh.W, mesh.N
        both = np.sort(np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2), 1)
        self.ends, of = np.unique(both, axis=0, return_inverse=True)
        self.of = of.reshape(-1, 3)
        a, b = self.ends[:, 0], self.ends[:, 1]
        long = np.linalg.norm(W[a] - W[b], axis=1)
        way = np.zeros((len(a), 3))
        np.add.at(way, self.of.reshape(-1), np.repeat(np.cross(W[F[:, 1]] - W[F[:, 0]], W[F[:, 2]] - W[F[:, 0]]), 3, 0))

        def look(e, t):
            smooth = _unit(N[a[e]] * (1 - t)[:, None] + N[b[e]] * t[:, None])
            return laid.look(W[a[e]] * (1 - t)[:, None] + W[b[e]] * t[:, None], faced(smooth, way[e]), mesh.of[a[e]])

        count = np.clip(np.ceil(long * laid.dots / STEP).astype(int), FEWEST, MOST) + 1
        start = np.concatenate([[0], np.cumsum(count)])
        e = np.repeat(np.arange(len(a)), count)
        t = (np.arange(start[-1]) - start[e]) / (count[e] - 1)
        self.seen = seen = look(e, t)
        k = np.flatnonzero((e[1:] == e[:-1]) & ~_runs_on(seen[:-1], seen[1:]))  # (the cut lies between this place and the next)
        lo, hi, before = t[k].copy(), t[k + 1].copy(), seen[k]
        for _ in range(HALVINGS):
            mid = (lo + hi) / 2
            same = _runs_on(before, look(e[k], mid)) if len(k) else np.zeros(0, bool)
            lo, hi = np.where(same, mid, lo), np.where(same, hi, mid)
        at = (lo + hi) / 2
        self.cuts, self.runs = [()] * len(a), [((int(s) + int(n)) // 2,) for s, n in zip(start[:-1], start[1:] - 1)]
        self.keys = _Keys(seen)
        on = np.searchsorted(e[k], np.arange(len(a) + 1))
        least = np.full(len(a), least) * (near((W[a] + W[b]) / 2) if near else 1.0)
        for i in np.unique(e[k]):
            here = slice(on[i], on[i + 1])
            stops = [int(start[i])] + [int(v) + 1 for v in k[here]] + [int(start[i + 1])]
            runs = [(p + q - 1) // 2 for p, q in zip(stops, stops[1:])]
            self.cuts[i], self.runs[i] = self._cleaned([float(v) for v in at[here]], runs, least[i] / max(long[i], 1e-9))

    def _cleaned(self, cuts, runs, least):
        """The stretches too short to be seen given to their neighbours, the shortest first; two that run on into each other with nothing left between
        are one."""
        while cuts:
            k = 0
            while k < len(runs) - 1:
                if self.keys.one(runs[k], runs[k + 1]):
                    del cuts[k], runs[k + 1]
                else:
                    k += 1
            ends = [0.0] + cuts + [1.0]
            size = [q - p for p, q in zip(ends, ends[1:])]
            if len(runs) < 2 or min(size) >= least:
                break
            k = size.index(min(size))
            if k == 0:
                del cuts[0], runs[0]
            elif k == len(runs) - 1:
                del cuts[-1], runs[-1]
            else:
                cuts[k - 1] = (cuts[k - 1] + cuts[k]) / 2
                del cuts[k], runs[k]
        return tuple(cuts), tuple(runs)


def _runs_on(a, b):
    """Whether the texture runs on uncut from each place of `a` to its fellow of `b`, a step along an edge."""
    step = np.linalg.norm(b.p - a.p, axis=1) * a.per
    return (a.island == b.island) & ((a.island < 0) | (np.linalg.norm(b.uv - a.uv, axis=1) <= DRAWN * step + SLACK))


class _Keys:
    """Whether two places asked lie on one stretch of the texture: on one island, and each about where it would be if the texture ran straight on from the
    other (an island that goes round a limb has two edges at its cut, far apart on the texture)."""

    def __init__(self, seen):
        self.island, self.p, self.uv = seen.island.tolist(), seen.p.tolist(), seen.uv.tolist()
        self.map, self.per = seen.map.reshape(-1, 6).tolist(), seen.per.tolist()
        self.kept = {}

    def one(self, i, j):
        if i == j:
            return True
        if self.island[i] != self.island[j]:
            return False
        if self.island[i] < 0:
            return True
        if (i, j) not in self.kept:
            self.kept[i, j] = self.kept[j, i] = min(self._off(i, j), self._off(j, i)) <= 0.0
        return self.kept[i, j]

    def _off(self, i, j):
        x, y, z = (q - p for p, q in zip(self.p[i], self.p[j]))
        m, u, v = self.map[i], self.uv[i], self.uv[j]
        du, dv = u[0] + m[0] * x + m[1] * y + m[2] * z - v[0], u[1] + m[3] * x + m[4] * y + m[5] * z - v[1]
        return (du * du + dv * dv) ** 0.5 - 0.7 * (x * x + y * y + z * z) ** 0.5 * self.per[i] - 2 * SLACK


def _area(p, q, r):
    return abs((q[1] - p[1]) * (r[2] - p[2]) - (r[1] - p[1]) * (q[2] - p[2]))  # (of points given by their shares of the corners)


def _split(ring):
    """A convex ring of points as triangles, none of them flat: the ear with the most room is taken each time. (Points along one side lie on a line.)"""
    ring, out = list(ring), []
    while len(ring) > 3:
        n = len(ring)

        def room(i):
            rest = ring[:i] + ring[i + 1:]
            ear = _area(ring[i - 1], ring[i], ring[(i + 1) % n])
            left = max(_area(rest[0], rest[j], rest[j + 1]) for j in range(1, len(rest) - 1))
            return min(ear, left)
        i = max(range(n), key=room)
        out.append((ring[i - 1], ring[i], ring[(i + 1) % n]))
        del ring[i]
    return out + [tuple(ring)]


def pieces(rim, of):
    """A triangle cut: `rim` its corners and crossings in order (each its shares of the three corners), `of` the stretch of the texture that what follows each
    lies on. [(stretch, three points)], in the triangle's own turn."""
    n = len(rim)
    turns = [i for i in range(n) if of[i - 1] != of[i]]
    if not turns:
        return [(of[0], t) for t in _split(rim)]
    runs = [(of[a], [rim[i % n] for i in range(a, b + 1)]) for a, b in zip(turns, turns[1:] + [turns[0] + n])]  # (each from one turn to the next, both in it)
    out = []
    if len(runs) == 2:
        for v, ring in runs:
            if len(ring) > 2:
                out += [(v, t) for t in _split(ring)]
        return out
    names = [v for v, _ in runs]
    ground = next((v for v in names if names.count(v) > 1), None)
    if ground is not None:  # a stretch that comes to the rim twice lies between the others: each of them is cut off by a line of its own
        whole = []
        for v, ring in runs:
            if v == ground:
                whole += ring[:-1]
                continue
            whole.append(ring[0])
            if len(ring) > 2:
                out += [(v, t) for t in _split(ring)]
        return out + ([(ground, t) for t in _split(whole)] if len(whole) > 2 else [])
    heart = tuple(np.mean([ring[0] for _, ring in runs], axis=0))
    for v, ring in runs:
        out += [(v, (p, q, heart)) for p, q in zip(ring, ring[1:]) if _area(p, q, heart) > 1e-9]
    return out


def cut(laid, mesh, least, first=0, near=None):
    """The mesh cut, from its triangle `first` on: `tri` the shipped triangle each new one lies in, `share` its corners' shares of that one's three
    (T, 3, 3), `on` the place of the original it lies about (a Look), `of` which of `mesh`'s triangles it is of. `least`: metres under which a stretch along
    an edge is let go (the generator fills its texture some texels past an island's edge); `near`: by how much less it is at some places (1: none)."""
    edges = Edges(laid, mesh, mesh.F[first:], least, near)
    one = edges.keys.one
    corner = ((1.0, 0.0, 0.0), (0.0, 1.0, 0.0), (0.0, 0.0, 1.0))
    F, ends, turns = mesh.F[first:].tolist(), edges.ends[:, 0].tolist(), edges.of.tolist()
    of, share, on = [], [], []
    for t, (f, e3) in enumerate(zip(F, turns), first):
        rim, runs = [], []
        for s in range(3):
            cuts, along = edges.cuts[e3[s]], edges.runs[e3[s]]
            if f[s] != ends[e3[s]]:
                cuts, along = tuple(1.0 - c for c in reversed(cuts)), tuple(reversed(along))
            rim.append(corner[s])
            runs.append(along[0])
            for c, v in zip(cuts, along[1:]):
                p = [0.0, 0.0, 0.0]
                p[s], p[(s + 1) % 3] = 1.0 - c, c
                rim.append(tuple(p))
                runs.append(v)
        names = []  # one name to all that lies on one stretch
        for v in runs:
            names.append(next((w for w in names if one(v, w)), v))
        if len(rim) == 3 and names[0] == names[1] == names[2]:
            of.append(t), share.append(corner), on.append(names[0])
            continue
        for v, three in pieces(rim, names):
            of.append(t), share.append(three), on.append(v)
    of = np.array(of)
    return mesh.tri[of], np.einsum('tcv,tvd->tcd', np.array(share, float), mesh.share[of]), edges.seen[np.array(on)], of
