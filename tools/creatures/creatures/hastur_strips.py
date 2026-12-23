"""
Hastur's tatters (docs/creature_models/hastur.md, Phase 18c: "the scalloped tatters of the King in Yellow must hide Yhtill forever"): bands out of the one
torn panel Tripo AI made, each with that panel's own ragged edge, creases and torn tails, drawn out long, its two edges scalloped, and
laid down the strand it rides (hastur_rig.py). Four cuts of the long ones and two of the short, each laid several times; and from the same
panel the torn curtains within the mantle, and the light at the end of them.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import hastur_cloth as cloth
import hastur_cut as cut
import hastur_rig as rig_
from hastur_cut import smooth, unit

CUTS = {  # the band of the panel each is cut from (its two sides, one high), and whether its foot is torn in two
    's0': (-0.235, -0.015, True), 's1': (0.000, 0.215, True), 's2': (-0.120, 0.090, True), 's3': (0.055, 0.240, False),
    't0': (-0.225, -0.040, False), 't1': (0.030, 0.225, False),
    'in': (-0.230, 0.020, True), 'light': (-0.100, 0.110, True),
}
ROWS = {'s': 30, 't': 12, 'in': 14, 'light': 10}
ACROSS = {'s': (-1.0, -0.48, 0.0, 0.48, 1.0), 't': (-1.0, -0.33, 0.33, 1.0), 'in': (-1.0, -0.33, 0.33, 1.0), 'light': (-1.0, 0.0, 1.0)}
WIDE = {'s': ((0.0, 0.11), (1.0, 0.16), (4.0, 0.25), (6.5, 0.33), (8.5, 0.28)), 't': ((0.0, 0.15), (1.0, 0.22), (3.0, 0.27))}  # half its breadth, by how far down it is
SCALLOP = (0.80, 1.05, 1.02)  # its edge in and out, a row at a time
FORK = 0.70  # how far down a foot torn in two begins to part
SHORTER = (1.0, 0.78, 0.92, 0.70, 0.86, 0.97, 0.74, 0.90, 0.80, 1.0)  # how much of its length each of the short ones has left
RELIEF = 3.4  # how deep its creases are drawn
ORDER = {'s': (0, 2, 1, 3, 0, 1, 2, 3, 0, 2, 1, 3, 0, 1), 't': (0, 1, 0, 1, 0, 1, 0, 1, 0, 1)}  # which cut each strand is


@lru_cache(maxsize=1)
def panel():
    """The panel's near face as a sheet: its outline (left and right by height, foot by breadth), how its creases stand, its colours."""
    from scipy.interpolate import NearestNDInterpolator
    P, N, C = cut.piece('strip')[:3]
    on = N[:, 2] > 0.25
    p, c = P[on], C[on]
    ys = np.linspace(0.0, 1.0, 101)
    left, right = np.zeros(101), np.zeros(101)
    for i, y in enumerate(ys):
        x = p[np.abs(p[:, 1] - np.clip(y, 0.012, 0.988)) < 0.012, 0]
        left[i], right[i] = np.quantile(x, 0.004), np.quantile(x, 0.996)
    xs = np.linspace(-0.24, 0.24, 97)
    foot = np.array([p[np.abs(p[:, 0] - x) < 0.006, 1].min() if (np.abs(p[:, 0] - x) < 0.006).any() else 0.1 for x in xs])
    level = NearestNDInterpolator(p[:, :2], p[:, 2])
    return {'ys': ys, 'left': left, 'right': right, 'xs': xs, 'foot': foot, 'z': level, 'p': p, 'c': c}


def on_panel(kind, v, w):
    """Where on the panel a band's points are, `v` 0 at its head to 1 at its foot, `w` -1 to 1 across: (x, y, how its edge runs there)."""
    d = panel()
    x0, x1, _ = CUTS[kind]
    mid = 0.5 * (x0 + x1)
    x = mid + 0.5 * (x1 - x0) * w
    foot = np.interp(x, d['xs'], d['foot'])
    y = 0.985 - v * (0.985 - np.clip(foot, 0.0, 0.32))
    l, r = np.interp(y, d['ys'], d['left']), np.interp(y, d['ys'], d['right'])
    edge = np.where(w < 0, (mid - np.maximum(l, x0)) / (mid - x0), (np.minimum(r, x1) - mid) / (x1 - mid))
    return np.clip(x, l + 0.002, r - 0.002), y, np.clip(edge, 0.55, 1.0)


def _grid(stem, rows, forked):
    """The numbers of a band's points and its triangles: (v, w, which side of the tear, triangles)."""
    w = np.asarray(ACROSS[stem], float)
    n = len(w)
    mid = n // 2 if n % 2 else None
    split = int(round(rows * FORK)) if forked and mid is not None else rows + 1
    at, v, ws, tail = {}, [], [], []
    for r in range(rows + 1):
        for k in range(n):
            two = (-1, 1) if (k == mid and r > split) else (0,)
            for side in two:
                at[r, k, side] = len(v)
                v.append(r / rows)
                ws.append(w[k])
                tail.append(side)
    tris = []
    for r in range(rows):
        for k in range(n - 1):
            side = -1 if mid is not None and k < mid else 1
            get = lambda rr, kk: at.get((rr, kk, side), at.get((rr, kk, 0)))  # noqa: B023,E731
            a, b, c, d = get(r, k), get(r, k + 1), get(r + 1, k), get(r + 1, k + 1)
            tris += [(a, b, c), (b, d, c)] if (r + k) % 2 else [(a, d, c), (a, b, d)]
    return np.array(v), np.array(ws), np.array(tail), np.array(tris)


def band(kind, rows=None):
    """A band in its own flat frame: (how far across in half breadths, how far down 0 to 1, how it stands off, its place on the panel and in the band, triangles)."""
    stem = kind.rstrip('0123456789')
    rows = rows or ROWS[stem]
    v, w, tail, tris = _grid(stem, rows, CUTS[kind][2])
    x, y, edge = on_panel(kind, v, w)
    rim = np.abs(w) > 0.99
    k = np.round(v * ROWS[stem]).astype(int)
    out = w * np.where(rim, edge, 0.5 + 0.5 * edge)
    out = np.where(rim, out * np.asarray(SCALLOP)[(k + (w > 0)) % 3], out)
    apart = smooth(FORK, 1.0, v)
    out = out + tail * 0.17 * apart
    z = (panel()['z'](x, y) - np.median(panel()['p'][:, 2])) * RELIEF
    low = 1.0 - 0.10 * apart * np.where(tail < 0, 1.0, 0.0) * (w > -0.6) - 0.06 * apart * (np.abs(w) > 0.9)  # (no two tails end together)
    return out, v * low, np.clip(z, -0.07, 0.07), np.stack([x, y, v, w], 1), tris


def along(joints, outs, s):
    """Where a strand at rest is `s` metres down it: points, and its frame there."""
    l = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(joints, axis=0), axis=1))])
    from scipy.interpolate import PchipInterpolator
    f = PchipInterpolator(l, joints, axis=0, extrapolate=True)
    d = unit(f.derivative()(s))
    mid = 0.5 * (l[1:] + l[:-1])
    r = unit(np.stack([np.interp(s, mid, outs[:, c]) for c in range(3)], -1))
    return f(s), cloth.frames(d, r)


def shares(kind, i, s, lengths):
    """What carries a strand's points `s` metres down it."""
    l = np.concatenate([[0.0], np.cumsum(lengths)])
    n = len(lengths)
    j = np.clip(np.searchsorted(l, s, side='right') - 1, 0, n - 1)
    t = (s - l[j]) / np.asarray(lengths)[j]
    before = np.where(j > 0, 0.5 * smooth(0.50, 0.0, t), 0.0)
    after = np.where(j < n - 1, 0.5 * smooth(0.50, 1.0, t), 0.0)
    out = {}
    for b in range(n):
        own = np.where(j == b, 1.0 - before - after, 0.0) + np.where(j == b + 1, before, 0.0) + np.where(j == b - 1, after, 0.0)
        if own.any():
            out[rig_.NAMES[kind][i][b]] = own
    return out


def laid(kind, i, rows=None):
    """A tatter where it hangs at rest: points, triangles, its places on the panel, what carries it."""
    lengths = {k: b for k, _, b in rig_.STRANDS}[kind]
    joints, outs = rig_.rest_joints(kind)
    out, v, z, raw, tris = band(f'{kind}{ORDER[kind][i]}', rows)
    s = v * sum(lengths) * (SHORTER[i] if kind == 't' else 1.0)
    at, f = along(joints[i], outs[i], s)
    wide = np.interp(s, *np.asarray(WIDE[kind], float).T)
    p = at + f[:, :, 0] * (out * wide)[:, None] + f[:, :, 2] * z[:, None]
    p[:, 1] = np.maximum(p[:, 1], 0.03)
    return p, tris, raw, shares(kind, i, s, lengths)


CURTAINS = (  # the way down within the mantle: each pair's depth, the height of its head and foot, how near the middle its edge is, how far out it goes
    ('in0', 0.50, 4.95, 0.16, 0.36, 0.86), ('in1', 0.18, 4.62, 0.52, 0.25, 0.80), ('in1', -0.06, 4.20, 0.95, 0.15, 0.62),
)
LIGHT = (0.50, 4.45, 0.12, -0.14)  # half the breadth of the light at the end, its head and foot, how deep it is: it stands behind all of the opening


def curtain(k, s, rows=None):
    """One of the torn curtains the mantle opens on: points, triangles, its places on the panel, what carries it."""
    bone, deep, head, foot, near, far = CURTAINS[k]
    out, v, z, raw, tris = band('in', rows)
    x = 0.5 * (near + far) + 0.5 * (far - near) * out
    bow = 0.16 * (x / far) ** 2  # (it hangs round, its far edge the nearer)
    p = np.stack([x, head + (foot - head) * v, deep + bow + 0.8 * z], 1)
    if s == 'R':
        p, tris = p * [-1.0, 1.0, 1.0], tris[:, ::-1]
    return p, _facing(p, tris), raw, {bone + s: np.ones(len(p))}


def light(rows=None):
    half, head, foot, deep = LIGHT
    out, v, z, raw, tris = band('light', rows)
    p = np.stack([half * out * (0.62 + 0.38 * smooth(0.0, 0.22, v)), head + (foot - head) * v, np.full(len(v), deep)], 1)
    return p, _facing(p, tris), raw, {'light': np.ones(len(p))}


def _facing(p, tris):
    """The triangles turned to face ahead of him."""
    v = p[tris]
    turn = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])[:, 2].sum() < 0
    return tris[:, ::-1] if turn else tris
