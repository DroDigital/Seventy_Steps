"""
A tube generated with Tripo AI (a tentacle, a trunk) laid along a chain of the creature's own (2026-12-19, Wilbur Whateley's feelers;
docs/CREATURE_MODELS.md §13, parts on their own). Tripo will not lay a long thing straight: it bends it to fit its box, and curls an
end. So the tube is straightened on its own centre line first: lightened, its far ends found by the distance over its surface, its
rings found by that distance, and the line through their middles refined twice by the place along it each point lies nearest. Each
point is then held as its place along the line, its angle about it in a frame carried along it without a twist of its own, and its
distance from it; what lies beyond `keep` of the line from its mouth (the curl) is cut away, its open end sunk in the creature.

`Tube.dress` lays it along a rest line through a chain's joints: each point at its place, turned about the line, its distance from
it scaled so the tube's own girth there becomes the chain's (`girth`), the mouth's flare kept as it is to the tube about it. The
source's own points come back with the dressed ones, so its texture can be read for each (`Tube.colour`). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo

_RINGS = 48  # places along the line where a ring's middle and girth are measured
_SAMPLES = 240  # places along the line where its frame is carried


def _weld(P, T, at=1e-5):
    key = np.round(P / at).astype(np.int64)
    _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
    tris = inverse.reshape(-1)[T]
    tris = tris[(tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])]
    return P[first], tris


def _far(P, T, start):
    """The distance over the surface from point `start` to every point (along the mesh's edges)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    w = np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1)
    g = coo_matrix((w, (e[:, 0], e[:, 1])), shape=(len(P), len(P))).tocsr()
    d = dijkstra(g, directed=False, indices=start)
    return np.where(np.isfinite(d), d, -1.0)


def _one(T, n):
    """The triangles of the largest piece only."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), directed=False)[1]
    return T[label[T[:, 0]] == np.bincount(label[T[:, 0]]).argmax()]


def _smooth(c, passes=3):
    out = np.asarray(c, float).copy()
    for _ in range(passes):
        out[1:-1] = 0.25 * out[:-2] + 0.5 * out[1:-1] + 0.25 * out[2:]
    return out


def _resample(c, n):
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    want = np.linspace(0.0, at[-1], n)
    return np.stack([np.interp(want, at, c[:, k]) for k in range(3)], 1), at[-1]


def _project(line, q):
    """Each point's nearest place on the polyline `line` extended straight past its ends: its arc length (negative before the first
    point, past the length beyond the last) and that place."""
    seg = np.diff(line, axis=0)
    lens = np.linalg.norm(seg, axis=1)
    at = np.concatenate([[0.0], np.cumsum(lens)])
    best = np.full(len(q), np.inf)
    s = np.zeros(len(q))
    for k in range(len(seg)):
        d = seg[k] / lens[k]
        lo = -np.inf if k == 0 else 0.0
        hi = np.inf if k == len(seg) - 1 else lens[k]
        u = np.clip((q - line[k]) @ d, lo, hi)
        dist = np.linalg.norm(q - (line[k] + u[:, None] * d), axis=1)
        m = dist < best
        best[m] = dist[m]
        s[m] = at[k] + u[m]
    return s


def _frames(c):
    """Tangents and two normals carried along the line without a twist of their own."""
    d = np.gradient(c, axis=0)
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    u = np.cross(d[0], [0.0, 1.0, 0.0])
    if np.linalg.norm(u) < 0.2:
        u = np.cross(d[0], [1.0, 0.0, 0.0])
    us = [u / np.linalg.norm(u)]
    for k in range(1, len(c)):
        v = us[-1] - d[k] * float(us[-1] @ d[k])
        us.append(v / np.linalg.norm(v))
    us = np.array(us)
    return d, us, np.cross(d, us)


def _along(line, s):
    """Points on the line at arc lengths `s`, straight on past its ends."""
    seg = np.linalg.norm(np.diff(line, axis=0), axis=1)
    at = np.concatenate([[0.0], np.cumsum(seg)])
    out = np.stack([np.interp(s, at, line[:, k]) for k in range(3)], 1)
    d0 = (line[1] - line[0]) / seg[0]
    d1 = (line[-1] - line[-2]) / seg[-1]
    out[s < 0.0] = line[0] + s[s < 0.0, None] * d0
    past = s > at[-1]
    out[past] = line[-1] + (s[past] - at[-1])[:, None] * d1
    return out


class Tube:
    """A Tripo tube straightened (above). `creature` its work folder's name, `height` its size as brought; `light` the triangles it is
    lightened to; `cut` the share of its length over its surface cut from its root end (a curl); `flare` how much wider than the tube
    a ring must be to begin its mouth. The mouth's end is told from the root's by its colour: the redder (a sucking mouth's); or, with
    `thick_root` (a tapering tentacle that ends in a point, Mother Hydra's: no mouth to tell it by), the root is the thicker end. With
    `largest`, a part Tripo brought with a stray strand beside it (Yeb's whip, 2026-12-21) keeps only its largest piece; `root`, a
    place as brought, names the root's end as the one nearer it."""

    def __init__(self, creature, height, light=3000, cut=0.0, flare=1.3, thick_root=False, largest=False, root=None):
        import mesh_ops
        self.body = tripo.Body(creature, height)
        P, T = _weld(self.body.P, self.body.T)
        if largest:
            T = _one(T, len(P))
            used = np.unique(T)
            remap = np.full(len(P), -1)
            remap[used] = np.arange(len(used))
            P, T = P[used], remap[T]
        P, T = mesh_ops.decimate(P, T, light)
        P, T = np.asarray(P, float), np.asarray(T, int)
        a = int(np.argmax(_far(P, T, 0)))
        da = _far(P, T, a)
        b = int(np.argmax(da))
        db = _far(P, T, b)
        near = lambda d: self.body.colour(P[(d >= 0.0) & (d < 0.12 * d.max())][::4]) @ [1.0, -1.0, 0.0]  # noqa: E731
        g = da if near(da).mean() < near(db).mean() else db  # (the distance from the root's end: the other end is the redder)
        if thick_root:
            def girth(d):
                end = P[(d >= 0.0) & (d < 0.12 * d.max())]
                return float(np.linalg.norm(end - end.mean(0), axis=1).mean())
            g = da if girth(da) > girth(db) else db
        if root is not None:  # (or the root is the end nearer a place given: a whip whose curled tip spreads wider than its root)
            g = da if np.linalg.norm(P[a] - root) < np.linalg.norm(P[b] - root) else db
        top = g.max()
        keep = g >= cut * top
        ring_g, ring_c, ring_r = [], [], []
        edges = np.linspace(cut * top, top, _RINGS + 1)
        for lo, hi in zip(edges[:-1], edges[1:]):
            m = (g >= lo) & (g < hi)
            if m.sum() >= 6:
                c = P[m].mean(0)
                ring_g.append(0.5 * (lo + hi))
                ring_c.append(c)
                ring_r.append(float(np.linalg.norm(P[m] - c, axis=1).mean()))
        ring_g, ring_c, ring_r = np.array(ring_g), np.array(ring_c), np.array(ring_r)
        n = len(ring_r)
        tube_r = float(np.median(ring_r[int(n * 0.25): int(n * 0.6)]))
        wide = np.nonzero((ring_r > flare * tube_r) & (np.arange(n) > n * 0.5))[0]
        m_at = max(int(wide[0]) - 1, 1) if len(wide) else n  # (from a ring before it widens: the flare is the mouth's, whole)
        g_mouth = float(edges[m_at]) if m_at < n else top + 1.0
        mouth = g >= g_mouth
        tube = keep & ~mouth
        line = ring_c[:m_at]
        for _ in range(2):  # (the line refined by the place along it each of the tube's points lies nearest)
            line, _len = _resample(_smooth(line, 4), _SAMPLES)
            s = _project(line, P[tube])
            e2 = np.linspace(0.0, _len, _RINGS + 1)
            cs = [P[tube][(s >= lo) & (s < hi)].mean(0) for lo, hi in zip(e2[:-1], e2[1:]) if ((s >= lo) & (s < hi)).sum() >= 6]
            line = np.array(cs)
        line, self.length = _resample(_smooth(line, 4), _SAMPLES)
        s = _project(line, P)
        mouth = mouth | (keep & (s >= self.length))  # (the tube's points past the line's end are the mouth's: carried whole with it)
        near = np.linalg.norm(P - _along(line, np.clip(s, 0.0, self.length)), axis=1)
        keep = keep & (mouth | ((s >= 0.0) & (near < 2.0 * tube_r)))  # (and what lies before its root or far off its line, the curl's last, is cut away)
        T = _one(T[keep[T].all(1)], len(P))  # (its one great piece: the cut leaves crumbs of the curl)
        used = np.unique(T)
        remap = np.full(len(P), -1)
        remap[used] = np.arange(len(used))
        P, T, mouth, s = P[used], remap[T], mouth[used], s[used]
        d, us, vs = _frames(line)
        s[mouth] = self.length
        k = np.clip(np.round(np.clip(s, 0.0, self.length) / self.length * (_SAMPLES - 1)).astype(int), 0, _SAMPLES - 1)
        off = P - _along(line, s)
        self.P, self.T, self.is_mouth = P, T, mouth
        self.u = s / self.length  # (0 at the cut root, 1 where the mouth begins)
        self.e = (off * d[k]).sum(1) * mouth  # (a mouth's point: how far on past where it begins, along the line's end)
        self.x, self.y = (off * us[k]).sum(1), (off * vs[k]).sum(1)
        self.r = np.hypot(self.x, self.y)
        self.mouth_length = float(self.e.max()) if mouth.any() else 0.0
        edges = np.linspace(0.0, 1.0, 25)
        mid, ring = [], []
        for lo, hi in zip(edges[:-1], edges[1:]):
            m = (self.u >= lo) & (self.u < hi) & ~mouth
            if m.sum() > 8:
                mid.append(0.5 * (lo + hi))
                ring.append(float(np.median(self.r[m])))
        self._girth = (np.array(mid), np.array(ring))

    def own_girth(self, u):
        """The tube's own girth at `u` along it (held past its ends)."""
        mid, ring = self._girth
        return np.interp(np.clip(u, mid[0], mid[-1]), mid, ring)

    def dress(self, joints, girth, sink=0.0, twist=0.0, turns=0.0, flip=False, mouth=1.0):
        """The tube laid along the smooth line through `joints` (root first), its mouth ending at the last: points, triangles, each
        point's place along the chain (0 its root joint, 1 its end; the root's ring `sink` metres behind the root joint), and the
        source's own points. `girth(t)` is the chain's radius at `t`; the mouth keeps its own shape, scaled as the tube is where it
        begins, and `mouth` times more. `twist` (degrees) turns the tube about its line, `turns` more by its end; `flip` mirrors it
        (so no two chains dressed alike show the same folds the same way)."""
        from scipy.interpolate import CubicSpline
        j = np.asarray(joints, float)
        at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
        total = float(at[-1])
        spline = CubicSpline(at, j, bc_type='natural')
        c = spline(np.linspace(0.0, total, _SAMPLES))
        d, us, vs = _frames(c)
        k_tip = mouth * float(girth(1.0)) / max(float(self.own_girth(1.0)), 1e-3)
        t_m = 1.0 - self.mouth_length * k_tip / total  # (where the mouth begins on the chain)
        t = (self.u * (t_m + sink / total) - sink / total)
        t = np.where(self.is_mouth, t_m + self.e * k_tip / total, t)
        place = np.where(self.is_mouth, t_m * total, t * total)
        k = np.clip(np.round(np.clip(place, 0.0, total) / total * (_SAMPLES - 1)).astype(int), 0, _SAMPLES - 1)
        centre = _along(c, place)
        tube_k = girth(np.clip(t / max(t_m, 1e-3), 0.0, 1.0)) / np.maximum(self.own_girth(self.u), 1e-3)
        scale = np.where(self.is_mouth, k_tip, tube_k)
        x, y = self.x, self.y
        if flip:
            x = -x
        turn = np.radians(twist + turns * np.clip(t, 0.0, 1.0))
        a = x * np.cos(turn) - y * np.sin(turn)
        b = x * np.sin(turn) + y * np.cos(turn)
        pts = centre + scale[:, None] * (a[:, None] * us[k] + b[:, None] * vs[k] + (self.e * self.is_mouth)[:, None] * d[k])
        tris = self.T[:, ::-1] if flip else self.T
        return pts, np.ascontiguousarray(tris), np.clip(t, -1.0, 1.0), self.P

    def colour(self, src):
        """The tube's own texture at its source points (0..1)."""
        return self.body.colour(src)
