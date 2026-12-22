"""
The Great One's cloth (docs/creature_models/great_ones.md, Phase 16d), each a single sheet whose inside is drawn too (LINED), cut from what
Tripo AI generated and laid anew:

    skirt      the gown from under the belt to the shins, as Tripo's own hangs (its pleats and its gold hem are that gown's page) but flared
               and lifted, its folds deepened, so that a dancer's legs have room in it and her wrapped shins and bare feet are seen
    mantle     the back half of the mantle generated for it, sleeves left off, from both shoulders to its torn ends
    sashA, B   the ends of the belt, two torn strips of the same mantle's front, dyed ochre in the paint

A sheet is a rule for a place on it: `u` across or round it, `v` from its top (0) to its hem (1). What it is made of is told the same way, by
the point of Tripo's body that lies there, so that the paint finds its colour (great_ones_paint.py).

    sheet(name)              what is laid: .at(u, v) places, .of(u, v) the source's own points, .mesh() points and triangles
    NAMES
"""

from __future__ import annotations

import numpy as np
from scipy import ndimage

import great_ones_body as made
import tripo

smooth = made.smooth
NAMES = ('skirt', 'mantle', 'sashA', 'sashB')
_KEPT = {}

# the skirt's outline from the belt to the hem: (height, half breadth across, half along, its middle's z)
ROWS = ((2.738, 0.236, 0.206, 0.078), (2.64, 0.268, 0.222, 0.064), (2.42, 0.322, 0.262, 0.042), (2.10, 0.372, 0.312, 0.020), (1.60, 0.436, 0.382, 0.004),
        (1.05, 0.535, 0.478, -0.006), (0.40, 0.720, 0.650, -0.014))
FOLDS = 16  # the soft folds round it
DEEP = 0.048  # how deep they are at the hem, metres
MANTLE = 2.85  # the mantle, Tripo's one unit to metres
LONG = 0.56  # how far over the ground its longest torn end hangs


def _mantle():
    if 'mantle' not in _KEPT:
        _KEPT['mantle'] = tripo.Body('great_ones_mantle', 1.0)
    return _KEPT['mantle']


def _outside(P, lo, hi, rows, around, centre):
    """The outside of a body seen from an axis through `centre` (x, z): for each height and bearing (degrees round from ahead to its left) how
    far out its outermost point is, which point, and whether there is one; where there is none, the nearest's."""
    a = np.degrees(np.arctan2(P[:, 0] - centre[0], P[:, 2] - centre[1])) % 360.0
    r = np.hypot(P[:, 0] - centre[0], P[:, 2] - centre[1])
    i, j = np.floor((P[:, 1] - lo) / (hi - lo) * rows).astype(int), np.floor(a / 360.0 * around).astype(int) % around
    on = np.nonzero((i >= 0) & (i < rows))[0]
    on = on[np.argsort(r[on])]
    which = np.full((rows, around), -1)
    which[i[on], j[on]] = on
    there = which >= 0
    three = np.tile(there, 3)
    near = ndimage.distance_transform_edt(~three, return_distances=False, return_indices=True)[:, :, around:2 * around]
    which = np.tile(which, 3)[near[0], near[1]]
    return r[which], which, there


def _read(table, y, a, lo, hi):
    """A table of `_outside` read between its places."""
    rows, around = table.shape
    at = [np.clip((y - lo) / (hi - lo) * rows - 0.5, 0, rows - 1), a / 360.0 * around - 0.5]
    return ndimage.map_coordinates(np.asarray(table, float), at, order=1, mode='grid-wrap')


def _cell(table, y, a, lo, hi):
    """And its nearest cell."""
    rows, around = table.shape
    return table[np.clip(((y - lo) / (hi - lo) * rows).astype(int), 0, rows - 1), np.floor(a / 360.0 * around).astype(int) % around]


class Sheet:
    """One piece of cloth: how many points across and down it, whether it closes round, and where each place on it is."""

    def __init__(self, across, down, closed, at, of, source, turned=False):
        self.across, self.down, self.closed, self.at, self.of, self.source, self.turned = across, down, closed, at, of, source, turned

    def grid(self, across, down):
        u = np.arange(across) / (across if self.closed else across - 1)
        v = np.arange(down) / (down - 1)
        v, u = np.meshgrid(v, u, indexing='ij')
        return u.reshape(-1), v.reshape(-1)

    def mesh(self):
        """Its points, and its triangles facing out."""
        n, m = self.across, self.down
        i, j = np.meshgrid(np.arange(m - 1), np.arange(n if self.closed else n - 1), indexing='ij')
        a, b = i * n + j, i * n + (j + 1) % n
        c, d = a + n, b + n
        odd = ((i + j) % 2 == 1)[..., None]
        one = np.where(odd, np.stack([a, c, b], -1), np.stack([a, c, d], -1))
        two = np.where(odd, np.stack([b, c, d], -1), np.stack([a, d, b], -1))
        tris = np.concatenate([one.reshape(-1, 3), two.reshape(-1, 3)])
        return self.at(*self.grid(n, m)), tris[:, ::-1] if self.turned else tris

    def told(self, across, down):
        """Places all over it, finely, and the source's own point at each."""
        u, v = self.grid(across, down)
        return self.at(u, v), self.of(u, v)


# ---- the skirt

def outline(y):
    """The skirt's half breadths and its middle's z at a height, without its folds."""
    ys = [r[0] for r in ROWS][::-1]
    return tuple(np.interp(y, ys, [r[k] for r in ROWS][::-1]) for k in (1, 2, 3))


def hem(a):
    """How far over the ground the skirt's hem hangs at a bearing (degrees): higher before than behind."""
    t = np.radians(a)
    return 0.405 + 0.050 * np.cos(t) + 0.012 * np.sin(3 * t + 0.6) + 0.008 * np.cos(7 * t)


def _folds(a):
    """The folds' line round it, -1 in a hollow and 1 on a ridge, no two alike."""
    t = np.radians(a)
    way = FOLDS * t + 1.1 * np.sin(3 * t + 0.5) + 0.7 * np.sin(5 * t + 2.0)
    return np.cos(way) * (0.82 + 0.20 * np.sin(4 * t + 1.0) + 0.16 * np.sin(7 * t + 2.4))


def _skirt():
    lo, hi = 0.012, 2.70  # (Tripo's gown, its trailing hem and all)
    P = made.gowned().P
    mine = np.nonzero((np.abs(P[:, 0]) < 0.62) & (P[:, 1] < hi) & (P[:, 1] > lo) & ((np.abs(P[:, 0]) < 0.46) | (P[:, 1] < 0.6)))[0]
    _, which, _ = _outside(P[mine], lo, hi, 300, 360, (0.0, 0.03))

    def at(u, v):
        a = 360.0 * u
        t = np.radians(a)
        y = ROWS[0][0] + (hem(a) - ROWS[0][0]) * v
        x, z, middle = outline(y)
        swell = 1.0 + (DEEP * smooth(0.02, 1.0, v) ** 0.8 * _folds(a)) / np.hypot(x * np.sin(t), z * np.cos(t))
        return np.stack([x * np.sin(t) * swell, y, z * np.cos(t) * swell + middle], -1)

    def of(u, v):
        return mine[_cell(which, hi + (lo - hi) * np.clip(v, 0.002, 0.998), 360.0 * u % 360.0, lo, hi)]
    return Sheet(80, 12, True, at, of, made.gowned)


# ---- the mantle

BACK = 78.0  # how far round from straight behind it reaches to either side on Tripo's own, degrees
OVER = 0.10  # this share of it lies over the shoulders, the rest hangs
# (height, z) down the middle of the back, and down its two sides, behind the arms; and its half breadth
MIDDLE = ((3.39, -0.262), (3.28, -0.292), (3.10, -0.290), (2.70, -0.305), (2.10, -0.405), (1.60, -0.490), (1.05, -0.625), (0.56, -0.765))
EDGE = ((3.45, -0.268), (3.38, -0.272), (3.20, -0.250), (2.90, -0.232), (2.70, -0.222), (2.10, -0.290), (1.60, -0.340), (1.05, -0.420), (0.56, -0.520))
WIDE = ((3.51, 0.292), (3.40, 0.310), (3.10, 0.365), (2.70, 0.398), (2.10, 0.430), (1.50, 0.475), (1.05, 0.512), (0.56, 0.550))


def _line(rows, y):
    return np.interp(y, [r[0] for r in rows][::-1], [r[1] for r in rows][::-1])


def _back():
    """Tripo's mantle seen from its own middle: how far its folds stand out, which point lies there, and how low it hangs at each bearing."""
    if 'back' not in _KEPT:
        lo, hi = 0.0, 0.93
        P = _mantle().P
        far, which, there = _outside(P, lo, hi, 186, 360, (0.0, 0.0))
        low = np.array([lo + (hi - lo) * np.nonzero(there[:, j])[0].min() / 186 for j in range(360)])
        even = ndimage.gaussian_filter1d(ndimage.gaussian_filter1d(far, 16.0, axis=1, mode='wrap'), 4.0, axis=0, mode='nearest')
        _KEPT['back'] = ndimage.gaussian_filter1d(far - even, 1.2, axis=1, mode='wrap'), which, ndimage.minimum_filter1d(low, 3, mode='wrap'), (lo, hi)
    return _KEPT['back']


def _mantle_sheet():
    stands, which, low, (lo, hi) = _back()

    def told(u, v):
        """The place on Tripo's: its bearing and its height."""
        a = (180.0 - BACK * (2.0 * u - 1.0)) % 360.0
        end = low[np.round(a).astype(int) % 360]
        return a, 0.905 + (end - 0.905) * v, end

    def at(u, v):
        s = 2.0 * u - 1.0  # (-1 at its right side, 1 at its left)
        a, on, end = told(u, v)
        borne = smooth(0.30, 0.72, np.abs(s))  # (gathered on the shoulders, it sinks between them behind the neck)
        w, down = np.minimum(v / OVER, 1.0), np.maximum(v - OVER, 0.0) / (1.0 - OVER)
        first, hangs = 3.405 + 0.107 * borne, 3.385 + 0.065 * borne
        y = first + (hangs - first) * w + 0.030 * borne * np.sin(np.pi * w) + (LONG + (end - low.min()) * MANTLE - hangs) * down
        lies = -0.246 + 0.196 * borne  # (its upper edge, before the shoulder's crest)
        side, back = _line(EDGE, y), _line(MIDDLE, y)
        hung = side + (back - side) * (1.0 - np.abs(s) ** 2.3)
        z = lies + (hung - lies) * 0.5 * (1.0 - np.cos(np.pi * w))
        way = np.stack([0.75 * s, -np.sqrt(np.clip(1.0 - 0.5625 * s * s, 0.0, 1.0))], -1)  # (out from the body)
        out = MANTLE * _read(stands, on, a, lo, hi) * (0.22 * smooth(0.0, 0.10, v) + 0.78 * smooth(0.10, 0.50, v))
        return np.stack([s * _line(WIDE, y) + way[:, 0] * out, y, z + way[:, 1] * out], -1)

    def of(u, v):
        a, on, _ = told(u, v)
        return _cell(which, on, a, lo, hi)
    return Sheet(33, 15, False, at, of, _mantle, turned=True)  # (it runs across from right to left: seen from behind)


# ---- the sash's two ends

ENDS = {'sashA': (0.115, 9.0, 1.46, 0.052, 352.0), 'sashB': (0.185, 24.0, 1.76, 0.046, 30.0)}  # where each leaves the belt (x), the bearing its end hangs at,
# how low that is, its half breadth, and the bearing on Tripo's mantle it is cut at


def _sash(name):
    stands, which, low, (lo, hi) = _back()
    x0, bearing, end, half, cut = ENDS[name]
    start = np.array([x0, 2.775, 0.0])

    def at(u, v):
        s = (2.0 * u - 1.0)
        y = start[1] + (end - start[1]) * v - 0.05 * v * np.cos(5.0 * s + bearing)  # (its end torn aslant)
        rx, rz, middle = outline(np.minimum(y, ROWS[0][0]))
        lies = smooth(0.0, 0.16, v)
        a0 = np.degrees(np.arcsin(np.clip(x0 / 0.262, -1, 1)))
        a = a0 + (bearing - a0) * smooth(0.0, 1.0, v) ** 0.8
        t = np.radians(a)
        out = 0.050 + DEEP * smooth(0.02, 1.0, (ROWS[0][0] - y) / 2.3) - 0.022 * (1.0 - lies)
        breadth = half * (0.62 + 0.55 * smooth(0.0, 0.5, v) - 0.35 * smooth(0.82, 1.0, v) * np.abs(s))
        fold = 0.016 * np.cos(2.4 * s + 0.7) * smooth(0.0, 0.3, v) + 0.4 * MANTLE * _read(stands, 0.10 + 0.5 * (1.0 - v), (cut + 9.0 * s) % 360.0, lo,
                hi) * smooth(0.1, 0.5, v)
        px, pz = rx * np.sin(t), rz * np.cos(t) + middle
        along = np.stack([np.cos(t), -np.sin(t)], -1)
        off = np.stack([np.sin(t), np.cos(t)], -1)
        return np.stack([px + along[:, 0] * s * breadth + off[:, 0] * (out + fold), y, pz + along[:, 1] * s * breadth + off[:, 1] * (out + fold)], -1)

    def of(u, v):
        return _cell(which, np.maximum(0.60 - 0.55 * v, 0.03), (cut + 14.0 * (2.0 * u - 1.0)) % 360.0, lo, hi)
    return Sheet(4, 9, False, at, of, _mantle)


def sheet(name):
    """One of NAMES as it is laid (made once)."""
    if 'sheet_' + name not in _KEPT:
        _KEPT['sheet_' + name] = {'skirt': _skirt, 'mantle': _mantle_sheet}.get(name, lambda: _sash(name))()
    return _KEPT['sheet_' + name]
