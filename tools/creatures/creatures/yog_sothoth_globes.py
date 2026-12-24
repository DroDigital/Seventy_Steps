"""
What Yog-Sothoth is made of (docs/creature_models/yog_sothoth.md, Phase 20d: "only a congeries of iridescent globes"): the seven great globes
where the fight's seven hit spheres stand (src/data/entities/outerGods.ts `hit`), the smallest at the middle of them, sixty small ones that keep
about the great, the seven again as they will be a moment on (drawn in his last phase alone), and the disc in which the other place stands when
the gate is open. Every one is a bone of its own and a ball about its joint: nothing of him bends. The film on them is not here but in the game's
shader (src/render/shaders/globes.ts). Metres, +z the simulation's front, +x its left.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

GREAT = np.array([  # centre and radius: the topmost, two at the shoulders of it, the greatest, two low at the sides, one at the foot before it
    (0.2, 14.4, -0.4, 1.84), (-3.7, 10.9, -0.7, 3.5), (4.0, 10.9, -1.0, 3.3), (0.2, 7.9, 1.5, 4.36), (-3.95, 4.46, 0.9, 3.6), (3.9, 4.56, 0.7, 3.68), (0.0, 2.17, 5.2, 2.14)])
MIDDLE = np.array([0.1, 7.2, 0.6, 0.55])
RING_AT = np.array([0.1, 8.4, 2.2])
SMALL = 60
LEAD = 14  # frames ahead of him the after-images stand


def _small():
    """Sixty small globes: the great one each keeps about, where it lies from that one's middle (a direction and how far out of the skin), its size."""
    rng = np.random.default_rng(80)
    host = np.repeat(np.arange(7), [9, 9, 9, 8, 8, 8, 9])
    out = []
    for i, h in enumerate(host):
        k = i - np.flatnonzero(host == h)[0]
        n = int((host == h).sum())
        y = 1.0 - 2.0 * (k + 0.5) / n
        a = 2.399963 * k + 0.9 * h
        d = np.array([np.sqrt(1 - y * y) * np.cos(a), y, np.sqrt(1 - y * y) * np.sin(a)]) + rng.normal(0, 0.12, 3)
        d /= np.linalg.norm(d)
        size = [0.92, 0.36, 0.62, 0.28, 0.48, 0.78, 0.24, 0.56, 0.33][k % 9] * (0.75 if h in (0, 6) else 1.0) * rng.uniform(0.88, 1.12)
        up = 1.7 * max(d[1], 0.0) * (0.4 + 0.3 * (k % 3)) if h == 0 else 0.0  # (the topmost's rise off it like the last of a breath under water)
        out.append((h, *d, 0.35 * size + rng.uniform(-0.25, 0.45) + up, size))
    return np.array(out)


SMALLS = _small()
HOST = SMALLS[:, 0].astype(int)
OFF = SMALLS[:, 1:4] * (GREAT[HOST, 3] + SMALLS[:, 4])[:, None]
SIZE = np.concatenate([GREAT[:, 3], [MIDDLE[3]], SMALLS[:, 5]])
_low = GREAT[HOST, 1] + OFF[:, 1] - SMALLS[:, 5]
OFF[:, 1] += np.maximum(0.06 - _low, 0.0)  # (none under the floor)
_far = np.linalg.norm((GREAT[HOST, :3] + OFF)[:, [0, 2]], axis=1) + SMALLS[:, 5]
OFF[:, [0, 2]] -= ((GREAT[HOST, :3] + OFF)[:, [0, 2]] / np.linalg.norm((GREAT[HOST, :3] + OFF)[:, [0, 2]], axis=1)[:, None]) * np.maximum(_far - 7.9, 0.0)[:, None]
HOME = np.concatenate([GREAT[:, :3], MIDDLE[None, :3], GREAT[HOST, :3] + OFF])  # each globe's place at rest: the great, the middle, the small
COUNT = len(HOME)
SMALL_NAMES = [f'small_{"ab"[i % 2]}{i // 2}' for i in range(SMALL)]
NAMES = [f'globe_{k}' for k in range(7)] + ['middle'] + SMALL_NAMES
ECHOES = [f'echo_{k}' for k in range(7)]
ALL = NAMES + ECHOES + ['ring']


def bones(sk):
    sk.bone('root', None, (0.0, 0.0, 0.0), (0.0, 1.0, 0.0))
    for n, c in zip(NAMES, HOME):
        sk.bone(n, 'root', tuple(c), tuple(c + [0.0, 0.0, 0.3]))
    for n, c in zip(ECHOES, HOME):
        sk.bone(n, 'root', tuple(c), tuple(c + [0.0, 0.0, 0.3]))
    sk.bone('ring', 'root', tuple(RING_AT), tuple(RING_AT + [0.0, 0.0, 0.3]))
    return sk


@lru_cache(None)
def ball(around, up):
    """A ball one across the half: `around` sides, `up` bands from pole to pole, its poles above and below."""
    rows = [np.array([[0.0, 1.0, 0.0]])]
    for j in range(1, up):
        t = np.pi * j / up
        a = 2 * np.pi * (np.arange(around) + 0.5 * (j % 2)) / around
        rows.append(np.stack([np.sin(t) * np.cos(a), np.full(around, np.cos(t)), np.sin(t) * np.sin(a)], 1))
    rows.append(np.array([[0.0, -1.0, 0.0]]))
    P = np.concatenate(rows)
    T = []
    at = lambda j, i: 1 + (j - 1) * around + i % around  # noqa: E731
    for i in range(around):
        T.append((0, at(1, i + 1), at(1, i)))
        T.append((len(P) - 1, at(up - 1, i), at(up - 1, i + 1)))
        for j in range(1, up - 1):
            s = j % 2
            a, b = at(j, i), at(j, i + 1)
            c, d = at(j + 1, i), at(j + 1, i + 1)
            T += [(a, b, d), (a, d, c)] if s else [(a, b, c), (b, d, c)]
    T = np.array(T)
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    flip = (n * P[T].mean(1)).sum(1) < 0
    T[flip] = T[flip][:, ::-1]
    return P, T


@lru_cache(None)
def disc(sides):
    a = 2 * np.pi * np.arange(sides) / sides
    rim = np.stack([np.cos(a), np.sin(a), np.zeros(sides)], 1)
    P = np.concatenate([[[0.0, 0.0, 0.16]], rim * [0.6, 0.6, 1] + [0, 0, 0.12], rim])
    i = np.arange(sides)
    j = (i + 1) % sides
    T = np.concatenate([np.stack([0 * i, 1 + i, 1 + j], 1), np.stack([1 + i, 1 + sides + i, 1 + sides + j], 1), np.stack([1 + i, 1 + sides + j, 1 + j], 1)])
    return P, T


CUT = [{'great': (32, 17), 'small': (12, 7), 'echo': (18, 9), 'ring': 28}, {'great': (24, 12), 'small': (8, 5), 'echo': (12, 7), 'ring': 20}, {'great': (16, 8), 'small': (6, 4), 'echo': (8, 5), 'ring': 14}]


@lru_cache(None)
def meshes(level):
    """[(bone, kind, points, triangles)] in the rest pose. The disc is small enough to lie unseen in the greatest globe till it is grown."""
    c = CUT[level]
    out = []
    for n, at, r in zip(NAMES, HOME, SIZE):
        kind = 'great' if n.startswith('globe') else 'small'
        p, t = ball(*c[kind])
        out.append((n, kind, p * r + at, t))
    for n, at, r in zip(ECHOES, HOME, SIZE):
        p, t = ball(*c['echo'])
        out.append((n, 'echo', p * r * 0.985 + at, t))
    p, t = disc(c['ring'])
    out.append(('ring', 'ring', p + RING_AT, t))
    return out


@lru_cache(None)
def joined(level=0):
    P, T, B, at = [], [], [], 0
    for n, _, p, t in meshes(level):
        P.append(p)
        T.append(t + at)
        B.append(np.full(len(p), ALL.index(n)))
        at += len(p)
    return np.concatenate(P), np.concatenate(T), np.concatenate(B)


def twins(_points, tris):
    """For each triangle the one whose place on the page it takes: the first ball of its kind."""
    first, which, at = {}, np.arange(len(tris)), 0
    for _, kind, _, t in meshes(0):
        first.setdefault(kind, at)
        which[at:at + len(t)] = first[kind] + np.arange(len(t))
        at += len(t)
    assert at == len(tris)
    return which, np.tile(np.arange(3), (len(tris), 1))


def corner_uvs(points, tris):
    """Each half of a ball laid flat, a disc a half (metres: the packer sizes them)."""
    mid = points[tris].mean(1)
    out = np.zeros((len(tris), 3, 2))
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    a, b = tris.ravel(), np.roll(tris, 1, 1).ravel()
    _, label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(len(points),) * 2), directed=False)
    x = 0.0
    for k in range(label.max() + 1):
        on = np.flatnonzero(label[tris[:, 0]] == k)
        p = points[label == k]
        c, r = (p.max(0) + p.min(0)) / 2, np.abs(p - (p.max(0) + p.min(0)) / 2).max()
        flat = np.ptp(p[:, 2]) < 0.5 * np.ptp(p[:, 0])
        for up in ((True,) if flat else (True, False)):
            mine = on if flat else on[(mid[on, 1] >= c[1]) == up]
            q = (points[tris[mine]] - c) / r
            uv = q[:, :, [0, 1]] if flat else q[:, :, [0, 2]] / (1.0 + (q[:, :, 1:2] if up else -q[:, :, 1:2]))
            out[mine] = uv + [x, 0.0]
            x += 2.2
    return out
