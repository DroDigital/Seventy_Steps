"""
The far land's mountains and hills (docs/HORIZON.md). A mountain is not noise: it is rock pushed up and water cutting it down. `erode` does both,
by the stream-power law (each point is cut by as much water as drains through it, and as steeply as it falls), solved for a whole step at once
after Braun and Willett, 2013; so ridges branch, spurs come down between gullies, and every crest runs somewhere.
"""

from __future__ import annotations

import heapq

import numpy as np
from numba import njit, prange
from scipy.ndimage import gaussian_filter, zoom

from mesh import MAT, Mesh
from noise import grid2

DX = np.array([1, -1, 0, 0, 1, 1, -1, -1])
DZ = np.array([0, 0, 1, -1, 1, -1, 1, -1])
FAR = np.array([1, 1, 1, 1, 2 ** .5, 2 ** .5, 2 ** .5, 2 ** .5])


@njit(cache=True)
def _flow(h):
    """Every hollow filled to its lip from the edges in (so no water stands), who each point drains to, and the points in the order they were reached: lowest first."""
    n, m = h.shape
    size = n * m
    to = np.full(size, -1, np.int64)
    done = np.zeros(size, np.uint8)
    order = np.empty(size, np.int64)
    fill = h.copy()
    heap = [(0.0, 0)]
    heap.pop()
    for i in range(n):
        for j in range(m):
            if i == 0 or j == 0 or i == n - 1 or j == m - 1:
                heapq.heappush(heap, (fill[i, j], i * m + j))
                done[i * m + j] = 1
                to[i * m + j] = i * m + j
    k = 0
    while heap:
        z, p = heapq.heappop(heap)
        order[k] = p
        k += 1
        i, j = p // m, p % m
        for d in range(8):
            a, b = i + DZ[d], j + DX[d]
            if a < 0 or b < 0 or a >= n or b >= m:
                continue
            q = a * m + b
            if done[q]:
                continue
            done[q] = 1
            to[q] = p
            if fill[a, b] <= z:
                fill[a, b] = z + 1e-4
            heapq.heappush(heap, (fill[a, b], q))
    # the steepest way down of the filled ground, not merely the way it was reached by
    for i in range(1, n - 1):
        for j in range(1, m - 1):
            best, at = 0.0, to[i * m + j]
            for d in range(8):
                a, b = i + DZ[d], j + DX[d]
                s = (fill[i, j] - fill[a, b]) / FAR[d]
                if s > best:
                    best, at = s, a * m + b
            to[i * m + j] = at
    return fill, to, order


@njit(cache=True)
def _cut(h, fill, to, order, up, cell, dt, k, power, steep):
    n, m = h.shape
    size = n * m
    area = np.full(size, cell * cell)
    for q in range(size - 1, -1, -1):
        p = order[q]
        if to[p] != p:
            area[to[p]] += area[p]
    out = fill.copy()
    for q in range(size):
        p = order[q]
        r = to[p]
        if r == p:
            continue
        i, j, a, b = p // m, p % m, r // m, r % m
        far = cell * (2 ** .5 if (i != a and j != b) else 1.0)
        f = k[i, j] * dt * area[p] ** power / far
        v = (fill[i, j] + dt * up[i, j] + f * out[a, b]) / (1 + f)
        most = out[a, b] + far * steep[i, j]
        out[i, j] = min(v, most)
    return out


def erode(up: np.ndarray, cell: float, steps: int = 140, dt: float = 1.0, k=0.05, power: float = 0.45, steep=1.5, soft: float = 0.12, seed: int = 0, start: np.ndarray | None = None) -> np.ndarray:
    """Land raised by `up` (metres a step) and cut by its own water for `steps`: `k` how soft the rock is, `steep` the most it stands (rise over run), `soft` how its slopes creep."""
    rng = np.random.default_rng(seed)
    h = (start if start is not None else np.zeros_like(up)) + rng.random(up.shape) * 2.0
    k = np.broadcast_to(np.asarray(k, np.float64), up.shape).copy()
    steep = np.broadcast_to(np.asarray(steep, np.float64), up.shape).copy()
    for s in range(steps):
        fill, to, order = _flow(h)
        h = _cut(h, fill, to, order, up, cell, dt, k, power, steep)
        if soft > 0:
            h = h + soft * (gaussian_filter(h, 0.8) - h)
    return h


def finer(h: np.ndarray, by: int) -> np.ndarray:
    return zoom(h, by, order=3, mode='nearest', grid_mode=False)


@njit(cache=True, parallel=True)
def _horizon(h, cell, ways, reach):
    """How much of the sky each point of a heightfield sees: the mean over `ways` of what stands over its own horizon."""
    n, m = h.shape
    out = np.empty((n, m))
    for i in prange(n):
        for j in range(m):
            s = 0.0
            for w in range(ways):
                a = w * 2 * np.pi / ways
                dx, dz = np.cos(a), np.sin(a)
                t, far = 0.0, 1.0
                while far * cell < reach:
                    x, z = j + dx * far, i + dz * far
                    if x < 0 or z < 0 or x > m - 1 or z > n - 1:
                        break
                    v = (h[int(z), int(x)] - h[i, j]) / (far * cell)
                    if v > t:
                        t = v
                    far *= 1.35
                s += 1.0 - t / np.sqrt(1 + t * t)
            out[i, j] = s / ways
    return out


def smoothstep(a, b, x):
    t = np.clip((np.asarray(x, np.float64) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def slopes(h: np.ndarray, cell: float) -> np.ndarray:
    gz, gx = np.gradient(h, cell)
    n = np.stack([-gx, np.ones_like(h), -gz], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


def places(width: float, depth: float, cell: float):
    """The places of a grid `width` across and `depth` deep about the middle, x to the right, z toward the eye."""
    x = np.arange(-width / 2, width / 2 + cell * 0.5, cell)
    z = np.arange(-depth / 2, depth / 2 + cell * 0.5, cell)
    return np.meshgrid(x, z)


def ground(x: np.ndarray, z: np.ndarray, h: np.ndarray, cell: float, mat='rock', cover=None, tint=None, under: float = -14.0, reach: float = 500.0, ao=None) -> Mesh:
    """The mesh of a heightfield, without what lies deeper than `under`."""
    n = slopes(h, cell)
    if ao is None:
        ao = _horizon(h, cell, 16, reach)
    rows, cols = h.shape
    i = np.arange(rows * cols).reshape(rows, cols)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()
    # each square is cut along its flatter diagonal, so a crest running aslant is one line
    f = h.ravel()
    cut = np.abs(f[a] - f[d]) < np.abs(f[b] - f[c])
    t1 = np.where(cut[:, None], np.stack([a, c, d], 1), np.stack([a, c, b], 1))
    t2 = np.where(cut[:, None], np.stack([a, d, b], 1), np.stack([b, c, d], 1))
    tri = np.concatenate([t1, t2], 1).reshape(-1, 3)
    keep = f[tri].max(1) > under
    m = Mesh.of(np.stack([x.ravel(), f, z.ravel()], 1), tri[keep], n.reshape(-1, 3), 'rock', ao=ao.ravel(), cover=None if cover is None else np.clip(cover, 0, 1).ravel())
    if isinstance(mat, str):
        m.mat[:, 0] = MAT[mat]
    else:
        m.mat[:, 0] = np.asarray(mat).ravel()
    if tint is not None:
        m.mat[:, 1] = np.clip(128 + 127 * np.asarray(tint).ravel(), 0, 255)
    return m.ordered()


def snowed(h: np.ndarray, cell: float, line, band: float, hold: float = 0.62, seed: int = 3, x=None, z=None) -> np.ndarray:
    """Where snow lies: over `line`, on what is not too steep to hold it (`hold`, of the normal's height), deeper in the gullies, blown thin off the crests."""
    n = slopes(gaussian_filter(h, 0.7), cell)[..., 1]
    hollow = (gaussian_filter(h, 3.0) - h) / (cell * 3.0)  # above nothing: a gully
    ragged = grid2(x, z, 120.0, 4, seed) * band if x is not None else 0
    over = smoothstep(-0.5, 0.5, (h + ragged - line) / band)
    return over * smoothstep(hold - 0.2, hold + 0.12, n + np.clip(hollow, -0.4, 0.4) * 0.5)
