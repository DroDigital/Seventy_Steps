"""The mountains: the ranges of Madness and the violet one behind them, unknown Kadath's cold waste, the summits that stand out of a sea of cloud."""

from __future__ import annotations

import numpy as np

from land import erode, finer, ground, places, slopes, smoothstep, snowed
from noise import grid2
from registry import form


def horns(width, depth, cell, peaks, seed, steps=46, k=0.012, power=0.5, steep=3.2, rough=14.0, warp=46.0, spine=0.5, sharp=1.35, ragged=0.3):
    """
    A range of horns, as ice leaves them: each of `peaks` (x, z in shares of the box, its height, its breadth over that) stands on three or four
    arêtes with a hollow face between each two, its flanks steeper as they climb; a spine `spine` of their height runs from one to the next; then its water cuts it for `steps`.
    """
    r = np.random.default_rng(seed)
    x, z = places(width, depth, cell)
    wx, wz = x + warp * grid2(x, z, 210.0, 5, seed + 1), z + warp * grid2(x, z, 210.0, 5, seed + 2)
    h = np.zeros_like(x)
    at = sorted((px * width, pz * depth, ph, pr) for px, pz, ph, pr in peaks)

    def over(new):
        nonlocal h
        soft = 26.0
        t = np.clip(0.5 + 0.5 * (h - new) / soft, 0, 1)
        h = new * (1 - t) + h * t + soft * 0.5 * t * (1 - t)
    for (ax, az, ah, _), (bx, bz, bh, _) in zip(at, at[1:]):
        t = np.clip(((wx - ax) * (bx - ax) + (wz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1)
        crest = (ah + (bh - ah) * t) * spine * (1 - 0.45 * np.sin(np.pi * t) ** 2) * (1 + 0.5 * grid2(x, z, 70.0, 3, seed + 21))
        d = np.hypot(wx - ax - (bx - ax) * t, wz - az - (bz - az) * t)
        over(crest * np.clip(1 - d / (crest * 1.25 + 1), 0, 1) ** 1.2)
    for px, pz, ph, pr in at:
        d, a = np.hypot(wx - px, wz - pz), np.arctan2(wx - px, wz - pz)
        n, turn_ = r.integers(3, 5), r.uniform(0, 6.28)
        rib = np.abs(np.sin(n * (a - turn_) / 2)) ** 0.7
        reach_ = ph * pr * (1 - 0.46 * rib)
        over(ph * np.clip(1 - d / reach_, 0, 1) ** sharp)
    h = h * (1 + ragged * (grid2(x, z, 120.0, 5, seed + 3, ridged=True) - 0.5) * smoothstep(0, 160, h))
    edge = smoothstep(0, 0.05, 0.5 - np.abs(x / width)) * smoothstep(0, 0.07, 0.5 - np.abs(z / depth))
    h = erode(np.zeros_like(x), cell, steps, k=k * np.clip(1 + 1.4 * grid2(x, z, 90.0, 4, seed + 4), 0.2, 2.4), power=power, steep=steep, soft=0.0, seed=seed, start=h * edge)
    s = 1 - slopes(h, cell)[..., 1]
    h = h + (grid2(x, z, 46.0, 4, seed + 7, ridged=True) - 0.45) * rough * smoothstep(0.1, 0.4, s) * smoothstep(20, 90, h)
    return x, z, h, cell


def madness_land():
    """'The needle-like pinnacles of black rock... a serrated line of mountains against the coppery antarctic sky; the highest peaks soared up more than thirty-four thousand feet.'"""
    r = np.random.default_rng(5)
    peaks = [(-0.45, 0.0, 430, 1.05), (-0.36, -0.08, 610, 0.95), (-0.27, 0.05, 420, 0.9), (-0.17, -0.05, 740, 0.92), (-0.085, 0.08, 470, 0.8), (0.015, -0.08, 880, 0.9), (0.095, 0.05, 520, 0.8), (0.185, -0.04, 700, 0.95), (0.275, 0.07, 450, 0.85), (0.36, -0.06, 640, 0.95), (0.455, 0.02, 430, 1.0)]
    peaks += [(r.uniform(-0.46, 0.46), r.uniform(0.05, 0.3), r.uniform(120, 300), r.uniform(0.6, 1.0)) for _ in range(20)]  # what stands before them
    peaks += [(p[0] + r.uniform(-0.035, 0.035), p[1] + r.uniform(-0.05, 0.05), p[2] * r.uniform(0.62, 0.9), r.uniform(0.4, 0.62)) for p in peaks[:11] for _ in range(2)]  # needles on their shoulders
    return horns(3300, 1300, 8.0, peaks, 11)


@form('madness')
def madness():
    """The range, eroded and snowed; what the Old Ones built on it is `old_cubes` (cities.py)."""
    x, z, h, c = madness_land()
    cover = snowed(h, c, 40, 140, 0.34, 5, x, z)
    return ground(x, z, h - 4, c, 'rock', cover, tint=0.5 * grid2(x, z, 200.0, 3, 9))


@form('violet_range')
def violet_range():
    """'Still further off, a line of violet mountains that the Old Ones feared and prayed to, higher than all the rest': 'nor had any of them ever dared to go nearer'."""
    r = np.random.default_rng(3)
    peaks = [(p, r.uniform(-0.1, 0.1), t, r.uniform(0.5, 0.75)) for p, t in ((-0.42, 900), (-0.31, 1250), (-0.2, 1000), (-0.09, 1500), (0.02, 1150), (0.12, 1700), (0.23, 1200), (0.33, 1400), (0.43, 950))]
    x, z, h, c = horns(5200, 1500, 17.0, peaks, 41, rough=30, warp=80, spine=0.45, sharp=1.15)
    return ground(x, z, h - 4, c, 'basalt', snowed(h, c, 500, 300, 0.42, 5, x, z) * 0.7)


@form('aran')
def aran():
    """'Mount Aran, its snowy peak overlooking the sea, its lower slopes green with swaying ginkgo-trees.'"""
    x, z, h, c = horns(1500, 900, 8.0, [(0.0, 0.0, 560, 1.25), (0.13, 0.03, 330, 1.1), (-0.15, 0.04, 300, 1.2), (0.28, -0.02, 210, 1.2), (-0.3, 0.0, 190, 1.2), (0.05, 0.2, 170, 1.1)], 8, rough=9, sharp=1.2, steep=2.2)
    wooded = (h < 230 + 90 * grid2(x, z, 120.0, 4, 3)) & (h > 3)
    cover = snowed(h, c, 330, 90, 0.36, 5, x, z)
    hh = h + np.where(wooded, 8 + 6 * grid2(x, z, 15.0, 2, 4), 0) * smoothstep(0, 14, h)
    return ground(x, z, hh - 4, c, np.where(wooded, 3, 0), np.where(wooded, 0, cover), tint=0.5 * grid2(x, z, 90.0, 3, 9))


@form('yuggoth_range')
def yuggoth_range():
    """The rock of Yuggoth: thin blades of it, where no wind has ever been to wear them, over valleys that nothing fills."""
    r = np.random.default_rng(6)
    peaks = [(r.uniform(-0.46, 0.46), r.uniform(-0.2, 0.2), r.uniform(200, 560), r.uniform(0.28, 0.5)) for _ in range(44)]
    x, z, h, c = horns(2600, 800, 8.0, peaks, 71, steps=18, rough=20, warp=70, spine=0.3, sharp=0.95, steep=6.0, ragged=0.45)
    return ground(x, z, h - 4, c, 'rock', tint=0.5 * grid2(x, z, 160.0, 3, 9))


@form('summits')
def summits():
    """What is seen from the top of Hatheg-Kla (the Cloud Summit is that): the other peaks where the gods once dwelt. 'Men have felt the tears of the gods on white-capped Thurai, though they have thought it rain; and have heard the sighs of the gods in the plaintive dawn-winds of Lerion': one sheer height, its shoulders drawn up and its head white, and what stands about it lower, each out of the sea of cloud by itself."""
    from mesh import evened
    peaks = [(0.03, -0.06, 1010, 0.5), (-0.022, 0.0, 640, 0.42), (0.085, 0.01, 700, 0.42), (-0.13, -0.05, 470, 0.46), (0.19, -0.02, 540, 0.44), (-0.225, 0.04, 400, 0.4), (0.285, 0.05, 380, 0.42), (-0.34, -0.03, 450, 0.42), (0.4, -0.04, 430, 0.42), (-0.43, 0.05, 300, 0.45), (0.0, 0.2, 260, 0.5), (0.12, 0.22, 230, 0.5)]
    x, z, h, c = horns(2700, 1100, 9.0, peaks, 62, steps=26, rough=26, warp=60, spine=0.3, sharp=0.9, steep=7.0, ragged=0.35)
    cover = snowed(h, c, 420, 200, 0.5, 5, x, z) * 0.7
    return evened(ground(x, z, h - 4, c, 'rock', cover, tint=0.4 * grid2(x, z, 200.0, 3, 9)), 12, 0.4)


@form('spheres')
def spheres():
    """'A congeries of iridescent globes... stupendous in its malign suggestiveness': one mass of them, each against the next and some within another, the small crowding between the great like froth, hanging over the sea."""
    from mesh import join
    from stone import lathe, step
    step(400)
    r = np.random.default_rng(58)
    placed = [(np.array((30.0, 440, -40)), 236.0, 0)]
    sizes = [168, 150, 138, 124, 112, 104, 96, 90, 84, 78, 74, 70, 64, 60, 56, 52, 50, 46, 44, 40] + [float(r.uniform(13, 36)) for _ in range(56)]
    for k, s in enumerate(sizes):
        for _ in range(900):
            o, t, _ = placed[int(r.integers(0, len(placed))) if k > 3 else 0]
            d = r.normal(0, 1, 3) * (1, 0.85, 0.5)
            d /= np.linalg.norm(d)
            p = o + d * (s + t) * r.uniform(0.9, 0.985)
            if p[1] < s * 0.55 - 10 or abs(p[0]) > 660 or p[1] + s > 830 or abs(p[2]) > 300:
                continue
            if all(np.linalg.norm(p - q) > 0.88 * (s + u) for q, u, _ in placed):
                break
        else:
            continue
        # the small go with the great one they are nearest to
        near = min(range(len(placed)), key=lambda q: np.linalg.norm(p - placed[q][0]) - placed[q][1]) if len(placed) >= 24 else len(placed)
        placed.append((p, s, near if len(placed) < 24 else placed[near][2]))
    names, parts = [{'name': 'root', 'parent': -1, 'at': [0.0, 0.0, 0.0]}], []
    for q, (p, s, _) in enumerate(placed[:24]):
        names.append({'name': f'globe{q}', 'parent': 0, 'at': [float(v) for v in p + np.array((r.normal(0, 1), r.normal(0, 0.5), r.normal(0, 1))) * s * 1.5]})  # (a place of its own beside it, which it goes about)
    for p, s, of in sorted(placed, key=lambda g: g[0][2]):  # (the farthest first: they are seen through)
        n = 44 if s > 60 else 26 if s > 30 else 16
        t = np.linspace(-np.pi / 2, np.pi / 2, n // 2)
        m = lathe(np.stack([np.cos(t) * s + 1e-3, np.sin(t) * s], 1), n, mat='metal', tint=int(r.integers(4, 252))).moved(p)
        m.bone = np.tile([of + 1, of + 1, 255, 0], (len(m.pos), 1))
        parts.append(m)
    return join(parts), {'bones': names}
