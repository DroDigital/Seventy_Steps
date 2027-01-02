"""
Noise for the far land's forms (docs/HORIZON.md): gradient noise in two and three dimensions and sums of its octaves, compiled. All of it is
a pure function of its place and its seed, so a form comes out the same on every machine.
"""

from __future__ import annotations

import numpy as np
from numba import njit, prange


@njit(cache=True, inline='always')
def hash3(x: int, y: int, z: int, s: int) -> int:
    h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    h = ((h ^ (h >> 15)) * 2246822519) & 0xFFFFFFFF
    return h ^ (h >> 16)


@njit(cache=True, inline='always')
def grad(h: int, x: float, y: float, z: float) -> float:
    k = h & 15
    u = x if k < 8 else y
    v = y if k < 4 else (x if k == 12 or k == 14 else z)
    return (u if (k & 1) == 0 else -u) + (v if (k & 2) == 0 else -v)


@njit(cache=True)
def noise3(x: float, y: float, z: float, s: int) -> float:
    """Gradient noise, about -1..1."""
    xi, yi, zi = int(np.floor(x)), int(np.floor(y)), int(np.floor(z))
    xf, yf, zf = x - xi, y - yi, z - zi
    u = xf * xf * xf * (xf * (xf * 6 - 15) + 10)
    v = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
    w = zf * zf * zf * (zf * (zf * 6 - 15) + 10)
    out = 0.0
    for dz in range(2):
        for dy in range(2):
            for dx in range(2):
                g = grad(hash3(xi + dx, yi + dy, zi + dz, s), xf - dx, yf - dy, zf - dz)
                out += g * (u if dx else 1 - u) * (v if dy else 1 - v) * (w if dz else 1 - w)
    return out


@njit(cache=True)
def fbm3(x: float, y: float, z: float, octaves: int, s: int) -> float:
    a, out = 0.5, 0.0
    for i in range(octaves):
        out += a * noise3(x, y, z, s + i)
        x, y, z, a = x * 2.03 + 11.3, y * 2.03 + 5.7, z * 2.03 + 3.1, a * 0.5
    return out


@njit(cache=True)
def ridge3(x: float, y: float, z: float, octaves: int, s: int) -> float:
    """Sharp-crested noise, 0..1."""
    a, out, w = 0.5, 0.0, 1.0
    for i in range(octaves):
        n = 1.0 - abs(noise3(x, y, z, s + i))
        n = n * n * w
        w = min(1.0, max(0.0, n * 1.6))
        out += a * n
        x, y, z, a = x * 2.07 + 7.1, y * 2.07 + 2.9, z * 2.07 + 13.7, a * 0.5
    return out


@njit(cache=True, parallel=True)
def fbm_at(p: np.ndarray, scale: np.ndarray, octaves: int, s: int) -> np.ndarray:
    """`fbm3` at each row of `p` over `scale` (metres to a cell, each way)."""
    out = np.empty(len(p), np.float32)
    for i in prange(len(p)):
        out[i] = fbm3(p[i, 0] / scale[0], p[i, 1] / scale[1], p[i, 2] / scale[2], octaves, s)
    return out


@njit(cache=True, parallel=True)
def ridge_at(p: np.ndarray, scale: np.ndarray, octaves: int, s: int) -> np.ndarray:
    out = np.empty(len(p), np.float32)
    for i in prange(len(p)):
        out[i] = ridge3(p[i, 0] / scale[0], p[i, 1] / scale[1], p[i, 2] / scale[2], octaves, s)
    return out


def grid2(x: np.ndarray, z: np.ndarray, size: float, octaves: int = 5, seed: int = 0, ridged: bool = False) -> np.ndarray:
    """A field of noise over a grid of places (x and z of one shape), `size` metres to its widest cell."""
    p = np.stack([x.ravel(), np.zeros(x.size), z.ravel()], 1).astype(np.float64)
    f = ridge_at if ridged else fbm_at
    return f(p, np.array([size, size, size], np.float64), octaves, seed).reshape(x.shape).astype(np.float64)
