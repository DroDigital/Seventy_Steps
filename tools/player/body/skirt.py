"""The skirt of his coat: from under the belt to the hem, two cloths (his left goes over his right in front, buttoned; at the back they part in a vent),
each with a lining and a bound edge, laid in rows and columns so it hangs and swings as cloth does (src/render/coatCloth.ts).

The source has it as one closed lump with his thighs fused in it, dented like clay. Its outside is unrolled by rays from without (`Unrolled`: bearing across,
height down); the lump's form is kept smooth, its pocket flaps, buttons and the bound edge are kept sharp, its dents are left out, and the flutes a heavy skirt
falls into are added, deeper toward the hem.
"""
import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d, median_filter

import shapes as K
from bindpose import ramp

MID = np.array([0.0, 0.0, 0.025])  # the line the skirt is unrolled about
TOP, BELT = 1.166, 1.149  # its upper edge, hidden behind the belt; the belt's lower edge
VENT = 0.80  # the back parts below this
EDGE = -0.375  # radians: the bearing of the cloth's front edge, a little to his right of the middle (0 ahead, + toward his left)
UNDER = -0.06  # how far round the right cloth goes on beneath the left
LAP = 0.075  # and at the back, how far the left goes on beneath the right
NODES = {'L': (EDGE, 0.12, 0.72, 1.32, 1.92, 2.52, np.pi), 'R': (-np.pi, -2.52, -1.92, -1.32, -0.86, -0.46, UNDER)}  # the bearings of the columns it hangs by
LEVELS = (1.150, 0.965, 0.795, 0.625, 0.455)  # and their heights: the belt, the hips, and three free lengths below them
THICK = 0.006
FLUTES = ((7, 0.4, 0.0105), (11, 2.1, 0.0070), (4, 1.0, 0.0070))  # folds about it, phase, metres at the hem


class Unrolled:
    """The coat's outside by bearing and height: its form (smooth, and what stands on it), its colour."""

    def __init__(self, ground, nx=1200, ny=560, lo=0.42, hi=1.20):
        self.nx, self.ny, self.lo, self.hi = nx, ny, lo, hi
        self.th = (np.arange(nx) + 0.5) / nx * 2 * np.pi - np.pi
        self.ys = hi - (np.arange(ny) + 0.5) / ny * (hi - lo)
        a, y = np.meshgrid(self.th, self.ys)
        out = np.stack([np.sin(a), np.zeros_like(a), np.cos(a)], -1).reshape(-1, 3)
        mid = np.stack([np.zeros_like(a), y, np.zeros_like(a)], -1).reshape(-1, 3) + MID
        at, tri = ground.cast(mid + out * 0.6, -out, 0.52)
        n, c = ground.look(at, tri)
        r = np.linalg.norm(at - mid, axis=1).reshape(ny, nx)
        facing = (n * out).sum(1).reshape(ny, nx)
        self.colour = c.reshape(ny, nx, 3)
        hole = np.isnan(r) | (facing < 0.15)
        low = self.ys[:, None] < 0.60  # the slit and what is seen through it under the hem: his boots and trousers are no part of the coat
        inside = r < np.nanmedian(np.where(hole, np.nan, r), axis=0) * 0.80
        hole |= low & inside
        self.hem = self._hem(hole, r)
        hole |= self.ys[:, None] < self.hem[None, :] + 0.004
        self.hole = hole
        self.hit = np.where(hole[:, :, None], np.nan, at.reshape(ny, nx, 3))  # where on the source each place of the coat is
        r = self._filled(self._hung(np.where(hole, np.nan, r)))
        self.colour = np.stack([self._filled(self._hung(np.where(hole, np.nan, self.colour[:, :, i]))) for i in range(3)], -1)
        smooth = self.smooth
        base = smooth(_median(r, 31, 25), 0.030)
        fine = r - smooth(r, 0.012)
        kept = np.clip(ramp(1.030, 1.045, self.ys)[:, None] + self._front(), 0, 1)  # the flaps, the buttons, the bound edge in front: everything else that stood on it was a dent
        flap = np.clip(r - base, -0.004, 0.022) * ramp(1.030, 1.045, self.ys)[:, None]
        self.base = base
        self.relief = flap * 0.9 + np.clip(fine, -0.004, 0.006) * kept * (1 - ramp(1.030, 1.045, self.ys)[:, None])

    def smooth(self, f, metres):
        return gaussian_filter(f, (metres / ((self.hi - self.lo) / self.ny), metres / (0.23 * 2 * np.pi / self.nx)), mode=('nearest', 'wrap'))

    def _front(self):
        """Near the left cloth's bound edge: 1 on the strip a couple of centimetres broad inside it."""
        d = self.th[None, :] - edge_at(self.ys)[:, None]
        return ramp(-0.03, -0.005, d) * ramp(0.16, 0.10, d) * 0.8

    def _hem(self, hole, r):
        low = np.array([self.ys[np.flatnonzero(~hole[:, i])[-1]] if (~hole[:, i]).any() else np.nan for i in range(self.nx)])
        low = np.where((low < 0.425) | (low > 0.52), np.nan, low)
        ok = ~np.isnan(low)
        low = np.interp(np.arange(self.nx), np.flatnonzero(ok), low[ok])
        low = self.low = gaussian_filter1d(median_filter(low, 61, mode='wrap'), 26, mode='wrap')  # (the source's own)
        return 0.462 + 0.35 * (low - 0.462)  # (his tailor cut it level; the source's hem dips a hand's breadth in front)

    def _hung(self, f):
        """Below the hem a column goes on as it was at the hem."""
        f = f.copy()
        for i in range(self.nx):
            ok = np.flatnonzero(~np.isnan(f[:, i]))
            if len(ok):
                f[ok[-1] + 1:, i] = np.median(f[ok[-6:], i])
        return f

    def _filled(self, f):
        f = f.copy()
        x = np.arange(self.nx)
        for j in range(self.ny):
            ok = ~np.isnan(f[j])
            if ok.sum() > 40:
                f[j] = np.interp(x, x[ok], f[j][ok], period=self.nx)
            else:
                f[j] = f[j - 1]
        return f

    def at(self, field, th, y):
        """`field` at bearings and heights, bilinear, right round."""
        u = (np.asarray(th) + np.pi) / (2 * np.pi) * self.nx - 0.5
        v = np.clip((self.hi - np.asarray(y)) / (self.hi - self.lo) * self.ny - 0.5, 0, self.ny - 1.001)
        i, j = np.floor(u).astype(int), v.astype(int)
        a, b = u - i, v - j
        if field.ndim == 3:
            a, b = a[..., None], b[..., None]
        w = lambda jj, ii: field[jj, ii % self.nx]
        return w(j, i) * (1 - a) * (1 - b) + w(j, i + 1) * a * (1 - b) + w(j + 1, i) * (1 - a) * b + w(j + 1, i + 1) * a * b


def _median(f, rows, cols):
    """A median that runs on round the figure and stops at the top and the hem."""
    n = cols
    return median_filter(np.concatenate([f[:, -n:], f, f[:, :n]], 1), (rows, cols), mode='nearest')[:, n:-n]


def edge_at(y):
    """The bearing of the left cloth's front edge at a height: it falls a little toward the middle."""
    return np.interp(y, (0.44, 0.62, 0.80, 1.17), (-0.300, -0.355, EDGE - 0.012, EDGE - 0.045))


def flutes(th, y):
    """The folds a heavy skirt falls into: nothing at the hips, deepest at the hem."""
    fall = ramp(1.0, 0.46, y) ** 1.25
    quiet = 1 - 0.65 * np.exp(-((np.asarray(th) - 0.05) / 0.45) ** 2)  # flatter where the two cloths lie over one another in front
    return fall * quiet * sum(a * np.cos(k * th + p) for k, p, a in FLUTES)


class Cloth:
    """One of the two: its bearings row by row, and from them its outside, its lining and the edge that binds them."""

    def __init__(self, side, un, cols=53, rows=33):
        self.side, self.un = side, un
        s = np.linspace(0, 1, cols)
        self.v = np.linspace(0, 1, rows)
        th = np.zeros((rows, cols))
        y = np.zeros((rows, cols))
        for j, v in enumerate(self.v):
            guess = TOP + (0.462 - TOP) * v
            if side == 'L':
                a, b = edge_at(guess), np.pi + LAP * ramp(VENT + 0.02, VENT - 0.10, guess) + 0.012
            else:
                a, b = -np.pi, UNDER
            th[j] = a + (b - a) * s
            hem = un.at(np.repeat(un.hem[None, :], un.ny, 0), th[j], np.full(cols, 0.5))
            y[j] = TOP + (hem - TOP) * v
        self.th, self.y, self.s = th, y, np.repeat(s[None, :], rows, 0)
        self.rows, self.cols = rows, cols

    def radius(self, th, y, detail=1.0):
        un = self.un
        r = un.at(un.base, th, y) + flutes(th, y) + detail * un.at(un.relief, th, y)
        r = r - 0.014 * ramp(BELT - 0.012, BELT + 0.004, y)  # in behind the belt
        if self.side == 'R':
            r = r - 0.011 * ramp(edge_at(y) - 0.10, edge_at(y) - 0.01, th)  # under the left cloth
            r = r + 0.0035 * ramp(-np.pi + 0.16, -np.pi + 0.05, th) * ramp(1.10, 1.0, y)  # the back's lap stands a little proud
        else:
            r = r - 0.007 * ramp(np.pi - 0.05, np.pi + 0.01, th) * ramp(1.10, 1.0, y)
        return r

    def point(self, th, y, detail=1.0, inset=0.0):
        r = self.radius(th, y, detail) - inset
        return np.stack([np.sin(th) * r + MID[0], y, np.cos(th) * r + MID[2]], -1)

    def outside(self, step=1):
        """(points, triangles, (bearing, height) of each point, page corner of each point in metres): every `step`th row and column of the finest, whose
        page corners a coarser level keeps."""
        P = self.point(self.th, self.y, 0.85)
        return self._sheet(P, self._page(P), step, False)

    def lining(self, step=2):
        P = self.point(self.th, self.y, 0.0, THICK + 0.001)
        return self._sheet(P, self._page(P), step, True)

    def _sheet(self, P, page, step, turn):
        at = np.ix_(np.arange(0, self.rows, step), np.arange(0, self.cols, step))
        P, page, own = P[at], page.reshape(self.rows, self.cols, 2)[at], np.stack([self.th, self.y], -1)[at]
        return P.reshape(-1, 3), K.sheet(*P.shape[:2], turn=turn), own.reshape(-1, 2), page.reshape(-1, 2)

    def binding(self, step=2):
        """The cloth's thickness round its free edges: down the front, along the hem, up the back."""
        r, c = self.rows - 1, self.cols - 1
        way = [(j, 0) for j in range(0, r)] + [(r, i) for i in range(0, c)] + [(j, c) for j in range(r, -1, -1)]
        th, y = np.array([self.th[k] for k in way]), np.array([self.y[k] for k in way])
        out, inn = self.point(th, y, 0.85), self.point(th, y, 0.0, THICK + 0.001)
        P = np.concatenate([out, inn])
        n = len(way)
        a = np.arange(n - 1)
        T = np.concatenate([np.stack([a, a + n, a + 1], 1), np.stack([a + 1, a + n, a + n + 1], 1)])
        along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))]
        page = np.concatenate([np.stack([along, np.zeros(n)], 1), np.stack([along, np.full(n, THICK)], 1)])
        return P, T, np.stack([np.r_[th, th], np.r_[y, y]], -1), page

    @staticmethod
    def _page(P):
        """A point's place on the page, in metres: along the row, down the column (the rows' own lengths kept about the middle column)."""
        along = np.concatenate([np.zeros((len(P), 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), axis=1)], 1)
        along -= along[:, [P.shape[1] // 2]]
        down = np.concatenate([np.zeros((1, P.shape[1])), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), axis=0)], 0)
        return np.stack([along, -down], -1).reshape(-1, 2)


def shares(side, th, y):
    """How a point of the cloth hangs on the columns: [(column, level, weight)...] as an array (points, 7 columns, 4 lengths): the two columns beside it, and
    where two lengths meet, both. A length turns at its upper end, so a point low on one is wholly its own and near the next joint is shared."""
    knots = np.array(NODES[side])
    th = np.clip(th, knots[0], knots[-1])
    c = np.clip(np.searchsorted(knots, th, side='right') - 1, 0, len(knots) - 2)
    f = (th - knots[c]) / (knots[c + 1] - knots[c])
    f = f * f * (3 - 2 * f) * 0.35 + f * 0.65
    lev = np.array(LEVELS)
    n = len(lev) - 1
    s = np.clip((lev[0] - y) / (lev[0] - lev[-1]) * n, 0, n - 1e-6)
    k = s.astype(int)
    u = s - k
    W = np.zeros((len(th), len(knots), n))
    here = np.ones(len(th))
    rows = np.arange(len(th))
    lowb, highb = 0.5 * ramp(0.38, 0.0, u) * (k > 0), 0.5 * ramp(0.62, 1.0, u) * (k < n - 1)
    here = 1 - lowb - highb
    for cc, wc in ((c, 1 - f), (c + 1, f)):
        np.add.at(W, (rows, cc, k), wc * here)
        np.add.at(W, (rows, cc, np.maximum(k - 1, 0)), wc * lowb)
        np.add.at(W, (rows, cc, np.minimum(k + 1, n - 1)), wc * highb)
    return W


def nodes(un):
    """Where the columns' joints hang at rest: side -> (7 columns, 5 levels, 3)."""
    out = {}
    for side in 'LR':
        cloth = Cloth(side, un, 8, 8)
        th = np.array(NODES[side])
        out[side] = np.stack([cloth.point(th, np.full(len(th), y), 0.0, THICK * 0.5) for y in LEVELS], 1)
    return out
