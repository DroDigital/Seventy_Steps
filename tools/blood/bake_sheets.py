#!/usr/bin/env python3
"""Bakes the blood's flipbook (src/data/bloodSheets.ts, drawn by render/particles.ts's shapes 'sheet' and 'burst'): what leaves a wound in its first
third of a second, before it is ropes and drops (docs/IMPACT.md §3). No picture of blood is copied: some thousands of points of a fluid are thrown
out of a slit (a sheet, the way a blade goes) or a point (a burst, all about), faster here and slower there so that it goes out in fingers, slowed by
the air, and drawn together by their own surface as they go: the sheet tears open, its rims run into threads, the threads into drops. Each frame
is how thick it stands there, in four steps (0 nothing, 1 a film, 2, 3 where it is deep).
Seeded, so a rerun is byte for byte the same.
Run: python3 -I tools/blood/bake_sheets.py [src/data/bloodSheets.ts] [--preview sheet.png]   (needs `pip install numpy scipy pillow`)"""
import base64
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, zoom

CELL = 64  # texels to a side
FRAMES = 8
KINDS = 4  # of each of the two
FINE = 4  # the fluid is looked at so many times finer than it is drawn
STEPS = 6  # and moved in so many steps to a frame
POINTS = 12000
CLOTS = 190  # drops in the making
FILM = 0.5  # the share of it that is in none of them
SLOWS = 1.9  # what the air takes of its speed, over its life
EYE = 0.05  # the share of its life the eye takes a drop for a streak in
TRAIL = 6  # and in how many places that is drawn
SEEDS = {'sheet': [11, 5, 23, 42], 'burst': [7, 19, 31, 58]}


def noise(rng, knots, periodic=False):
    """A smooth curve of 0..1 over 0..1 through so many random heights."""
    h = rng.random(knots + (0 if periodic else 3))

    def at(x):
        t = np.clip(x, 0, 1) * knots
        i = np.floor(t).astype(int)
        f = t - i
        f = f * f * (3 - 2 * f)
        a, b = (h[i % knots], h[(i + 1) % knots]) if periodic else (h[i], h[i + 1])
        return a + (b - a) * f
    return at


def thrown(kind, rng):
    """Where each point leaves, when (in its life, 0..1), the way and as far as it would go; and how far it strays from the clot it belongs to."""
    clots = CLOTS
    mass = rng.pareto(1.5, clots) + 0.35  # many small drops, and a few great ones
    of = rng.choice(clots, POINTS, p=mass / mass.sum())
    film = rng.random(POINTS) < FILM  # what is in no drop: the film between them
    u = np.where(film, rng.random(POINTS), rng.random(clots)[of])
    after = np.where(film, 0.2 * rng.random(POINTS) ** 1.5, 0.16 * rng.random(clots)[of] ** 1.5)
    pace = np.where(film, rng.uniform(0.12, 0.95, POINTS), rng.uniform(0.25, 1.12, clots)[of])
    stray = np.where(film, 0.012, 0.0085 * np.cbrt(mass)[of])
    if kind == 'sheet':
        fingers, finer = noise(rng, 15), noise(rng, 34)
        side = 2 * u - 1
        reach = 0.45 + 2.5 * (0.7 * fingers(u) + 0.3 * finer(u)) ** 1.7 * (1 - 0.3 * side ** 2)
        way = 0.46 * side + 0.28 * (after / 0.2 - 0.4)  # (the blade goes on while it bleeds: the sheet is swept)
        at = np.stack([np.full(POINTS, -0.88), 0.1 * side], 1)
    else:
        fingers, finer = noise(rng, 17, True), noise(rng, 41, True)
        reach = 0.25 + 1.2 * (0.7 * fingers(u) + 0.3 * finer(u)) ** 1.6
        way = 2 * np.pi * u
        at = np.zeros((POINTS, 2))
    spread = rng.normal(0, 1, (POINTS, 2)) * stray[:, None]
    return at, after, way, reach * pace, spread


def flipbook(kind, seed):
    rng = np.random.default_rng(seed)
    at, after, way, far, spread = thrown(kind, rng)
    size = CELL * FINE
    drift = np.zeros_like(at)  # what its own surface has moved each point
    pull = np.zeros_like(at)
    frames = []
    total = FRAMES * STEPS
    for step in range(1, total + 1):
        t = step / total
        age = np.clip(t - after, 0, None)
        gone = far * (1 - np.exp(-SLOWS * age)) / (1 - np.exp(-SLOWS))
        along = np.stack([np.cos(way), np.sin(way)], 1)
        p = at + along * gone[:, None] + spread * (0.6 + 0.4 * t) + drift
        out = age > 0
        ij = (p[:, ::-1] * 0.5 + 0.5) * size  # rows (y), columns (x)
        inside = out & (ij >= 1).all(1) & (ij < size - 1).all(1)
        grid = np.zeros((size, size))
        np.add.at(grid, tuple(ij[inside].astype(int).T), 1.0)
        # Its surface draws it together: each point is moved up the slope of what stands about it.
        near = gaussian_filter(grid, 2.6 + 1.2 * t)
        gy, gx = np.gradient(np.log(near + 0.02))
        to = np.stack([map_coordinates(gx, ij.T, order=1), map_coordinates(gy, ij.T, order=1)], 1)
        pull = 0.5 * pull + to * (0.5 + 1.6 * t) / size
        long = np.linalg.norm(pull, axis=1, keepdims=True)
        pull *= np.minimum(1, 0.008 / np.maximum(long, 1e-9))
        drift += pull * out[:, None]
        if step % STEPS:
            continue
        seen = np.zeros((size, size))  # drawn out along its flight by the moment the eye takes
        blur = along * (far * SLOWS * np.exp(-SLOWS * age) / (1 - np.exp(-SLOWS)) * EYE)[:, None]
        for k in range(TRAIL):
            ij = ((p - blur * k / (TRAIL - 1))[:, ::-1] * 0.5 + 0.5) * size
            inside = out & (ij >= 1).all(1) & (ij < size - 1).all(1)
            np.add.at(seen, tuple(ij[inside].astype(int).T), 1.6 / TRAIL)
        frames.append(texels(gaussian_filter(seen, 1.6)))
    return frames


def texels(deep):
    """How thick it stands in each texel, in four steps."""
    some = deep > 0.26
    block = some.reshape(CELL, FINE, CELL, FINE).mean((1, 3))
    thick = deep.reshape(CELL, FINE, CELL, FINE).mean((1, 3))
    out = np.zeros((CELL, CELL), np.uint8)
    out[block > 0.3] = 1
    out[(block > 0.3) & (thick > 0.9)] = 2
    out[(block > 0.3) & (thick > 2.4)] = 3
    out[[0, -1], :] = 0
    out[:, [0, -1]] = 0
    return out


def packed(a):
    """Runs of one step, a byte each: the step in its two high bits, the length less one in the rest."""
    flat = a.ravel()
    ends = np.flatnonzero(np.diff(flat)) + 1
    out = bytearray()
    for lo, hi in zip(np.r_[0, ends], np.r_[ends, flat.size]):
        left = int(hi - lo)
        while left:
            n = min(64, left)
            out.append((int(flat[lo]) << 6) | (n - 1))
            left -= n
    return bytes(out)


def main(argv):
    preview = argv[argv.index('--preview') + 1] if '--preview' in argv else None
    paths = [a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or argv[i - 1] != '--preview')]
    out = paths[0] if paths else 'src/data/bloodSheets.ts'
    rows = [np.concatenate(flipbook(kind, seed), 1) for kind in ('sheet', 'burst') for seed in SEEDS[kind]]
    atlas = np.concatenate(rows, 0)
    data = packed(atlas)
    if preview:
        ramp = np.array([[34, 34, 38], [150, 26, 18], [104, 14, 11], [66, 9, 8]], np.uint8)
        Image.fromarray(zoom(ramp[atlas], (2, 2, 1), order=0)).save(preview)
    with open(out, 'w', encoding='utf-8') as f:
        f.write('/** What leaves a wound in its first third of a second (tools/blood/bake_sheets.py, render/bloodSheets.ts): a flipbook to a row, first the sheets a blade flings, then the bursts of a crushing '
                'blow; each texel how thick the blood stands there, 0 to 3, in runs of one byte (the step in the two high bits, the length less one in the rest). Made in the baker. Generated. */\n\n')
        f.write(f"export const BLOOD_SHEETS = {{ cell: {CELL}, frames: {FRAMES}, kinds: {KINDS}, data: '{base64.b64encode(data).decode()}' }} as const;\n")
    print(f'{out}: {atlas.shape[1]}x{atlas.shape[0]}, {len(data)} bytes')


if __name__ == '__main__':
    main(sys.argv[1:])
