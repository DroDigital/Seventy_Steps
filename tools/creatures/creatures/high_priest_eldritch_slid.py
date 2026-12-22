"""
The High Priest's robe, slid (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): the figured silk with its two red borders and
its fringed hem, down off what wore it and lying about its haunches. The cloth is the robed body's own (high_priest_cloth.py `robe`): its
outer face is read as a sheet, so many turns round and so far up the cloth from the hem's edge (`_sheet`), and the sheet is laid again
along a slouching line, out under a sagging fold, up and back in over it, three folds high, its length kept so that no figure of it is
squashed; the top of it goes in over the rim and down inside, closed all round. Two layings of the one sheet:

  `slip`  as it lies on the frame the robe goes from the first body to this one (high_priest_change.ROBE, HEAP): Tripo's own robe under
          half a metre, what was above it gathered in two folds;
  `rest`  as it lies for the fight: lower before, where the breast leans out over it, higher behind, its folds caught up here and there
          (GATHERS) and hanging between.

The model is built at `rest`; a morph (`risen`) carries it to `slip`. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_cloth as cloth  # noqa: E402
import tripo  # noqa: E402
from region_skin import smooth  # noqa: E402

MIDDLE = np.array([0.03, 0.0, -0.05])  # of the ring it makes
TURNS = 420  # columns round it
RISE = 0.005  # the rows it is read by, up the cloth as made
STEP = 0.0075  # the rows it is laid by, along the cloth
LONG = 0.94  # how much of the cloth is laid, from the hem's edge
TOPMOST = 0.93  # above this the sleeves had cut into it: torn strips, left out
TUCK = 11  # rows over the rim and down inside
FOLDS = 10  # bones round it, each a fold and its hem

LAID = {  # before -> behind: where the folds begin, where they end; how many; how far in the rim lies; how deep they hang between two gathers
    'slip': {'from': (0.47, 0.50), 'to': (0.56, 0.68), 'folds': 2, 'rim': 0.49, 'sway': 0.012, 'hang': 0.018},
    'rest': {'from': (0.09, 0.12), 'to': (0.38, 0.50), 'folds': 2.6, 'rim': 0.485, 'sway': 0.026, 'hang': 0.062},
}
GATHERS = (14.0, 71.0, 128.0, 196.0, 248.0, 311.0)  # degrees round it where the silk is caught up: between two of them a fold hangs
ASTRAY = (0.0, 27.0, -16.0, 9.0)  # how far each fold's own gathers stand from those
_KEPT = {}


def _turns():
    return 2 * np.pi * np.arange(TURNS) / TURNS


def _ring_blur(a, over, up=0.0):
    from scipy import ndimage
    return ndimage.gaussian_filter1d(ndimage.gaussian_filter1d(a, over, axis=0, mode='wrap'), up, axis=1, mode='nearest') if up else \
        ndimage.gaussian_filter1d(a, over, axis=0, mode='wrap')


def _sheet():
    """The robe's outer face as made, by turn and by length up the cloth: how far out, how high, and where its colour lies."""
    if 'sheet' in _KEPT:
        return _KEPT['sheet']
    from scipy import ndimage
    p, _, _ = cloth.piece('robe')
    q = p - MIDDLE
    r = np.hypot(q[:, 0], q[:, 2])
    turn = np.arctan2(q[:, 0], q[:, 2]) % (2 * np.pi)
    rows = int(TOPMOST / RISE)
    i, j = np.round(turn / (2 * np.pi) * TURNS).astype(int) % TURNS, np.floor(p[:, 1] / RISE).astype(int)
    on = (j < rows) & (r > 0.33) & ~((p[:, 1] < 0.03) & (r < 0.5))
    out = np.zeros((TURNS, rows))
    np.maximum.at(out, (i[on], j[on]), r[on])
    have = out > 0
    full = out.copy()
    near = ndimage.distance_transform_edt(np.concatenate([~have] * 3), return_indices=True)[1][:, TURNS:2 * TURNS]
    full = np.concatenate([out] * 3)[near[0], near[1]]
    calm = _ring_blur(full, 7, 7)
    full = calm + np.clip(full - calm, -0.06, 0.08)
    full = ndimage.median_filter(np.concatenate([full] * 3), (3, 3))[TURNS:2 * TURNS]
    full = _ring_blur(full, 0.6, 0.8)
    y = (np.arange(rows) + 0.5) * RISE
    foot = np.array([np.flatnonzero(h & (o > 0.45))[:1].sum() for h, o in zip(have, out)])
    foot = np.round(ndimage.gaussian_filter1d(ndimage.median_filter(foot.astype(float), 9, mode='wrap'), 2, mode='wrap')).astype(int)
    top = np.array([rows - 1 - np.argmax(h[::-1]) for h in have])
    top = np.minimum(ndimage.minimum_filter1d(top, 5, mode='wrap'), rows - 1)
    far = np.arange(0.0, LONG + STEP / 2, STEP)
    R, Y, C = np.zeros((TURNS, len(far))), np.zeros((TURNS, len(far))), np.zeros((TURNS, len(far)))
    for t in range(TURNS):
        a = foot[t]
        rr, yy = full[t, a:], y[a:]
        s = np.r_[0.0, np.cumsum(np.hypot(np.diff(rr), np.diff(yy)))]
        s = np.r_[s, s[-1] + 1.0]
        rr, yy = np.r_[rr, rr[-1]], np.r_[yy, yy[-1] + 1.0]
        R[t], Y[t] = np.interp(far, s, rr), np.interp(far, s, yy)
        edge = y[top[t]] - 0.02
        C[t] = np.where(Y[t] > edge, np.maximum(2 * edge - Y[t], 0.3), Y[t])  # (past its torn edge: the cloth below it, turned over)
    _KEPT['sheet'] = (far, R, Y, C)
    return _KEPT['sheet']


def _hang(a, fold):
    """How far down between its gathers a fold hangs at each turn: 0 where it is caught up, 1 midway."""
    at = np.radians(np.asarray(GATHERS) + ASTRAY[fold % len(ASTRAY)])
    b = (a[:, None] - at) % (2 * np.pi)
    after = b.min(1)
    gap = after + ((at - a[:, None]) % (2 * np.pi)).min(1)
    t = after / np.maximum(gap, 1e-6)
    return 4 * t * (1 - t)


def _slouch(w, base, k, rise, deep, wide, hang):
    """The line of a slouched cloth, w from 0 to 1 along it: out from `base` to the rim, up by `rise`, in sagging folds, each as wide and
    as low as it hangs there."""
    n = k['folds']
    round_it = 2 * np.pi * n * w
    out = base + (k['rim'] - base) * w ** 1.2 + wide * (1.0 - 0.3 * w) * (0.5 + 0.8 * hang) * (1.0 - np.cos(round_it)) / 2
    return out, rise * w - deep * np.sin(round_it) - k['hang'] * (hang - 0.35) * np.sin(np.pi * np.clip(w * 1.15, 0.0, 1.0)) ** 1.3


def laid(how):
    """The sheet laid down: (TURNS, rows, 3), its last TUCK rows over the rim and down inside."""
    if how in _KEPT:
        return _KEPT[how]
    far, R, Y, _ = _sheet()
    k = LAID[how]
    a = _turns()
    behind = (1.0 - np.cos(a)) / 2
    start = k['from'][0] + (k['from'][1] - k['from'][0]) * behind
    end = k['to'][0] + (k['to'][1] - k['to'][0]) * behind
    end = end + k['sway'] * (np.sin(3 * a + 1.0) + 0.6 * np.sin(5 * a + 2.3))
    calm = _ring_blur(R, 9, 12)
    first = np.array([int(np.argmax(Y[t] >= start[t])) for t in range(TURNS)])
    first = np.maximum(first, 3)
    length = (far[-1] - far[first]) * (0.86 + 0.07 * np.sin(2 * a + 0.5) + 0.06 * np.sin(5 * a + 1.7))
    at = np.arange(TURNS)
    base = _ring_blur(calm[at, first][:, None], 3)[:, 0]
    y0 = Y[at, first]
    rise = np.maximum(end - y0, 0.05)
    n = k['folds']
    deep = np.minimum(0.85 * rise / (4 * n), 0.032)[:, None]
    w = np.linspace(0.0, 1.0, 241)[None, :]
    bent = w + (0.07 * np.sin(2 * a + 0.9)[:, None] * np.sin(np.pi * w) + 0.035 * np.sin(5 * a + 2.1)[:, None] * np.sin(2 * np.pi * w)) * 1.5 / n
    each = np.stack([_hang(a, f) for f in range(int(np.ceil(n)) + 1)], 1)
    part = np.clip(bent * n - 0.5, 0.0, each.shape[1] - 1.001)
    lower = np.floor(part).astype(int)
    over = smooth(0.0, 1.0, part - lower)
    hang = np.take_along_axis(each, lower, 1) * (1 - over) + np.take_along_axis(each, lower + 1, 1) * over
    lo, hi = np.zeros(TURNS), np.full(TURNS, 0.45)
    for _ in range(26):  # (as wide a fold as takes up the cloth there is)
        mid = (lo + hi) / 2
        ro, yo = _slouch(bent, base[:, None], k, rise[:, None], deep, mid[:, None], hang)
        got = np.hypot(np.diff(ro, axis=1), np.diff(yo, axis=1)).sum(1)
        lo, hi = np.where(got < length, mid, lo), np.where(got < length, hi, mid)
    lo = _ring_blur(np.minimum(lo, 0.26)[:, None], 3)
    ro, yo = _slouch(bent, base[:, None], k, rise[:, None], deep, lo, hang)
    s = np.concatenate([np.zeros((TURNS, 1)), np.cumsum(np.hypot(np.diff(ro, axis=1), np.diff(yo, axis=1)), 1)], 1)
    rows = len(far)
    out_r, out_y = R.copy(), Y.copy()
    ripple = np.clip(R - calm, -0.05, 0.05)
    for t in range(TURNS):
        u = (far[first[t]:] - far[first[t]]) / (far[-1] - far[first[t]]) * s[t, -1]
        up = (far[first[t]:] - far[first[t]]) / (far[-1] - far[first[t]])
        own = R[t, first[t]] - base[t]
        out_r[t, first[t]:] = np.interp(u, s[t], ro[t]) + ripple[t, first[t]:] * 0.75 * smooth(0.0, 0.06, up) * smooth(1.0, 0.8,
                up) + own * smooth(0.12, 0.0, up)
        out_y[t, first[t]:] = y0[t] + np.interp(u, s[t], yo[t])
    sin, cos = np.sin(a)[:, None], np.cos(a)[:, None]
    rim_r, rim_y = out_r[:, -1:], out_y[:, -1:]
    inner = np.array([(-0.012, -0.012), (-0.02, -0.04), (-0.03, -0.08), (-0.04, -0.13)])
    tuck_r = [rim_r + d[0] for d in inner]
    tuck_y = [rim_y + d[1] for d in inner]
    last_r, last_y = tuck_r[-1], tuck_y[-1]
    for f in np.linspace(0, 1, TUCK - len(inner) + 1)[1:]:
        tuck_r.append(last_r * np.cos(f * np.pi / 2))
        tuck_y.append(last_y + (0.035 - last_y) * np.sin(f * np.pi / 2))
    out_r, out_y = np.concatenate([out_r, *tuck_r], 1), np.concatenate([np.maximum(out_y, 0.004), *tuck_y], 1)
    assert out_r.shape[1] == rows + TUCK
    _KEPT[how] = np.stack([out_r * sin, out_y, out_r * cos], -1) + MIDDLE
    return _KEPT[how]


def mesh():
    """The robe at rest, dense: points (its sheet's, turn by turn), triangles, wound outward."""
    X = laid('rest')
    m, n = X.shape[:2]
    i, j = np.meshgrid(np.arange(m), np.arange(n - 1), indexing='ij')
    a, b = i * n + j, ((i + 1) % m) * n + j
    t = np.concatenate([np.stack([a, b, a + 1], -1).reshape(-1, 3), np.stack([b, b + 1, a + 1], -1).reshape(-1, 3)])
    return X.reshape(-1, 3), t


class _Sheet:
    """Where a point of the robe at rest lies on the sheet: which turn, which row, with their parts."""

    def __init__(self):
        from scipy.spatial import cKDTree
        self.X = laid('rest')
        self.m, self.n = self.X.shape[:2]
        self.tree = cKDTree(self.X.reshape(-1, 3))

    def at(self, p):
        i = self.tree.query(p)[1]
        t, r = i // self.n, i % self.n
        here = self.X[t, r]
        du = (self.X[(t + 1) % self.m, r] - self.X[(t - 1) % self.m, r]) / 2
        up, down = np.minimum(r + 1, self.n - 1), np.maximum(r - 1, 0)
        dv = (self.X[t, up] - self.X[t, down]) / np.maximum(up - down, 1)[:, None]
        d = p - here
        a, b, c = (du * du).sum(1), (du * dv).sum(1), (dv * dv).sum(1)
        x, y = (d * du).sum(1), (d * dv).sum(1)
        det = np.maximum(a * c - b * b, 1e-14)
        return t, r, np.clip((c * x - b * y) / det, -0.7, 0.7), np.clip((a * y - b * x) / det, -0.7, 0.7)

    def read(self, grid, p):
        """A value laid on the sheet (turns, rows, k), read at points of the robe at rest."""
        t, r, u, v = self.at(p)
        v = np.clip(r + v, 0, self.n - 1)
        t0 = np.floor(t + u).astype(int)
        fu = (t + u - t0)[:, None]
        r0 = np.minimum(np.floor(v).astype(int), self.n - 2)
        fv = (v - r0)[:, None]
        g = lambda a, b: grid[a % self.m, b]  # noqa: E731
        return (g(t0, r0) * (1 - fu) + g(t0 + 1, r0) * fu) * (1 - fv) + (g(t0, r0 + 1) * (1 - fu) + g(t0 + 1, r0 + 1) * fu) * fv


def sheet():
    if 'read' not in _KEPT:
        _KEPT['read'] = _Sheet()
    return _KEPT['read']


def risen(p):
    """How far each point of the robe at rest goes to lie as it does on the frame it changes bodies (the morph `risen`)."""
    return sheet().read(laid('slip') - laid('rest'), np.asarray(p, float))


def _silk():
    """The robe's own triangles, as made: what its colour is read from."""
    if 'silk' not in _KEPT:
        p, t, uv = cloth.piece('robe')
        b = object.__new__(tripo.Body)
        b.P, b.T, b.UV, b.tex, b.k, b.names = p, t, uv, cloth.made().tex, cloth.made().k, []
        b._tree = b._tris = None
        _KEPT['silk'] = b
    return _KEPT['silk']


def colour(p):
    """Tripo's colour at points of the robe at rest, and how far each has gone in over the rim (1: down inside, in the dark)."""
    _, R, Y, C = _sheet()
    a = _turns()[:, None]
    made = np.stack([R * np.sin(a), C, R * np.cos(a)], -1) + MIDDLE
    made = np.concatenate([made] + [made[:, -1:]] * TUCK, 1)
    p = np.asarray(p, float).reshape(-1, 3)
    row = np.broadcast_to(np.arange(made.shape[1])[None, :, None], (*made.shape[:2], 1)).astype(float)
    inside = np.clip((sheet().read(row, p)[:, 0] - R.shape[1] + 2) / 4.0, 0.0, 1.0)
    return _silk().colour(sheet().read(made, p)), inside


def bones(under='root'):
    """(name, parent, head, tail) of the robe's bones: its own, and round it FOLDS folds, each with its hem."""
    out = [('robe', under, (MIDDLE[0], 0.10, MIDDLE[2]), (MIDDLE[0], 0.24, MIDDLE[2]))]
    X = laid('rest')
    for k in range(FOLDS):
        a = 2 * np.pi * k / FOLDS
        col = X[int(round(TURNS * k / FOLDS)) % TURNS]
        way = np.array([np.sin(a), 0.0, np.cos(a)])
        far = float(((col - MIDDLE) @ way).max())
        fold, hem = MIDDLE + way * (far - 0.08) + [0.0, 0.24, 0.0], MIDDLE + way * (far - 0.03) + [0.0, 0.05, 0.0]
        out.append((f'fold{k}', 'robe', tuple(np.round(fold, 4)), tuple(np.round(fold + way * 0.08, 4))))
        out.append((f'hem{k}', f'fold{k}', tuple(np.round(hem, 4)), tuple(np.round(hem + way * 0.07, 4))))
    return out


NAMES = ('robe', *(f'{part}{k}' for k in range(FOLDS) for part in ('fold', 'hem')))


def shares(p):
    """How much each of NAMES holds of each point of the robe at rest, (N, len(NAMES))."""
    p = np.asarray(p, float).reshape(-1, 3)
    q = p - MIDDLE
    turn = (np.arctan2(q[:, 0], q[:, 2]) % (2 * np.pi)) / (2 * np.pi) * FOLDS
    k = np.floor(turn).astype(int)
    f = smooth(0.0, 1.0, turn - k)
    low = smooth(0.17, 0.05, p[:, 1])
    middle = smooth(0.42, 0.24, np.hypot(q[:, 0], q[:, 2]))
    w = np.zeros((len(p), len(NAMES)))
    at = np.arange(len(p))
    w[:, 0] = middle
    for side, share in ((k % FOLDS, 1.0 - f), ((k + 1) % FOLDS, f)):
        w[at, 1 + 2 * side] += share * (1.0 - low) * (1.0 - middle)
        w[at, 2 + 2 * side] += share * low * (1.0 - middle)
    return w
