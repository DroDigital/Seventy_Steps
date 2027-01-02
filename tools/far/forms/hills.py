"""The round hills of Dunwich and their rings of stone, the wooded ridges of Vermont, the low hills up the Miskatonic."""

from __future__ import annotations

import numpy as np
from scipy.interpolate import RegularGridInterpolator

from land import erode, ground, places, smoothstep
from mesh import MAT, Mesh, evened, join
from noise import grid2
from registry import form
from stone import box, lathe, step


def fir(t, r) -> Mesh:
    """Its skirts one over another, each narrower, its leader bare."""
    wide = t * r.uniform(0.15, 0.21)
    line = [(wide * 0.3, 0), (wide * 0.3, t * 0.1)]
    for k in range(4):
        y = 0.1 + 0.2 * k
        w = wide * (1 - 0.8 * (y - 0.1))
        line += [(w, t * y), (w * 0.5, t * (y + 0.2))]
    return lathe([*line, (0, t)], 6, r.uniform(0, 6), mat='wood', tint=r.integers(104, 124))


def pine(t, r) -> Mesh:
    """An old white pine, standing over the rest: a bare stem, and its plumes drawn out to the side the wind goes to."""
    parts = [lathe([(t * 0.022, 0), (t * 0.012, t * 0.9)], 4, mat='wood', tint=96)]
    lee = r.uniform(0.6, 1.3)
    for k in range(r.integers(4, 7)):
        y = 0.45 + 0.5 * (k + r.uniform(0, 0.6)) / 6
        w = t * (0.25 - 0.2 * (y - 0.45)) * r.uniform(0.7, 1.1)
        side = lee * (1 if k % 3 else -0.7)
        parts.append(lathe([(0, 0), (1, 0.05), (0.7, 0.2), (0, 0.32)], 6, r.uniform(0, 6), mat='wood', tint=r.integers(100, 124)).moved(scale=(w, w * 0.55, w * 0.7)).moved((side * w * 0.55, t * y, r.uniform(-0.1, 0.1) * t)))
    return join(parts)


def oak(t, r) -> Mesh:
    """A round crown on a short stem."""
    parts = [lathe([(t * 0.05, 0), (t * 0.03, t * 0.5)], 4, mat='wood', tint=96)]
    for _ in range(3):
        w = t * r.uniform(0.2, 0.3)
        parts.append(lathe([(0, -0.8), (0.8, -0.5), (1, 0.1), (0.7, 0.7), (0, 0.95)], 6, r.uniform(0, 6), mat='wood', tint=r.integers(120, 146)).moved(scale=(w, w * 0.9, w)).moved((r.uniform(-0.22, 0.22) * t, t * r.uniform(0.55, 0.78), r.uniform(-0.15, 0.15) * t)))
    return join(parts)


def dead(t, r) -> Mesh:
    """What the lightning left of one."""
    return lathe([(t * 0.035, 0), (t * 0.012, t * 0.75)], 4, mat='wood', tint=90).moved(roll=r.uniform(-0.12, 0.12))


def seen(x, z, h, seen_from) -> tuple[np.ndarray, np.ndarray]:
    """What one sees of a ground who stands at (x, z, height) `seen_from`: metres each place lies under the line of what rises behind it (nothing on the line itself), and metres it is hidden under the line of what stands before it (less than nothing: it is seen)."""
    away = np.hypot(x - seen_from[0], z - seen_from[1])
    up = (h - seen_from[2]) / away
    ahead = np.flip(np.maximum.accumulate(np.flip(np.pad(up, ((0, 1), (0, 0)), constant_values=-9), 0), 0), 0)[1:]  # (the rows go away from him backwards)
    back = np.copy(up)
    for k in range(1, 14):
        back[k:] = np.maximum(back[k:], up[:-k])
    return (back - up) * away, (ahead - up) * away


def trees(x, z, h, cell, r, n, where, tall=(12, 22), firs=0.55, pines=0.06, seen_from=(0, 700, 10), crest=0.4) -> Mesh:
    """Single trees standing up out of a wood: `crest` of them along its skylines, as they are seen from the realm, so that its line against the sky is ragged with them; the rest down the slopes that look toward it, plain, tip behind tip."""
    parts = []
    under, hidden = seen(x, z, h, seen_from)
    line = np.argwhere(where & (under < 5) & (hidden < 6))
    face = np.argwhere(where & (hidden < 8))
    for k in range(n):
        high = k < n * crest
        i, j = (line if high else face)[r.integers(0, len(line if high else face))]
        a, t = r.random(), r.uniform(*tall)
        if high:
            m = pine(t * r.uniform(1.3, 1.6), r) if a < pines else dead(t * 1.2, r) if a < pines * 1.5 else fir(t, r) if r.random() < firs else oak(t * 0.85, r)
        elif r.random() < firs:
            m = lathe([(t * 0.24, 0), (t * 0.13, t * 0.5), (0, t)], 5, r.uniform(0, 6), mat='wood', tint=r.integers(106, 124))
        else:
            m = lathe([(t * 0.3, t * 0.2), (t * 0.3, t * 0.55), (0, t * 0.85)], 5, r.uniform(0, 6), mat='wood', tint=r.integers(118, 138))
        parts.append(m.moved((x[i, j] + r.uniform(-cell, cell) / 2, h[i, j] - 3, z[i, j] + r.uniform(-cell, cell) / 2)))
    return join(parts)


def ring_of(r, at, ground_at, across, tall, n, wide) -> list[Mesh]:
    """A ring of tall stones about `at` and the table of rock within it. They stand so that from the realm each is seen between two others: as many, and as evenly, as the tale has them against the sky."""
    parts = [box(across * 0.42, tall * 0.22 + 3, across * 0.24, mat='rock', tint=80).moved((at[0], ground_at(*at) - 3, at[1]))]
    for k in range(n):
        u = (k + 0.5) / n * 2 - 1
        t = tall * r.uniform(0.9, 1.1) * (0.5 if k == n // 3 else 1)
        px, pz = at[0] + u * across, at[1] + (1 - u * u) ** 0.5 * across * 0.45 * (1 if k % 2 else -1)
        parts.append(box(wide * r.uniform(0.85, 1.15), t + 5, wide * 0.8, top=0.72, mat='rock', tint=88).moved((px, ground_at(px, pz) - 5, pz), yaw=r.uniform(-0.4, 0.4), roll=r.uniform(-0.07, 0.07)))
    return parts


def brow(x, z, h, px, pz, deep, seen_from) -> float:
    """How far up a round hill at (px, pz) its line against the sky runs, as one sees it from `seen_from`: nearer than its top (which the hill itself hides)."""
    j = np.argmin(np.abs(x[0] - px))
    up = (h[:, j] - seen_from[2]) / np.hypot(x[:, j] - seen_from[0], z[:, j] - seen_from[1])
    return float(z[np.argmax(np.where(np.abs(z[:, j] - pz) < deep, up, -9)), j])


def dome_at(x, z, px, pz, rx, rz, h, flat=2.2):
    d = np.hypot((x - px) / rx, (z - pz) / rz)
    return h * np.clip(1 - d ** flat, 0, 1) ** 1.5


@form('hills_dunwich', sides=(0, -30))
def hills_dunwich():
    """'The summits are too rounded and symmetrical to give a sense of comfort and naturalness, and sometimes the sky silhouettes with especial clearness the queer circles of tall stone pillars with which most of them are crowned.'"""
    step(40)
    r = np.random.default_rng(31)
    x, z = places(2300, 1300, 10)
    # (where, how broad, how high; and its ring: how far across, its stones' height, how many, how broad each)
    tops = [(250, 190, 430, 250, 158, (40, 18, 8, 5)), (-330, 60, 300, 220, 104, (27, 14, 7, 4.6)), (-770, 120, 330, 250, 132, (34, 16, 7, 5.6)), (-90, -260, 300, 230, 150, (40, 21, 7, 7)), (860, 20, 300, 230, 140, (38, 18, 7, 6)),
            (-520, -420, 330, 260, 205, (52, 27, 7, 9)), (560, -470, 340, 260, 215, (54, 28, 7, 9)), (70, 330, 210, 120, 38, None), (-560, 330, 240, 120, 46, None), (690, 320, 230, 110, 44, None)]
    h = np.zeros_like(x)
    for px, pz, rx, rz, top, _ in tops:
        n = dome_at(x, z, px, pz, rx, rz, top, 2.0)
        k = 16.0
        q = np.clip(0.5 + 0.5 * (h - n) / k, 0, 1)
        h = n * (1 - q) + h * q + k * 0.5 * q * (1 - q)
    h = h + 2.5 * grid2(x, z, 150.0, 3, 6) * smoothstep(0, 20, h)
    # the woods come up them so far and no farther, and their heads are bare
    share = np.max([h / top * (np.hypot((x - px) / rx, (z - pz) / rz) < 1) for px, pz, rx, rz, top, _ in tops], axis=0)
    wooded = (share + 0.16 * grid2(x, z, 170.0, 3, 9) + 0.05 * grid2(x, z, 40.0, 2, 4) < 0.62) & (h > 3)
    mat = np.where(wooded, MAT['wood'], MAT['turf'])
    hh = h + np.where(wooded, 9 + 4 * grid2(x, z, 26.0, 2, 4), 0) * smoothstep(0, 12, h)
    parts = [ground(x, z, hh - 4, 10, mat, tint=0.35 * grid2(x, z, 120.0, 3, 5)), trees(x, z, hh, 10, r, 5200, wooded & (h > 8), (11, 20), 0.35, 0.03, (0, 620, 10), 0.22)]
    fires = []
    at = RegularGridInterpolator((z[:, 0], x[0]), h - 4)
    for px, pz, rx, rz, top, ring in tops:
        if not ring:
            continue
        on = brow(x, z, h, px, pz, rz * 0.8, (0, 740, 10)) - ring[0] * 0.3
        parts += ring_of(r, (px, on), lambda u, v: float(at((v, u))), *ring)
        if (px, pz) in ((250, 190), (-90, -260)):  # the hill-noises' nights: a fire within the ring
            fires.append((float(px), float(at((on, px))) + 4, on))
    for f in fires:
        parts.append(lathe([(3.6, 0), (4.4, 3), (2.2, 8), (0, 12)], 7, mat='glow').moved(f))
    return evened(join(parts), 20, 0.06), {'marks': [{'name': 'fire', 'bone': 0, 'at': f, 'size': 14} for f in fires]}


@form('ridges_vermont', sides=(0, -30))
def ridges_vermont():
    """'The wild, half-deserted hills of Vermont... tall and lonely, where dark forests of oak and pine come down': the near ridge black with its firs and broken by one gap, another in the gap, and behind them the domed mountain no road goes to, bald, with the stones on it nobody raised."""
    step(40)
    r = np.random.default_rng(13)
    x, z = places(2300, 1300, 10)
    h = np.zeros_like(x)
    bend = 55 * grid2(x, z, 420.0, 3, 2)
    along = x[:1]

    def ridge(pz, line, wide, rough, seed):
        crest = np.interp(along, *zip(*line)) + rough * grid2(along, along * 0 + seed * 91.0, 260.0, 4, seed + 40)
        return crest * np.clip(1 - np.abs((z + bend - pz) / wide) ** 1.6, 0, 1) ** 1.15
    for one in ((170, [(-1150, 90), (-760, 120), (-420, 172), (-180, 150), (40, 84), (190, 20), (300, 26), (480, 110), (760, 150), (1150, 90)], 170, 44, 1),
                (-130, [(-1150, 190), (-500, 205), (-150, 150), (60, 104), (250, 120), (470, 205), (1150, 230)], 190, 50, 2)):
        h = np.maximum(h, ridge(*one))
    far = [(180, -440, 420, 240, 262), (-420, -470, 480, 230, 300), (760, -460, 440, 230, 310)]
    for t in far:
        h = np.maximum(h, dome_at(x, z, *t, 1.9))
    h *= smoothstep(0, 0.1, 0.5 - np.abs(x / 2300))
    h = erode(np.zeros_like(h), 10, 16, k=0.009, power=0.5, steep=1.6, soft=0.03, seed=5, start=h + 7 * grid2(x, z, 150.0, 4, 6))
    bald = (z < -300) & (h > 205 + 22 * grid2(x, z, 120.0, 3, 8))
    mat = np.where(bald, MAT['turf'], MAT['wood'])
    hh = h + np.where(bald, 0, 11 + 5 * grid2(x, z, 26.0, 2, 4)) * smoothstep(0, 14, h)
    parts = [ground(x, z, hh - 4, 10, mat, tint=0.4 * grid2(x, z, 110.0, 3, 5)), trees(x, z, hh, 10, r, 3600, (~bald) & (h > 10), (13, 27), 0.8, 0.1, (0, 620, 10), 0.72)]
    at, on = RegularGridInterpolator((z[:, 0], x[0]), h), brow(x, z, h, 180, -440, 220, (0, 740, 10))
    for k, (dx, t) in enumerate(((-62, 26), (-30, 34), (-6, 22), (26, 38), (40, 30))):
        parts.append(box(11, t + 8, 9, top=0.66, mat='rock', tint=80).moved((180 + dx, float(at((on, 180 + dx))) - 10, on - 6 * (k % 2)), yaw=r.uniform(-0.5, 0.5), roll=r.uniform(-0.12, 0.12)))
    return evened(join(parts), 26, 0.04), {}  # (a wood by night is one dark thing: only its line against the sky has trees in it)


@form('hills_miskatonic', sides=(0,))
def hills_miskatonic():
    """The hills up the river: 'West of Arkham the hills rise wild, and there are valleys with deep woods that no axe has ever cut.'"""
    r = np.random.default_rng(23)
    x, z = places(1700, 460, 9)
    h = np.zeros_like(x)
    for _ in range(26):
        px, pz = r.uniform(-760, 760), r.uniform(-170, 150)
        t = r.uniform(40, 130) * (1 - 0.35 * pz / 170)
        n = dome_at(x, z, px, pz, t * r.uniform(1.6, 2.6), t * r.uniform(1.1, 1.8), t, 1.8)
        h = np.maximum(h, n)
    h = erode(np.zeros_like(h), 9, 26, k=0.013, power=0.5, steep=1.5, soft=0.04, seed=7, start=h + 7 * grid2(x, z, 130.0, 4, 6))
    wooded = (grid2(x, z, 120.0, 4, 9) > -0.12) & (h > 4)
    hh = h + np.where(wooded, 8 + 6 * grid2(x, z, 16.0, 2, 4), 0) * smoothstep(0, 12, h)
    return evened(join([ground(x, z, hh - 4, 9, np.where(wooded, MAT['wood'], MAT['turf']), tint=0.5 * grid2(x, z, 90.0, 3, 5)), trees(x, z, hh, 9, r, 3000, wooded & (h > 12), (11, 20), 0.45, 0.05, (0, 800, 10), 0.3)]), 8, 0.15), {}
