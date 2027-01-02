"""
The Elder Thing's pieces, cut out of the two bodies Tripo AI made for it (docs/creature_models/elder_thing.md, "Rebuilt from its two originals"; 2026-12-27).
Neither body is what the tale tells of (six wings and seven legs on the one, six legs and two wings on the other), but each has parts that are: the first a
starfish head, leaves of wings with a toothed edge and lighter ribs, arms that branch in five, a neck, a red glassy eye, ringed green legs; the second a hide
of the barrel with its keel and its rows of warts, a webbed foot, a red mouth-tube lined with white. Each is cut out once here and laid five times by
elder_thing_whole.py.

A piece is one of two things. Most are cut out of a body as they are (`Cut.box`, `Cut.cut`), in its own frame, one high. A few are skins drawn anew over a
part of it, so that one side of a five-sided thing makes all five (`Cut.made`: the barrel, the neck, the crown, the eyes): those come as they stand on the
creature, metres, and every point of them says where on the original it was, for the texture is the original's own (tools/creatures/wear.py).
"""

from __future__ import annotations

from dataclasses import dataclass
from math import radians, tau
from typing import Callable

import numpy as np
from scipy.spatial import cKDTree

import elder_thing_parts as parts
from elder_thing_ways import HALF, RIDGES, Path, about, folded
from shells import Piece, Pieces, smooth

HIGH = 2.38  # metres to one of a generated body
FIRST, SECOND = 'elder_thing_a1', 'elder_thing'  # tasks 01a28018-7712-771d-b467-30ed82b140c6 and 01a2801b-5ecd-709a-b3bc-2e880263b3a9
VOXEL = 0.0030  # metres: how fine a body is closed


@dataclass
class Cut(Piece):
    box: tuple = ()  # its lowest and highest corner on the generated body, metres
    made: Callable | None = None  # () -> points as they stand on the creature, triangles, and where each point was on the generated body (metres)


class Cuts(Pieces):
    """The pieces, each cut out of its own part of a body: a body is closed and measured once."""

    def skin(self, source):
        """A generated body closed: its points and which way each faces, metres."""
        def make():
            import tripo
            import tripo_field
            Q, _, N = tripo_field.closed(*tripo.Body(source, HIGH).welded(), VOXEL)
            return {'Q': Q, 'N': N}
        d = self.kept('skin_' + source, (source, VOXEL), make)
        return d['Q'], d['N']

    def field(self, source, q, far=0.12):
        """How far places (metres) are from a body's skin, less than nothing inside it."""
        import tripo_field
        Q, N = self.skin(source)
        on = ((Q > q.min(0) - far) & (Q < q.max(0) + far)).all(1)
        return tripo_field.signed(Q[on], N[on], q, far=far)

    def drawn(self, kind):
        """A skin drawn anew: points on the creature, triangles, places on the original (metres). Where two sides meet, a point stands there twice."""
        p = self.of[kind]
        d = self.kept('made_' + kind, (p.source, p.version), lambda: dict(zip('PTR', p.made())))
        return d['P'], np.asarray(d['T'], int), d['R']

    def mesh(self, kind, level=0):
        return parts.cilia(level)[:2] if kind == 'cilia' else super().mesh(kind, level)

    def whole(self, kind):
        p = self.of[kind]
        if kind == 'cilia':
            return self.mesh(kind)
        if kind == 'sprig':
            return self.cut('arm')
        if not p.made or p.cut:
            return self.cut(kind)
        P, T, _ = self.drawn(kind)
        _, first, at = np.unique(np.round(P, 6), axis=0, return_index=True, return_inverse=True)
        T = at.ravel()[T]
        return P[first], T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]

    def cut(self, kind):
        """A piece cut out of a body, as it was there: points, one high, and triangles."""
        p = self.of[kind]

        def make():
            import sdf
            import tripo_field
            s = p.voxel * HIGH
            lo, hi = (np.asarray(v, float) for v in p.box)
            n = tuple(np.ceil((hi - lo) / s).astype(int) + 1)
            g = tripo_field.grid(lo, n, s)
            f = np.maximum(self.field(p.source, g), np.maximum(lo + 2 * s - g, g - hi + 2 * s).max(1))
            P, F = tripo_field.largest(*sdf.surface_nets(np.asarray(p.cut(g, f), np.float32).reshape(n), lo, s))
            return {'P': P / HIGH, 'T': outward(P, np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]))}
        d = self.kept('cut_' + kind, (p.source, p.voxel, p.box, p.version), make)
        return d['P'], np.asarray(d['T'], int)


def outward(P, T):
    """The triangles of a closed skin, turned to look out of it."""
    v = np.einsum('nk,nk->n', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum()
    return T if v > 0 else T[:, ::-1]


def beyond(q, at, way):
    """How far places are past a plane through `at`, along `way`: what a cut keeps is where this is less than nothing."""
    way = np.asarray(way, float)
    return (q - np.asarray(at, float)) @ (way / np.linalg.norm(way))


# -- skins drawn anew -----------------------------------------------------------------------------------------------------------------------------


def _facing(source, box, way, across, up):
    """What of a body is seen looking along `way` (+1 or -1 along z) over places `across` and `up` (metres): the depth z of the first of it, up by across."""
    import bpy  # noqa: F401 (mathutils comes with it)
    import tripo
    from mathutils.bvhtree import BVHTree
    P, T = tripo.Body(source, HIGH).welded()
    lo, hi = (np.asarray(v, float) for v in box)
    mid = P[T].mean(1)
    near = T[((mid > lo) & (mid < hi)).all(1)]
    used, own = np.unique(near, return_inverse=True)
    tree = BVHTree.FromPolygons(P[used].tolist(), own.reshape(-1, 3).tolist())
    start = lo[2] - 0.05 if way > 0 else hi[2] + 0.05
    z = np.full((len(up), len(across)), np.nan)
    for i, y in enumerate(up):
        for j, x in enumerate(across):
            hit = tree.ray_cast((x, y, start), (0.0, 0.0, float(way)))[0]
            if hit is not None:
                z[i, j] = hit[2]
    return _mended(z)


def _mended(z):
    """A map with what was missed in it given the nearest that was not."""
    from scipy.ndimage import distance_transform_edt
    gone = np.isnan(z)
    if gone.any():
        i, j = distance_transform_edt(gone, return_distances=False, return_indices=True)
        z = z[i, j]
    return z


def _at(z, across, up, x, y):
    """A map read between its places."""
    from scipy.ndimage import map_coordinates
    i = np.interp(y, up, np.arange(len(up)))
    j = np.interp(x, across, np.arange(len(across)))
    return map_coordinates(z, [i.ravel(), j.ravel()], order=1, mode='nearest').reshape(np.broadcast(x, y).shape)


def _round(sides, down, place):
    """A skin round the axis, `sides` (a row of angles about a ridge, from furrow to furrow) by `down` (what a row is), five times over: `place(angle about its
    ridge, down)` -> how far out, how high, and where on the original. Closed at both ends by the last rows, which run in to the axis."""
    P, T, R = [], [], []
    a, v = np.meshgrid(sides, down)
    r, y, raw = place(a, v)
    n, m = a.shape
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij')
    c = (i * m + j).ravel()
    one = np.concatenate([np.stack([c, c + 1, c + m + 1], 1), np.stack([c, c + m + 1, c + m], 1)])
    for k, ridge in enumerate(RIDGES):
        P.append(about(ridge + a, r, y).reshape(-1, 3))
        T.append(one + k * n * m)
        R.append(raw.reshape(-1, 3))
    P, T = np.concatenate(P), np.concatenate(T)
    return P, outward(P, T), np.concatenate(R)


PANEL = 0.112  # metres to either side of its keel, that the second body's back is clean hide
CREASE = 0.020  # and where the crease beside the keel is
FOOT, TOP = 0.62, 1.865  # the barrel's ends
KEEL = 0.85  # how much of the keel's height, and the warts', stands on the creature


def barrel():
    """The five-ridged barrel: the clean back of the second body, from its keel out to where a wing began and back again to the crease beside the keel, on
    either side of each of five ridges. So each ridge is the keel, each furrow a crease, and the warts stand in rows between them, in pairs."""
    across, up = np.linspace(-0.15, 0.115, 107), np.linspace(0.20, 1.63, 480)
    z = _facing(SECOND, ((-0.24, 0.12, -0.60), (0.22, 1.70, -0.02)), 1.0, across, up)
    from scipy.ndimage import gaussian_filter1d
    about_keel = np.abs(across + 0.018) < 0.035
    keel = across[about_keel][np.argmin(z[:, about_keel], 1)]
    fine = (up > 0.42) & (up < 1.45)
    line = np.polyfit(up[fine], keel[fine], 1)  # it leans a little
    flat = (np.abs(across + 0.018) > 0.035) & (np.abs(across + 0.018) < 0.10)
    base = np.polyfit(up[fine], np.median(z[:, flat], 1)[fine], 3)

    def place(a, v):
        s, inward = np.abs(a) / HALF, np.where(v < 0.0, -v, np.maximum(v - 1.0, 0.0))  # past either end a row runs in to the axis
        t = np.clip(v, 0.0, 1.0)
        y = FOOT + (TOP - FOOT) * t
        u = np.where(s < 0.5, PANEL * 2.0 * s, PANEL + (CREASE - PANEL) * (2.0 * s - 1.0))
        raw_y = 0.30 + 1.19 * t  # (its collar is left out)
        raw_x = np.polyval(line, raw_y) + np.sign(a) * u
        depth = _at(z, across, up, raw_x, raw_y)
        relief = np.clip(np.polyval(base, raw_y) - depth, -0.03, 0.13) * KEEL * (1.0 - smooth(0.80, 1.0, s))
        swell = np.sin(np.pi * np.clip((y - 0.66) / 1.18, 0.0, 1.0)) ** 0.72
        r = 0.205 + 0.185 * swell + (0.035 + 0.070 * swell) * (0.30 - 0.85 * s * s) + relief
        r = r * np.maximum(1.0 - inward / 0.05, 0.0)
        return r, y + np.where(v < 0.0, -0.35, 0.25) * inward, np.stack([raw_x, raw_y, depth], -1)

    ends = np.array([0.012, 0.026, 0.040, 0.050])
    return _round(np.linspace(-HALF, HALF, 71), np.concatenate([-ends[::-1], np.linspace(0.0, 1.0, 330), 1.0 + ends]), place)


LOW, HIGHEST = 1.82, 2.125  # the neck's ends


def neck():
    """The blunt bulbous neck, of the back of the first body's, where nothing stands before it: the folds that lie across it are the gills it seems to have."""
    across, up = np.linspace(-0.15, 0.15, 121), np.linspace(1.36, 1.82, 185)
    z = _facing(FIRST, ((-0.24, 1.30, -0.40), (0.24, 1.90, 0.02)), 1.0, across, up)
    from scipy.ndimage import gaussian_filter
    relief_ = gaussian_filter(z, (12, 14), mode='nearest') - z

    def place(a, v):
        s, inward = np.abs(a) / HALF, np.where(v < 0.0, -v, np.maximum(v - 1.0, 0.0))
        t = np.clip(v, 0.0, 1.0)
        y = LOW + (HIGHEST - LOW) * t
        raw_y = 1.415 + 0.365 * t
        wide = np.interp(raw_y, [1.36, 1.5, 1.6, 1.8], [0.125, 0.100, 0.075, 0.050])
        raw_x = wide * (2.0 * s - 1.0)  # (from the one side of it at a ridge to the other in a furrow, and back)
        r = 0.185 + 0.055 * np.sin(np.pi * np.clip(t / 0.96, 0.0, 1.0)) - 0.045 * t * t + 0.012 * (1.0 - 2.0 * s * s) * (1.0 - 0.5 * t)
        r = (r + 1.8 * _at(relief_, across, up, raw_x, raw_y)) * (0.84 + 0.16 * smooth(0.0, 0.2, t)) * np.maximum(1.0 - inward / 0.05, 0.0)
        return r, y + np.where(v < 0.0, -0.2, 0.2) * inward, np.stack([raw_x, raw_y, _at(z, across, up, raw_x, raw_y)], -1)

    ends = np.array([0.016, 0.034, 0.050])
    return _round(np.linspace(-HALF, HALF, 57), np.concatenate([-ends[::-1], np.linspace(0.0, 1.0, 90), 1.0 + ends]), place)


CROWN = 2.175  # how high the crown's points lie
ARM = np.array([-0.004, 2.035, 0.115])  # the middle of the first body's starfish, and its uppermost arm's middle plane


def _unfolded(p):
    """Where on the first body's starfish a place on the crown is: on its uppermost arm, on the side of it that is lit, its back up."""
    s, r = np.abs(folded(p)), np.hypot(p[:, 0], p[:, 2])
    return ARM + np.stack([r * np.sin(s), r * np.cos(s), CROWN - p[:, 1]], 1)


def crown():
    """The starfish head: one arm of the first body's, five times over, its beaded back up, a slit sunk in the middle of the top (its breathing aperture)."""
    import sdf
    import tripo_field
    s = 0.0034
    lo = np.array([-0.40, CROWN - 0.105, -0.40])
    n = tuple(np.ceil((np.array([0.80, 0.24, 0.80])) / s).astype(int) + 1)
    g = tripo_field.grid(lo, n, s)
    f = np.full(len(g), 0.05, np.float32)
    on = np.hypot(g[:, 0], g[:, 2]) < 0.385
    f[on] = PIECES.field(FIRST, _unfolded(g[on]))
    f = np.maximum(f, CROWN - 0.088 - g[:, 1])  # (under it is only its neck)
    slit = np.hypot(g[:, 0] / 0.020, np.maximum(np.abs(g[:, 2]) - 0.030, 0.0) / 0.020)
    f = np.where(g[:, 1] > CROWN + 0.055, np.maximum(f, (1.0 - slit) * 0.014), f)
    P, F = tripo_field.largest(*sdf.surface_nets(f.reshape(n), lo, s))
    return P, outward(P, np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])), _unfolded(P)


EYE, BALL = np.array([-0.0534, 2.0032, 0.2222]), 0.0715  # the first body's right eye, the one with the larger light in it: the ball it is a cap of
EYE_AXIS = np.array([-0.467, -0.081, 0.881])  # which way it looks there
GLOBE = 0.036  # metres: the radius of an eye on its stalk
AROUND = [0.0, 95.0, 122.0, 180.0], [0.0, 36.0, 46.0, 60.0]  # degrees from where an eye looks, on the creature and there: glass, its dark rim, yellow flesh
LIES = [0.0, 10.0, 20.0, 28.0, 36.0, 44.0, 50.0, 56.0, 64.0], [0.0069, 0.0060, 0.0031, -0.0005, -0.0050, -0.0062, -0.0050, 0.0, 0.005]  # off that ball


def globe():
    """An eye, about nothing and looking along +z: "yellowish membrane rolls back on handling to reveal glassy, red-irised globe". The glass of the first
    body's eye goes round to the sides of the ball, its light up; behind it is the yellow flesh that eye sits in."""
    n, m = 40, 26
    polar, turn = np.linspace(0.0, np.pi, m), np.linspace(0.0, tau, n + 1)
    p, t = np.meshgrid(polar, turn, indexing='ij')
    ball = lambda a: np.stack([np.sin(a) * np.sin(t), np.sin(a) * np.cos(t), np.cos(a)], -1)  # noqa: E731
    P = (GLOBE * ball(p)).reshape(-1, 3)
    z = EYE_AXIS / np.linalg.norm(EYE_AXIS)
    x = np.cross([0.0, 1.0, 0.0], z)
    x /= np.linalg.norm(x)
    there = np.interp(np.degrees(p), *AROUND)
    R = EYE + ((ball(np.radians(there)) @ np.stack([x, np.cross(z, x), z])) * (BALL + np.interp(there, *LIES))[..., None]).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing='ij')
    c = (i * (n + 1) + j).ravel()
    T = np.concatenate([np.stack([c, c + 1, c + n + 2], 1), np.stack([c, c + n + 2, c + n + 1], 1)])
    T = T[np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1) > 1e-12]
    return P, outward(P, T), R


# -- pieces cut out as they are ---------------------------------------------------------------------------------------------------------------------


@dataclass(frozen=True)
class Leaf:
    """A leaf of a wing as it was generated: where its stem comes out of the fan, its tip, and which way its flat side faces."""
    stem: tuple
    tip: tuple
    face: tuple

    @property
    def ways(self):
        """Along it, across it, out of it."""
        a = np.asarray(self.tip, float) - self.stem
        a /= np.linalg.norm(a)
        n = np.asarray(self.face, float)
        n -= a * (n @ a)
        n /= np.linalg.norm(n)
        return a, np.cross(n, a), n

    @property
    def long(self):
        return float(np.linalg.norm(np.asarray(self.tip, float) - self.stem))


MIDDLE = Leaf((-0.446, 1.377, 0.060), (-1.237, 1.585, -0.038), (0.26, 0.45, -0.86))
UPPER = Leaf((-0.400, 1.530, 0.000), (-0.823, 2.059, -0.230), (0.55, 0.09, -0.83))


def _leaf(leaf, below, least=None):
    """What is within reach of a leaf's own plane, from `below` metres short of its stem's mark on."""
    a, w, n = leaf.ways

    def cut(q, f):
        d = q - np.asarray(leaf.stem, float)
        f = np.maximum(f, np.maximum(-below - d @ a, np.abs(d @ n) - 0.078))
        return np.maximum(f, least(q)) if least else f
    return cut


def _over_lower(q):
    """Above the stem of the leaf under the middle one."""
    return np.interp(q[:, 0], [-0.62, -0.50], [1.372, 1.305]) - q[:, 1]


def _arm(q, f):
    """The first body's right arm: off the barrel it grows from (a cone, there), and so off the arm beside it, and off the arm above it and the stump of it."""
    r = np.hypot(q[:, 0], q[:, 2])
    trunk = np.interp(q[:, 1], [1.02, 1.20, 1.35, 1.47], [0.390, 0.362, 0.282, 0.250])
    stump = np.minimum(0.040 - np.hypot(q[:, 0] + 0.163, q[:, 2] - 0.240), q[:, 1] - 1.384)
    return np.maximum(np.max([f, trunk - r, stump], axis=0), beyond(q, (-0.10, 1.402, 0.25), (0.25, 1.0, 0.0)))


def _shank(q, f):
    """The first body's hind leg, that runs straight back: off the hem of the barrel, off the legs beside it, off the claw it ends in."""
    x, y, z = q.T
    f = np.maximum(f, np.maximum(beyond(q, (0.0, 0.165, -0.160), (0.0, 0.8, 0.6)), z + 0.170))
    return np.maximum(f, np.maximum(np.abs(x - 0.006) - 0.078, -0.587 - z))


def _foot(q, f):
    """The second body's foremost foot, a five-ribbed web with a long middle toe: off the leg behind it."""
    return np.maximum(f, 0.400 - q[:, 2])


SHIN = Path((0.120, 0.260), (0.160, 0.165), (0.220, 0.100), (0.300, 0.066), (0.420, 0.056), (0.587, 0.042))  # the middle of the first body's hind leg


def sole(z):
    """The middle of the second body's foot, between its back and its sole."""
    return np.interp(z, [0.40, 0.50, 0.60, 0.70, 0.80, 0.92], [0.072, 0.070, 0.050, 0.034, 0.026, 0.020])


def under_shank(q):
    """How far under the middle of the leg places are, and where they would be as far over it."""
    s, over = SHIN.on(-q[:, 2], q[:, 1])
    z, y = SHIN.off(s, -over)
    return -over, np.stack([q[:, 0], y, -z], 1)


def under_foot(q):
    return sole(q[:, 2]) - q[:, 1], np.stack([q[:, 0], 2.0 * sole(q[:, 2]) - q[:, 1], q[:, 2]], 1)


def _lit(kind, source, over):
    """A piece that lay on the ground when it was made, whose under side the generator left black: as it was cut, but that side wears what is over it."""
    def made():
        import tripo
        from tripo import _closest
        P, T = PIECES.cut(kind)
        q = P * HIGH
        below, there = over(q)
        body = tripo.Body(source, HIGH)
        tri = body.P[body.T].astype(float)
        n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        mid = tri.mean(1)
        fine = (over(mid)[0] < 0.0) & (n[:, 1] > 0.0) & ((mid > q.min(0) - 0.01) & (mid < q.max(0) + 0.01)).all(1)
        tri, tree = tri[fine], cKDTree(mid[fine])
        i = np.flatnonzero(below > 0.0)
        near = tree.query(there[i], k=8)[1]
        best, R = np.full(len(i), np.inf), q.copy()
        for j in range(near.shape[1]):
            t = tri[near[:, j]]
            at = np.einsum('nk,nkd->nd', _closest(there[i], t), t)
            d = np.linalg.norm(at - there[i], axis=1)
            better = d < best
            best[better] = d[better]
            R[i[better]] = at[better]
        return P, T, R
    return made


def _tube(q, f):
    """The red mouth of the second body, a spout with a white lining: off the face above it and the neck behind it, its throat stopped."""
    x, y, z = q[:, 0] + 0.017, q[:, 1], q[:, 2]
    f = np.maximum(f, np.abs(x) - np.interp(y, [1.76, 1.80, 1.88], [0.034, 0.038, 0.043]))
    f = np.maximum(f, beyond(q, (0.0, 1.925, 0.10), (0.0, 1.0, 0.25)))
    f = np.maximum(f, beyond(q, (0.0, 1.818, 0.070), (0.0, 0.10, -1.0)))
    return np.minimum(f, np.max([np.abs(x) - 0.030, np.abs(y - 1.879) - 0.045, np.abs(z - 0.078) - 0.007], axis=0))


def _stalk(q, f):
    """The outermost of an arm of its starfish."""
    return np.maximum(f, 2.215 - q[:, 1])


PIECES = Cuts('elder_thing', {
    'barrel': Cut(SECOND, 0.0, 0.0, None, (4600, 2000, 820), version=3, made=barrel),
    'neck': Cut(FIRST, 0.0, 0.0, None, (640, 300, 130), version=3, made=neck),
    'crown': Cut(FIRST, 0.0, 0.0, None, (1300, 620, 260), version=2, made=crown),
    'globe': Cut(FIRST, 0.0, 0.0, None, (120, 64, 28), version=2, made=globe),
    'stalk': Cut(FIRST, 0.0011, 0.0, _stalk, (90, 46, 20), box=((-0.075, 2.20, 0.04), (0.065, 2.40, 0.20))),
    'tube': Cut(SECOND, 0.0009, 0.0, _tube, (220, 100, 40), version=3, box=((-0.068, 1.725, 0.045), (0.034, 1.955, 0.205))),
    'arm': Cut(FIRST, 0.0013, 0.0, _arm, (1050, 480, 190), version=3, box=((-0.60, 1.03, 0.10), (-0.03, 1.46, 0.67))),
    'sprig': Cut(FIRST, 0.0013, 0.0, None, (100, 44, 14)),  # (the arm again, small, at the end of each of its five)
    'middle': Cut(FIRST, 0.0013, 0.0, _leaf(MIDDLE, 0.05, _over_lower), (430, 200, 84), box=((-1.26, 1.28, -0.16), (-0.37, 1.84, 0.22))),
    'upper': Cut(FIRST, 0.0013, 0.0, _leaf(UPPER, 0.02), (430, 200, 84), box=((-0.90, 1.46, -0.31), (-0.34, 2.10, 0.12))),
    'shank': Cut(FIRST, 0.0013, 0.0, _shank, (420, 200, 80), box=((-0.085, -0.01, -0.60), (0.097, 0.24, -0.155)), made=_lit('shank', FIRST, under_shank)),
    'foot': Cut(SECOND, 0.0013, 0.0, _foot, (560, 260, 104), box=((-0.235, -0.01, 0.385), (0.180, 0.16, 0.945)), made=_lit('foot', SECOND, under_foot)),
    'cilia': Cut('', 0.0, 0.0, None, tuple(parts.CILIA)),
})
