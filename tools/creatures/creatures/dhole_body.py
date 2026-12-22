"""
The bhole's body (docs/creature_models/dhole.md, Phase 16b): Tripo's one worm, laid anew along one line. Tripo made it in two shells: a
bleached column rising and bending over to a deep, round, toothless hole, and a closed ring round it on the ground, five metres across
at this height, which nothing joined to the column. Here both are bent, as a rope is laid, along one rest line: from the tail's end on the
ground at its right, round by the front to its left in an open coil, up out of the coil at the back, and over to the mouth. The ring is cut
at one place and lies along the coil and the tail, narrowing to its end; the column stands in the raised length. Where one gives over to
the other their distance fields are blended, so no seam and no step is left: one skin. Nothing is modelled: every point of the surface is
Tripo's, at its place along and round the body (`origin` says which, and the page reads its colour there).

A place on the body is told by `s`, metres along the rest line from the tail's tip, and by (a, b) across it. Left +x, ahead +z, up +y.
"""

from __future__ import annotations

import os

import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree

import sdf
import tripo
import tripo_field

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(HERE, 'build', 'dhole')
SOURCE = 3.9375  # the height Tripo's body is read at: the measures of its two shells below are of that
SHAPE = 'v4'  # (bumped when the making changes: the cached body is made again)
VOXEL = 0.026

# the ring as Tripo made it: its middle line's radius and height, and its own half thickness
RING = {'r': 1.94, 'y': 0.5, 'half': 0.5}
RING_END = 150.0  # the place (degrees round it, 0 ahead, 90 its left) that is laid where the ring gives over to the column
GRAIN = 0.42  # the ring is drawn out no more than this along the thinning tail (its folds else crowd to nothing)

# the coil: a turn that opens a little toward the tail
FOOT = 93.2  # degrees round where the length begins to rise out of it
TIP = -150.0  # and where the tail ends
COIL_R, COIL_OPEN = 1.03, 0.40  # its middle line's radius at the foot, and how much wider at the tail's end
THICK, FULL = 1.06, 1.8  # the ring's thickness laid at the foot, and how full it stays before it falls away to the tail's thin end (a power of the way
# left): full round the front, where a blade swung from ahead must find it (tests/hurtShapes.test.ts)
LIE = 0.49  # the height of its middle line at the foot, in proportion to the thickness elsewhere: a little pressed into the ground

# the raised length: its line's tilt from the upright (to its left, ahead; degrees) at eight places evenly along it, a smooth curve
# between, nowhere bent tighter than 0.92 m
RAISED = 5.0
TILT = [(-5.0, -89.9), (-39.1, -54.8), (-31.6, -10.1), (-14.1, 24.9), (-2.7, 41.6), (-0.4, 47.1), (-0.9, 64.2), (-0.2, 99.5)]
JOIN, OVER = 1.05, 0.7  # metres up it where the ring gives over to the column, and over how long
# how thick the column is laid, by metres back from the mouth: blunt at the end, a little drawn in behind it
STOUT = ([0.0, 0.12, 0.35, 0.85, 1.7, 2.8, 5.0], [0.88, 0.97, 1.0, 0.93, 0.95, 0.98, 0.97])


def direction(v):
    """The way a tilt from the upright points: (…, 2) degrees to its left and ahead -> (…, 3)."""
    v = np.radians(np.asarray(v, float))
    t = np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
    s = np.sin(t) / t
    return np.concatenate([v[..., :1] * s, np.cos(t), v[..., 1:] * s], -1)


def smooth(lo, hi, x):
    t = np.clip((np.asarray(x, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def _carried(T, first, start):
    """A way across the line carried along it without turning about it, from `first` at sample `start` both ways."""
    out = np.zeros_like(T)
    out[start] = _unit(first - T[start] * (first @ T[start]))
    for step, last in ((1, len(T)), (-1, -1)):
        for i in range(start + step, last, step):
            v = out[i - step] - T[i] * (out[i - step] @ T[i])
            out[i] = v / np.linalg.norm(v)
    return out


class Line:
    """The rest line, sampled each centimetre: places `C`, ways along `T`, the ways across for each shell's (a, b)."""

    STEP = 0.01

    def __init__(self):
        foot, tip = np.radians(FOOT), np.radians(TIP)
        phi = np.linspace(tip, foot, 4000)
        u = (foot - phi) / (foot - tip)
        r = COIL_R + COIL_OPEN * u ** 1.6
        flat = np.stack([r * np.sin(phi), np.zeros_like(phi), r * np.cos(phi)], 1)
        along = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(flat, axis=0), axis=1))])
        self.foot = float(along[-1])  # where the raised length begins
        self.lip = self.foot + RAISED
        s = np.arange(0.0, self.foot, self.STEP)
        coil = np.stack([np.interp(s, along, flat[:, k]) for k in range(3)], 1)
        coil[:, 1] = LIE * self.thick(s) / THICK
        up = np.arange(self.foot, self.lip + 0.4, self.STEP)
        h = RAISED / (len(TILT) - 1)
        turn = -90.0 * np.array([np.sin(foot), np.cos(foot)]) / COIL_R  # (it leaves the coil turning as the coil turns)
        tilt = CubicSpline(np.arange(len(TILT)) * h, np.array(TILT), bc_type=((1, turn), (2, np.zeros(2))))
        d = direction(tilt(np.minimum(up - self.foot, RAISED)))  # (past the lip straight on)
        start = np.array([COIL_R * np.sin(foot), LIE, COIL_R * np.cos(foot)])
        rise = start + np.concatenate([[np.zeros(3)], np.cumsum(0.5 * (d[1:] + d[:-1]) * self.STEP, 0)])
        self.C = np.concatenate([coil, rise])
        self.S = np.concatenate([s, up])
        self.T = _unit(np.gradient(self.C, self.S, axis=0))
        k = len(s)
        self.Au = _carried(self.T, np.array([np.sin(foot), 0.0, np.cos(foot)]), k)  # the ring's: out from the coil's middle...
        out = _unit(self.C * [1.0, 0.0, 1.0])
        self.Au[:k] = _unit(out[:k] - self.T[:k] * np.einsum('ij,ij->i', out[:k], self.T[:k])[:, None])
        self.Bu = np.cross(self.Au, self.T)  # ...and up
        self.Al = _carried(self.T, np.array([1.0, 0.0, 0.0]), len(self.S) - 40)  # the column's: to its left at the mouth...
        self.Bl = np.cross(self.Al, self.T)  # ...and the side it bends to
        self.tree = cKDTree(self.C)

    def thick(self, s):
        """How thick the ring is laid at `s`."""
        return THICK * (1.0 - (1.0 - np.clip(np.asarray(s, float) / self.foot, 1e-4, 1.0)) ** FULL)

    def stout(self, s):
        """And the column."""
        return np.interp(self.lip - np.asarray(s, float), *STOUT)

    def half(self, s):
        """The body's half thickness at `s`, about."""
        s = np.asarray(s, float)
        w = smooth(self.foot + JOIN - OVER / 2, self.foot + JOIN + OVER / 2, s)
        return (1 - w) * 0.52 * self.thick(s) + w * 0.565 * self.stout(s)

    def at(self, s, what='C'):
        v = getattr(self, what)
        return np.stack([np.interp(s, self.S, v[:, k]) for k in range(v.shape[1])], -1)

    def near(self, points, far=np.inf):
        """The place along the line nearest each point (its s), and how far it is; -1 where farther than `far`."""
        points = np.asarray(points, float).reshape(-1, 3)
        d, i = self.tree.query(points, distance_upper_bound=far)
        ok = np.isfinite(d)
        i = np.where(ok, i, 0)
        step = np.einsum('ij,ij->i', points - self.C[i], self.T[i])
        s = np.clip(self.S[i] + np.clip(step, -self.STEP, self.STEP), 0.0, self.S[-1])
        return np.where(ok, s, -1.0), d

    def across(self, points, s, a, b):
        """The points' offsets from the line at `s`, along its ways `a` and `b`."""
        q = np.asarray(points, float) - self.at(s)
        return np.einsum('ij,ij->i', q, _unit(self.at(s, a))), np.einsum('ij,ij->i', q, _unit(self.at(s, b)))

    def ring_way(self, s):
        """The degrees round Tripo's ring laid at `s`."""
        if getattr(self, '_way', None) is None:
            fine = np.linspace(0.0, self.foot + JOIN + OVER, 3000)
            rate = np.degrees(1.0 / (RING['r'] * np.maximum(self.thick(fine), GRAIN)))
            way = np.concatenate([[0.0], np.cumsum(0.5 * (rate[1:] + rate[:-1]) * np.diff(fine))])
            self._way = (fine, way - np.interp(self.foot + JOIN, fine, way) + RING_END)
        return np.interp(s, *self._way)


_LINE, _PIECES, _SOURCE = [], [], []


def line():
    if not _LINE:
        _LINE.append(Line())
    return _LINE[0]


def source():
    """Tripo's body as brought (its texture is read for the page)."""
    if not _SOURCE:
        _SOURCE.append(tripo.Body('dhole', SOURCE))
    return _SOURCE[0]


def _shells():
    """The two shells apart, each remeshed closed: ((points, normals) of the ring, of the column), kept in the work folder."""
    path = os.path.join(WORK, 'shells.npz')
    if not os.path.exists(path):
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        P, T = source().welded()
        e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
        label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P), len(P))), directed=False)[1]
        kept = {}
        for name, which in zip(('ring', 'column'), np.argsort(-np.bincount(label))[:2]):
            keep = label[T[:, 0]] == which
            used, local = np.unique(T[keep], return_inverse=True)
            Q, _, N = tripo_field.closed(P[used], local.reshape(-1, 3), VOXEL * 0.7)
            kept[name + '_Q'], kept[name + '_N'] = Q, N
        assert kept['column_Q'][:, 1].max() > kept['ring_Q'][:, 1].max(), 'the ring is the lower shell'
        np.savez(path, **kept)
    d = np.load(path)
    return (d['ring_Q'], d['ring_N']), (d['column_Q'], d['column_N'])


class Column:
    """The column's own middle line as Tripo made it, from its foot to its mouth: found by halves, from a rough one, kept."""

    ROUGH = [(-0.02, 0.0, -0.3), (0.0, 0.8, 0.18), (0.0, 1.6, 0.38), (0.0, 2.2, 0.5), (0.0, 2.75, 0.8), (0.0, 3.15, 1.25), (0.0, 3.32, 1.7), (0.0, 3.36, 2.0)]

    def __init__(self, Q):
        rough = np.array(self.ROUGH)
        for _ in range(4):
            along = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(rough, axis=0), axis=1))])
            t = np.arange(0.0, along[-1], 0.05)
            C = CubicSpline(along, rough)(t)
            T = _unit(np.gradient(C, axis=0))
            i = cKDTree(C).query(Q)[1]
            X = np.array([1.0, 0.0, 0.0])
            mid = []
            for k in range(2, len(t) - 6, 3):
                q = Q[np.abs(i - k) <= 1] - C[k]
                b = np.cross(X, T[k])
                x, y = q @ X, q @ b
                far = np.hypot(x, y) > 0.42  # (its outside, not the hole's wall)
                if far.sum() < 40:
                    continue
                mid.append(C[k] + X * 0.5 * (np.percentile(x[far], 1) + np.percentile(x[far], 99)) + b * 0.5 * (np.percentile(y[far], 1) + np.percentile(y[far], 99)))
            mid = np.array(mid)
            mid[1:-1] = 0.25 * mid[:-2] + 0.5 * mid[1:-1] + 0.25 * mid[2:]
            rough = np.concatenate([[2 * mid[0] - mid[2]], mid[::2], [mid[-1] + _unit(mid[-1] - mid[-4]) * 0.35]])
        along = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(rough, axis=0), axis=1))])
        self.t = np.arange(0.0, along[-1] + 0.5, 0.01)
        spline = CubicSpline(along, rough)
        end = spline(along[-1])
        way = _unit(spline(along[-1], 1))
        self.C = np.where((self.t <= along[-1])[:, None], spline(np.minimum(self.t, along[-1])), end + way * np.maximum(self.t - along[-1], 0.0)[:, None])
        self.T = _unit(np.gradient(self.C, axis=0))
        last = Q[cKDTree(self.C).query(Q)[1] > len(self.t) - 140]
        self.lip = self.t[len(self.t) - 140] + float(np.percentile((last - self.C[-140]) @ self.T[-60], 99.5))  # where its lip ends

    def place(self, t, a, b):
        """The place in Tripo's body `t` along, (a, b) across."""
        C = np.stack([np.interp(t, self.t, self.C[:, k]) for k in range(3)], -1)
        T = _unit(np.stack([np.interp(t, self.t, self.T[:, k]) for k in range(3)], -1))
        A = _unit(np.array([1.0, 0.0, 0.0]) - T * T[:, :1])
        return C + A * np.asarray(a)[:, None] + np.cross(A, T) * np.asarray(b)[:, None]


def pieces():
    """The shells and the column's own line."""
    if not _PIECES:
        ring, column = _shells()
        _PIECES.append((ring, column, Column(column[0])))
    return _PIECES[0]


def share(s):
    """How much of the body at `s` is the column's (the rest the ring's)."""
    l = line()
    return smooth(l.foot + JOIN - OVER / 2, l.foot + JOIN + OVER / 2, s)


def ring_place(points, s):
    """The place on Tripo's ring laid at each point (at `s` along the line), and how much it was grown."""
    l = line()
    g = np.maximum(l.thick(s), 1e-3)
    a, b = l.across(points, s, 'Au', 'Bu')
    way = np.radians(l.ring_way(s))
    r = RING['r'] + a / g
    return np.stack([r * np.sin(way), RING['y'] + b / g, r * np.cos(way)], -1), g


def column_place(points, s):
    """The place on Tripo's column laid at each point, and how much it was grown."""
    l = line()
    col = pieces()[2]
    g = l.stout(s)
    a, b = l.across(points, s, 'Al', 'Bl')
    return col.place(col.lip - (l.lip - s), a / g, b / g), g


def field(points):
    """The signed distance to the laid body, negative inside."""
    l = line()
    ring, column, _ = pieces()
    s, d = l.near(points, 0.85)
    out = np.full(len(points), 0.3, np.float32)
    on = s >= 0.0
    w = share(s)
    some = np.zeros(len(points))
    for which, place, (Q, N) in ((1.0 - w, ring_place, ring), (w, column_place, column)):
        at = np.flatnonzero(on & (which > 1e-4))
        p, g = place(points[at], s[at])
        some[at] += which[at] * tripo_field.signed(Q, N, p) * g
    out[on] = some[on]
    return out


def _eased(points, quads, rounds=30):
    """The crags smoothed where Tripo's folds are crowded into the bend above the coil, and the ring's own creases let down to a third
    (they stood in a row, as segments do): smooth folds only."""
    l = line()
    s, _ = l.near(points)
    inner = np.einsum('ij,ij->i', _unit(points - l.at(s)), _unit(l.at(s, 'Bl')))
    much = smooth(l.foot - 0.7, l.foot - 0.1, s) * smooth(l.foot + 2.0, l.foot + 1.2, s) * smooth(-0.5, 0.3, inner)
    ring = 0.36 * smooth(l.foot + 0.8, l.foot - 0.2, s) * smooth(0.09, 0.2, l.half(s))  # (not the tail's thin end, which it would wear away)
    much = np.maximum(np.maximum(0.05 * smooth(l.lip - 0.3, l.lip - 0.7, s), ring), 0.7 * much)[:, None]
    a = np.concatenate([quads[:, [0, 1]], quads[:, [1, 2]], quads[:, [2, 3]], quads[:, [3, 0]]])
    a = np.concatenate([a, a[:, ::-1]])
    count = np.bincount(a[:, 0], minlength=len(points))[:, None]
    for _ in range(rounds):
        mean = np.stack([np.bincount(a[:, 0], weights=points[a[:, 1], k], minlength=len(points)) for k in range(3)], 1) / count
        points = points + much * (mean - points)
    return points


def shell():
    """The body whole: points and quads, set on the ground (kept in the work folder)."""
    path = os.path.join(WORK, f'laid_{SHAPE}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['Q']
    l = line()
    lo = l.C.min(0) - 0.85
    hi = l.C.max(0) + 0.85
    lo[1] = -0.15
    n = tuple(np.ceil((hi - lo) / VOXEL).astype(int) + 1)
    g = tripo_field.grid(lo, n, VOXEL)
    f = np.empty(len(g), np.float32)
    for a in range(0, len(g), 500000):
        f[a:a + 500000] = field(g[a:a + 500000])
    under = -g[:, 1] + 0.004
    k = 0.05
    h = np.clip(0.5 + 0.5 * (f - under) / k, 0.0, 1.0)
    f = (under * (1 - h) + f * h + k * h * (1 - h)).astype(np.float32)  # (what lies on the ground is pressed flat on it)
    pts, quads = sdf.surface_nets(f.reshape(n), lo, VOXEL)
    pts, quads = tripo_field.largest(pts, quads)
    pts = _eased(pts, quads)
    pts[:, 1] -= max(0.0, pts[:, 1].min())
    np.savez(path, P=pts, Q=quads)
    return pts, quads


def colour(points):
    """Tripo's own colour of the skin at each point of the laid body."""
    points = np.asarray(points, float).reshape(-1, 3)
    s, _ = line().near(points)
    w = share(s)
    out = np.zeros((len(points), 3))
    for which, place in ((1.0 - w, ring_place), (w, column_place)):
        at = np.flatnonzero(which > 1e-3)
        if len(at):
            out[at] += which[at, None] * source().colour(place(points[at], s[at])[0])
    return out
