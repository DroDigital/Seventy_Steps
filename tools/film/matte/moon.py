"""
The moon over the town that is not Arkham (2026-12-26): not ours. Its seas lie wrongly, it is far too near, and something has cracked it. Drawn from nothing, from its craters up.

    python3 -I tools/film/matte/moon.py [out.jpg]     writes public/film/views/moon.jpg
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

N = 1024


def clouds(rng, size, octaves, fall=0.5):
    out = np.zeros((N, N))
    amp, total = 1.0, 0.0
    for k in range(octaves):
        cells = size * 2 ** k
        grid = rng.random((cells + 3, cells + 3))
        at = np.linspace(0, cells, N)
        out += amp * map_coordinates(grid, np.meshgrid(at + 1, at + 1, indexing='ij'), order=3, mode='nearest')
        total += amp
        amp *= fall
    return out / total


def main():
    rng = np.random.default_rng(70)
    y, x = np.mgrid[-1:1:N * 1j, -1:1:N * 1j] * 1.0
    r = np.hypot(x, y)
    z = np.sqrt(np.clip(1 - r * r, 0, 1))
    seas = clouds(rng, 3, 5, 0.55)
    seas = np.clip((seas - 0.5) * 7, 0, 1)
    seas = gaussian_filter(seas, 3)
    high = 0.018 * clouds(rng, 8, 7, 0.6) - 0.012 * seas
    bright = 1 - 0.42 * seas + 0.14 * (clouds(rng, 14, 5, 0.6) - 0.5)
    for k in range(2600):  # its craters, few great and many small, each with its rim, its floor and what it threw out
        big = 0.004 * (rng.random() ** -0.62)
        if big > 0.17:
            continue
        a, d = rng.random() * 2 * np.pi, np.sqrt(rng.random()) * 0.995
        cx, cy = d * np.cos(a), d * np.sin(a)
        cz = np.sqrt(max(0.0, 1 - d * d))
        i0, i1 = [int(np.clip((c + 1) / 2 * N, 0, N)) for c in (cy - 3 * big, cy + 3 * big)]
        j0, j1 = [int(np.clip((c + 1) / 2 * N, 0, N)) for c in (cx - 3 * big, cx + 3 * big)]
        if i1 - i0 < 2 or j1 - j0 < 2:
            continue
        sx, sy, sz = x[i0:i1, j0:j1], y[i0:i1, j0:j1], z[i0:i1, j0:j1]
        far = np.sqrt((sx - cx) ** 2 + (sy - cy) ** 2 + (sz - cz) ** 2) / big
        rim = np.exp(-((far - 1) / 0.16) ** 2)
        bowl = np.where(far < 1, far ** 2.6 - 1, 0)
        tall = big * (0.11 if big < 0.05 else 0.07)
        soft = 0.35 + 0.65 * rng.random()
        high[i0:i1, j0:j1] += tall * soft * (0.55 * rim + bowl * 0.9 + 0.12 * np.exp(-((far - 1) / 0.7) ** 2) * (far > 1))
        if big > 0.05:
            high[i0:i1, j0:j1] += tall * 0.7 * np.exp(-(far / 0.16) ** 2)
        if rng.random() < 0.1:
            way = np.arctan2(sy - cy, sx - cx)
            rays = np.clip(np.cos(way * int(rng.integers(5, 13)) + rng.random() * 6), 0, 1) ** 3
            bright[i0:i1, j0:j1] += 0.24 * np.exp(-far * 1.0) * (0.4 + rays)
    # what cracked it
    mark = np.zeros((N, N))
    for k in range(9):
        p = np.array([0.24, -0.16])
        a = k * 2 * np.pi / 9 + rng.normal(0, 0.2)
        for _ in range(int(160 + 240 * rng.random())):
            a += rng.normal(0, 0.16)
            p = p + 0.0036 * np.array([np.cos(a), np.sin(a)])
            i, j = int((p[1] + 1) / 2 * N), int((p[0] + 1) / 2 * N)
            if 1 < i < N - 2 and 1 < j < N - 2 and np.hypot(*p) < 0.985:
                mark[i - 1:i + 1, j - 1:j + 1] = 1
            if rng.random() < 0.012:
                a += rng.choice([-0.7, 0.7])
    crack = gaussian_filter(mark, 0.65)
    high -= 0.006 * gaussian_filter(mark, 1.6)
    gy, gx = np.gradient(high, 2 / N)
    light = np.array([-0.36, -0.42, 0.83])
    nx, ny, nz = x - gx * 1.5, y - gy * 1.5, z
    size = np.sqrt(nx * nx + ny * ny + nz * nz)
    lit = np.clip((nx * light[0] + ny * light[1] + nz * light[2]) / size, 0, 1)
    flat = np.clip(x * light[0] + y * light[1] + z * light[2], 0, 1)
    shown = bright * (0.34 + 0.5 * flat + 1.6 * (lit - flat)) * (1 - 0.6 * np.clip(crack, 0, 1))
    shown = np.clip(shown * 0.94, 0, 1.0)
    tone = np.stack([shown * 0.97, shown, shown * (0.86 + 0.05 * seas)], 2)
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[3] / 'public' / 'film' / 'views' / 'moon.jpg'
    out.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray((np.clip(tone, 0, 1) ** 0.9 * 255).astype(np.uint8)).save(out, quality=90)
    print(out, out.stat().st_size // 1024, 'KB')


main()
