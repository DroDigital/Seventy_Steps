"""
The star-spawn's skin on its bones (docs/creature_models/star_spawn.md): which bone holds each point of the flesh star_spawn_flesh.py
makes, the ten feelers that hang about its beak, and its pieces made by hand: the two balls of its eyes, their upper lids and the beak.

An arm's skin rides three bones at a time (a quadratic B-spline of its joints), so that it bends as a hose does and shows no joint; it is
shared with the body where it grows from it. The body's own is told by place: the knot the arms grow from, the head carried low in front,
the mantle thrown up and back behind it, the two openings of the siphon.
"""

from __future__ import annotations

import numpy as np

import one_skin
import star_spawn_arms as arms
import star_spawn_flesh as flesh
from region_skin import smooth

# --- the body's bones, from the download's own size ---

G = flesh.grown
KNOT = (0.0, 1.50, 0.10)
HEAD = (tuple(G((0.0125, 0.47, 0.07))), tuple(G((0.0125, 0.80, 0.20))))
MANTLE = tuple(tuple(G(q)) for q in ((0.0125, 0.52, -0.03), (0.0125, 0.68, -0.14), (0.0125, 0.78, -0.29), (0.0125, 0.81, -0.46)))
SIPHON = {'L': tuple(G((0.2125, 0.483, 0.04))), 'R': tuple(G((-0.1875, 0.483, 0.04)))}
LOOK = {'L': (38.0, -4.0), 'R': (-38.0, -4.0)}  # each eye's way as made: degrees out from ahead (to its left), and up
BEAK = {'U': ((0.0, 1.60, 0.78), (0.0, 1.53, 1.02), (0.0, 1.37, 1.12)), 'L': ((0.0, 1.45, 0.76), (0.0, 1.36, 0.95), (0.0, 1.39, 1.06))}


def looks(s):
    """The way an eye looks as it was made."""
    out, up = np.radians(LOOK[s])
    return np.array([np.sin(out) * np.cos(up), np.sin(up), np.cos(out) * np.cos(up)])


# --- the feelers ---

FEELERS = 10
LINKS = 3
#            x      y     z    length  girth
_HANG = ((0.062, 1.78, 0.90, 1.05, 0.072), (0.185, 1.76, 0.90, 0.98, 0.067), (0.300, 1.72, 0.85, 0.87, 0.060),
         (0.125, 1.68, 0.76, 0.96, 0.062), (0.250, 1.64, 0.73, 0.84, 0.056))
THIN = (0.66, 1.7)  # a feeler's girth at its end is 1 less the first of its girth at its root, lost by this power of the way along it


def feeler(i):
    """(root, length, girth) of feeler `i`: five a side, its left first."""
    x, y, z, length, r = _HANG[i // 2]
    return np.array([x if i % 2 == 0 else -x, y, z]), length * (1.0 if i % 2 == 0 else 0.94), r


def feeler_line(i):
    """A feeler's joints as made: straight down from under the head, leaning a little ahead and apart."""
    a, length, _ = feeler(i)
    d = np.array([a[0] * 0.25, -1.0, 0.10])
    return a + np.linspace(0.0, length, LINKS + 1)[:, None] * d / np.linalg.norm(d)


ROWS = (0.0, 0.24, 0.48, 0.70, 0.88, 1.0)  # where along it a feeler has its rings, the last its tip


def feelers():
    """Their skins, a tapering four-sided tube each, every ring riding the two links it lies between: [{points, tris, bones, blend}]."""
    out, n = [], 4
    for i in range(FEELERS):
        line, r = feeler_line(i), feeler(i)[2]
        d = line[-1] - line[0]
        length = np.linalg.norm(d)
        d /= length
        u = np.cross([0.0, 0.0, 1.0], d)
        u /= np.linalg.norm(u)
        a = 2 * np.pi * np.arange(n) / n + 0.5 * i
        ring = np.cos(a)[:, None] * u + np.sin(a)[:, None] * np.cross(d, u)
        P, bones, blend = [], [], []
        for x in ROWS:
            tip = x == 1.0
            P += [line[-1]] if tip else list(line[0] + d * length * x + ring * r * (1.0 - THIN[0] * x ** THIN[1]))
            t = np.clip(x * LINKS - 0.5, 0.0, LINKS - 1.0)
            k = min(int(t), LINKS - 2)
            for _ in range(1 if tip else n):
                bones.append(f'feel{i}_{k if t - k < 0.5 else k + 1}')
                blend.append(((f'feel{i}_{k}', 1.0 - (t - k)), (f'feel{i}_{k + 1}', t - k)) if 0.02 < t - k < 0.98 else [])
        T = []
        for k in range(len(ROWS) - 2):
            for j in range(n):
                p, q = k * n + j, k * n + (j + 1) % n
                T += [(p, q, p + n), (q, q + n, p + n)]
        T += [((len(ROWS) - 2) * n + j, (len(ROWS) - 2) * n + (j + 1) % n, (len(ROWS) - 1) * n) for j in range(n)]
        P, T = np.array(P), np.array(T)
        out_ = P[T].mean(1) - line[0]
        out_ -= np.outer(out_ @ d, d)
        m = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
        back = (m * out_).sum(1) < 0
        T[back] = T[back][:, ::-1]
        out.append({'points': P, 'tris': T, 'bones': bones, 'blend': blend, 'uv': _tube_uv(P, T, n, len(ROWS) - 1, r)})
    return out


def _tube_uv(P, T, n, rows, r):
    """A tube's corners unrolled (metres): `rows` rings of `n` points, then its tip."""
    row, place = np.minimum(T // n, rows), T % n
    last = T == rows * n
    along = np.concatenate([[0.0], np.cumsum([np.linalg.norm(P[(k + 1) * n if k + 1 < rows else rows * n] - P[k * n]) for k in range(rows)])])
    round_ = place.astype(float)
    wrap = (np.where(last, -1, place).max(1) == n - 1) & (np.where(last, n, place).min(1) == 0)  # (across the seam: its first side comes after its last)
    round_[wrap] = np.where(round_[wrap] == 0, n, round_[wrap])
    girth = np.array([np.linalg.norm(P[k * n:(k + 1) * n] - P[k * n:(k + 1) * n].mean(0), axis=1).mean() for k in range(rows)] + [0.0])
    mid = np.where(last, np.nan, round_)
    round_ = np.where(last, np.nanmean(mid, 1, keepdims=True), round_)
    return np.stack([along[row], (round_ - n / 2) / n * 2 * np.pi * np.maximum(girth[row], 0.25 * r)], 2)


# --- the weights ---

ROOTED = (-0.42, 0.24)  # how far into the body an arm's pull is felt, and how far out along it it is wholly the arm's (metres of skin apart)


def trunk_shares(points):
    """The body's own bones' hold on each point (its arms left out): {bone: share}, summing to 1."""
    q = flesh.own(points)
    y, z = q[:, 1], q[:, 2]
    split = 0.02 + (y - 0.75) * 0.3  # (the groove between the head and the mantle leans back as it goes down)
    bag = flesh.globe(q)
    m = smooth(0.055, -0.095, z - split) * smooth(0.37, 0.31, bag) * smooth(0.40, 0.48, y)
    h = (1.0 - m) * smooth(0.43, 0.60, y)
    a, b = np.array([0.0125, 0.50, -0.02]), np.array([0.0125, 0.80, -0.46])
    t = np.clip(((q - a) @ (b - a)) / ((b - a) @ (b - a)), 0.0, 1.0) * 3.0
    out = {'head': h, 'body': 1.0 - m - h, **{f'mantle{k}': np.zeros(len(q)) for k in range(3)}}
    for bone, w in one_skin.basis(t, 3):
        for k in range(3):
            out[f'mantle{k}'] += np.where(bone == k, w, 0.0) * m
    for s in 'LR':
        c = smooth(0.075, 0.03, np.linalg.norm(q - flesh.own(SIPHON[s]), axis=1))
        for k in ('head', 'body', 'mantle0', 'mantle1', 'mantle2'):
            out[k] = out[k] * (1.0 - c)
        out['siphon' + s] = c
    return out


def weights(names, points):
    """Per-point weights over the skeleton's bones (N, B)."""
    p = np.asarray(points, float)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    off = flesh.off_body(p)
    each = [flesh.on_arm(p, k) for k in range(len(arms.NAMES))]
    out = np.stack([e[:, 2] for e in each], 1)
    near = np.exp(-(out - out.min(1, keepdims=True)) / 0.10)
    near /= near.sum(1, keepdims=True)
    left = np.ones(len(p))
    for k, a in enumerate(arms.NAMES):
        share = smooth(*ROOTED, off - out[:, k]) * near[:, k]
        left -= share
        for bone, x in one_skin.basis(each[k][:, 1], arms.kind(a)['n']):
            np.add.at(w, (np.arange(len(p)), np.array([col[b] for b in arms.bones(a)])[bone]), x * share)
    for b, x in trunk_shares(p).items():
        w[:, col[b]] += x * left
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


# --- the pieces made by hand ---

def _frame(s):
    """An eye's own axes as made: across (its hinge), up, ahead."""
    f = looks(s)
    r = np.cross([0.0, 1.0, 0.0], f)
    r /= np.linalg.norm(r)
    return r, np.cross(f, r), f


def ball(s, radius=flesh.BALL, sides=10, rings=(24.0, 50.0, 82.0)):
    """An eye's ball, the half that shows, its pole where it looks."""
    r, u, f = _frame(s)
    c = flesh.eye(s)
    a = 2 * np.pi * (np.arange(sides) + 0.5) / sides
    P = [c + f * radius]
    for t in np.radians(rings):
        P += list(c + radius * (np.cos(t) * f + np.sin(t) * (np.cos(a)[:, None] * r + np.sin(a)[:, None] * u)))
    T = [(0, 1 + j, 1 + (j + 1) % sides) for j in range(sides)]
    for k in range(len(rings) - 1):
        for j in range(sides):
            p, q = 1 + k * sides + j, 1 + k * sides + (j + 1) % sides
            T += [(p, p + sides, q), (q, p + sides, q + sides)]
    P, T = _outward(np.array(P), np.array(T), c)
    d = (P - c) / radius
    far = np.arccos(np.clip(d @ f, -1, 1))
    flat = np.stack([d @ r, d @ u], 1)
    flat *= (far / np.maximum(np.linalg.norm(flat, axis=1), 1e-9) * radius)[:, None]
    return P, T, flat[T]


LID = (38.0, 150.0)  # an upper lid as made, open: how far up its edge stands over where the eye looks, and how far back it runs (degrees)


def lid(s, radius=flesh.BALL + 0.016, across=(-78.0, -40.0, 0.0, 40.0, 78.0), rows=4):
    """An eye's upper lid: a strip of a larger ball, turned down over the first about its own hinge."""
    r, u, f = _frame(s)
    c = flesh.eye(s)
    P = [c + radius * (np.sin(x) * r + np.cos(x) * (np.sin(t) * u + np.cos(t) * f))
         for t in np.radians(np.linspace(*LID, rows)) for x in np.radians(across)]
    n = len(across)
    T = []
    for k in range(rows - 1):
        for j in range(n - 1):
            p = k * n + j
            T += [(p, p + 1, p + n), (p + 1, p + n + 1, p + n)]
    P, T = _outward(np.array(P), np.array(T), c)
    flat = np.array([(radius * x, radius * (t - np.radians(sum(LID) / 2)) * np.cos(x)) for t in np.radians(np.linspace(*LID, rows)) for x in np.radians(across)])
    return P, T, flat[T]


def beak(which):
    """Half of the beak: a four-sided horn bent down (the upper) or up (the lower)."""
    line = np.array(BEAK[which])
    P, T = [], []
    size = ((0.105, 0.075), (0.070, 0.050))
    for k in range(2):
        d = line[k + 1] - line[k]
        d /= np.linalg.norm(d)
        x = np.array([1.0, 0.0, 0.0])
        y = np.cross(d, x)
        w, h = size[k]
        P += [line[k] + x * w, line[k] + y * h, line[k] - x * w, line[k] - y * h]
    P.append(line[2])
    for j in range(4):
        a, b = j, (j + 1) % 4
        T += [(a, b, a + 4), (b, b + 4, a + 4), (a + 4, b + 4, 8)]
    P, T = _outward(np.array(P), np.array(T), line[1] * 0.6 + line[0] * 0.4)
    return P, T, _tube_uv(P, T, 4, 2, 0.1)


def _outward(P, T, c):
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    back = (n * (P[T].mean(1) - c)).sum(1) < 0
    T = T.copy()
    T[back] = T[back][:, ::-1]
    return P, T


def pieces():
    """[{points, tris, bones, blend, uv}]: the balls, the lids and the beak, each on its own bone, and the feelers."""
    out = feelers()
    for s in 'LR':
        for bone, (p, t, uv) in (('eye' + s, ball(s)), ('lid' + s, lid(s))):
            out.append({'points': p, 'tris': t, 'bones': [bone] * len(p), 'uv': uv})
    for w in 'UL':
        p, t, uv = beak(w)
        out.append({'points': p, 'tris': t, 'bones': ['beak' + w] * len(p), 'uv': uv})
    return out


PIECES = sum(len(e['tris']) for e in pieces())
