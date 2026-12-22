"""
Hypnos's crown (docs/creature_models/hypnos.md): "dense locks waving and poppy-crowned". One poppy was made with Tripo AI, its petals
crumpled and thin, a million triangles; here it is drawn again as a small two-faced sheet laid on that flower's own surface, its ragged
outline and its cup measured from it all round, and set eight times in the locks above the brow and round the head, each turned, tilted
and sized its own, each on a bone of its own: it nods, it closes as his eyes close (the shape `furl`), it opens.

    FLOWERS            each poppy: its bearing about the head, its height, its size and how it is turned
    extras(sk)         the eight, for the builder: [{points, tris, bones}]
    placed(i, k)       the i-th flower's points as it closes, 0 as worn to 1 shut
    colour(P, N, i)    the page's colour at points of the i-th flower
"""

from __future__ import annotations

import os

import numpy as np
from scipy.spatial import cKDTree

import hypnos_body as made
import tripo

smooth = made.smooth
HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(os.path.dirname(HERE), 'build', 'hypnos_poppy')

AXIS = np.array([0.0, 0.67, 0.742])  # the way the flower Tripo made faces, on its bent stalk
BASE = np.array([0.0, 0.640, -0.010])  # where its petals meet the stalk
SPOKES = 16
RINGS = (0.24, 0.62, 1.0)  # the front's rings, as shares of the way to the edge
BEHIND = (0.5, 1.0)  # the back's
THIN = 0.018  # how far behind the front its back lies
HEART = (0.085, 0.165)  # the black at the petals' feet: this far out here, where it lies that far out on Tripo's flower
BLOOD = np.array([1.0, 0.72, 0.60])  # Tripo's crimson brought to a dark blood red

# A wreath worn in the hair, no row of badges: three sizes, some facing up, some hanging, two but half open, the locks over their edges.
# (bearing about the head from straight ahead, to its left +; height; how far across; how it is turned on its stalk; how far it leans up;
# how far it looks aside of its own bearing; how far its cup is closed as he wears it; how deep it is set in the hair)
FLOWERS = (
    (-17.0, 2.013, 0.105, 10.0, 40.0, -10.0, 0.14, 0.012),
    (15.0, 2.023, 0.067, 75.0, 60.0, 14.0, 0.38, 0.008),
    (-49.0, 1.998, 0.085, 140.0, 10.0, -14.0, 0.24, 0.016),
    (44.0, 1.999, 0.104, 200.0, 26.0, 10.0, 0.10, 0.014),
    (-80.0, 1.967, 0.067, 255.0, -20.0, 12.0, 0.64, 0.008),
    (81.0, 1.972, 0.086, 320.0, 46.0, -16.0, 0.26, 0.018),
    (-124.0, 1.970, 0.104, 35.0, 30.0, 12.0, 0.18, 0.016),
    (143.0, 1.962, 0.085, 110.0, -8.0, -8.0, 0.60, 0.010),
)
BONES = [f'poppy{i}' for i in range(len(FLOWERS))]

_KEPT = {}


def _own():
    """The flower's own axes: its right, its up in its face, and the way it faces."""
    w = AXIS / np.linalg.norm(AXIS)
    u = np.array([1.0, 0.0, 0.0])
    return np.stack([u, np.cross(w, u), w])


def sheet():
    """The flower drawn again: points in its own frame (x, y in its face, z the way it faces; about 1 across), triangles."""
    if 'sheet' in _KEPT:
        return _KEPT['sheet']
    path = os.path.join(BUILD, 'sheet_4.npz')
    if os.path.exists(path):
        d = np.load(path)
        _KEPT['sheet'] = (d['P'], d['T'])
        return _KEPT['sheet']
    b = tripo.Body('hypnos_poppy', 1.0)
    q = (b.P[b.T].mean(1) - BASE) @ _own().T
    q = q[b.P[b.T].mean(1)[:, 1] > 0.47]
    r, turn = np.hypot(q[:, 0], q[:, 1]), np.arctan2(q[:, 1], q[:, 0])
    spokes = np.arange(SPOKES) * 2 * np.pi / SPOKES
    edge = np.zeros(SPOKES)
    for i, a in enumerate(spokes):
        mine = np.abs((turn - a + np.pi) % (2 * np.pi) - np.pi) < 0.06
        edge[i] = np.percentile(r[mine], 99.6)

    def height(x, y, top):
        mine = np.hypot(q[:, 0] - x, q[:, 1] - y) < 0.022
        if mine.sum() < 8:
            mine = np.argsort(np.hypot(q[:, 0] - x, q[:, 1] - y))[:24]
        return np.percentile(q[mine, 2], 92 if top else 8)
    points, tris = [[0.0, 0.0, height(0.0, 0.0, True)]], []
    for k in RINGS:
        for i, a in enumerate(spokes):
            at = edge[i] * k * (0.985 if k == 1.0 else 1.0)
            x, y = at * np.cos(a), at * np.sin(a)
            points.append([x, y, height(x, y, True)])
    for i in range(SPOKES):
        j = (i + 1) % SPOKES
        tris.append((0, 1 + i, 1 + j))
        for k in range(len(RINGS) - 1):
            a, c = 1 + k * SPOKES, 1 + (k + 1) * SPOKES
            tris += [(a + i, c + i, c + j), (a + i, c + j, a + j)]
    rim = 1 + (len(RINGS) - 1) * SPOKES
    back = len(points)
    points.append([0.0, 0.0, -0.05])
    for i, a in enumerate(spokes):
        at = edge[i] * BEHIND[0]
        x, y = at * np.cos(a), at * np.sin(a)
        points.append([x, y, min(height(x, y, False), height(x, y, True) - THIN)])
    for i in range(SPOKES):
        j = (i + 1) % SPOKES
        tris.append((back, back + 1 + j, back + 1 + i))
        tris += [(back + 1 + i, rim + j, rim + i), (back + 1 + i, back + 1 + j, rim + j)]
    P, T = np.array(points), np.array(tris)
    np.savez(path, P=P, T=T)
    _KEPT['sheet'] = (P, T)
    return P, T


def frame(i):
    """How the i-th flower stands: its place on the head, its axes (rows: its right, its up, the way it faces), its size."""
    bearing, _, across, turned, lean, aside, _, _ = FLOWERS[i]
    b, e, t = np.radians(bearing + aside), np.radians(lean), np.radians(turned)
    out = np.array([np.sin(b) * np.cos(e), np.sin(e), np.cos(b) * np.cos(e)])
    side = np.array([np.cos(b), 0.0, -np.sin(b)])
    up = np.cross(out, side)
    right = side * np.cos(t) + up * np.sin(t)
    axes = np.stack([right, np.cross(out, right), out])
    return seat(i) + out * _cleared(i, axes, across / 0.655), axes, across / 0.655


def _cleared(i, axes, size):
    """How far the i-th flower is lifted off its seat, that few locks stand up through its heart (they may lie over its rim)."""
    key = f'cleared{i}'
    if key not in _KEPT:
        P, T, part = made.joined(raw=True)
        head = T[part[T[:, 0]] == made.PARTS.index('head')]
        q = (np.concatenate([P[np.unique(head)], P[head].mean(1)]) - seat(i)) @ axes.T / size
        out, over = _over(i, q)
        _KEPT[key] = float(np.clip(over[out < 0.72].max(initial=-1.0) * size + 0.003, 0.0, 0.010))
    return _KEPT[key]


def _over(i, q):
    """Of points in the i-th flower's own frame: how far out each is, in shares of its rim as he wears it, and how far before its face."""
    worn = furled(petals(i), FLOWERS[i][6])[: 1 + len(RINGS) * SPOKES]
    rim = np.median(np.hypot(worn[-SPOKES:, 0], worn[-SPOKES:, 1]))
    out = np.where(np.abs(q[:, 2]) < 0.5, np.hypot(q[:, 0], q[:, 1]) / rim, 9.0)
    return out, q[:, 2] - worn[cKDTree(worn[:, :2]).query(q[:, :2])[1], 2]


def pressed(P, part):
    """The body's points with each lock that would stand up through a flower laid down under it: white hair is no stamen."""
    P = P.copy()
    mine = np.nonzero(part == made.PARTS.index('head'))[0]
    for i in range(len(FLOWERS)):
        at, axes, size = frame(i)
        out, over = _over(i, (P[mine] - at) @ axes.T / size)
        down = np.maximum(over * size + 0.004, 0.0) * smooth(0.95, 0.75, out)
        P[mine] -= down[:, None] * axes[2]
    return P


def seat(i):
    """Where the i-th flower's stalk leaves the hair: on the head's skin at its bearing and height, a little in."""
    key = f'seat{i}'
    if key not in _KEPT:
        bearing, y, sunk = FLOWERS[i][0], FLOWERS[i][1], FLOWERS[i][7]
        b = np.radians(bearing)
        out = np.array([np.sin(b), 0.0, np.cos(b)])
        P, _, part = made.joined(raw=True)
        q = P[part == made.PARTS.index('head')]
        middle = np.array([0.0, y, 0.010])
        rel = q - middle
        along = rel @ out
        off = np.linalg.norm(rel - along[:, None] * out, axis=1)
        near = (off < 0.028) & (along > 0)
        _KEPT[key] = middle + out * (np.percentile(along[near], 70) - sunk)
    return _KEPT[key]


def petals(i):
    """The i-th flower's points in its own frame, wide open: the sheet, its four petals parted at the rim and crumpled each its own way."""
    P, _ = sheet()
    r, a = np.hypot(P[:, 0], P[:, 1]), np.arctan2(P[:, 1], P[:, 0])
    out = np.clip(r / np.percentile(r, 95), 0.0, 1.0)
    first = 0.4 + 1.7 * i
    parted = sum(np.exp(-(((a - first - k * 1.5708 - 0.17 * np.sin(3.1 * k + i) + np.pi) % (2 * np.pi) - np.pi) / 0.19) ** 2) for k in range(4))
    grown = 1.0 - (0.17 * parted - 0.05 * np.sin(3.0 * a + 2.1 * i)) * out ** 4
    lifted = (0.030 * np.sin(5.0 * a + 1.3 * i) + 0.022 * np.sin(3.0 * a - 0.9 * i) - 0.020 * parted) * out ** 2
    return np.stack([P[:, 0] * grown, P[:, 1] * grown, P[:, 2] + lifted], 1)


def placed(i, k=0.0):
    """The i-th flower's points in the world, closed by `k` from as he wears it (0) to shut (1)."""
    at, axes, size = frame(i)
    cup = FLOWERS[i][6]
    return at + (furled(petals(i), cup + (1.0 - cup) * k) * size) @ axes


def furled(P, k):
    """A flower's points (its own frame) as it closes: each petal swung up about its foot, the farther from the stalk the farther in."""
    if np.isscalar(k) and k == 0.0:
        return P
    r = np.maximum(np.hypot(P[:, 0], P[:, 1]), 1e-9)
    swing = np.radians(66.0) * k * np.clip(r / 0.12, 0.0, 1.0)
    ripple = 1.0 - 0.12 * k * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 4.0)
    lift = P[:, 2] + 0.02
    r2 = (r * np.cos(swing) - lift * np.sin(swing) * 0.6) * ripple
    z2 = r * np.sin(swing) + lift * np.cos(swing) - 0.02
    r2 = np.maximum(r2, 0.02 * np.clip(r / 0.05, 0.0, 1.0))
    return np.stack([P[:, 0] / r * r2, P[:, 1] / r * r2, z2], 1)


def extras(sk):
    _, T = sheet()
    return [{'points': placed(i), 'tris': T, 'bones': [BONES[i]] * len(sheet()[0]), 'blend': 0.0} for i in range(len(FLOWERS))]


def colour(P, N, i):
    """Tripo's colour at points `P` (normals `N`) of the i-th flower: its face from the flower's face, its back from the flower's back. The
    black heart is drawn in (HEART) and its green taken down: a poppy is mostly petal."""
    if 'body' not in _KEPT:
        _KEPT['body'] = tripo.Body('hypnos_poppy', 1.0)
    at, axes, size = frame(i)
    q = (P - at) @ axes.T / size
    flat = np.maximum(np.hypot(q[:, 0], q[:, 1]), 1e-6)
    far = np.hypot(flat, q[:, 2] + 0.02)  # (how far from the stalk along the petal, however closed its cup)
    seen = np.interp(far, [0.0, HEART[0], 0.34], [0.0, HEART[1], 0.34])
    face = N @ axes[2] > -0.15
    S, _ = sheet()
    near = cKDTree(S[: 1 + len(RINGS) * SPOKES, :2]).query(q[:, :2] / flat[:, None] * seen[:, None], k=3)[1]
    z = S[near, 2].mean(1) + np.where(face, 0.012, -0.035)
    col = _KEPT['body'].colour(BASE + np.stack([q[:, 0] / flat * seen, q[:, 1] / flat * seen, z], 1) @ _own())
    red = np.clip((col[:, 0] - np.maximum(col[:, 1], col[:, 2])) / 0.18, 0.0, 1.0)[:, None]
    grey = col.mean(1, keepdims=True) * np.array([0.95, 0.98, 0.92])
    return grey * 0.85 + (col * BLOOD - grey * 0.85) * red
