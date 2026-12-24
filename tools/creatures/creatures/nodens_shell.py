"""
The shell Nodens rides in (docs/creature_models/nodens.md, Phase 21a: "a vast crenulate shell"). Tripo AI made a scallop open like a box, its rim
heaped with barnacles; what he stands in is its lower valve alone. A collapse of that surface kept the barnacles and lost the ribs, so it is laid
again as such a shell grows: a fan of rays from the hinge, one on each rib's crest, one in each furrow and one between, the rims of growth across
them. Every place on it is Tripo's own surface, read there (outside, inside, how far the rim stands out); its ribs are drawn a little deeper, for
the game's far pictures. The upper valve is left out where the hinge is, and the fan closes the wall there. In the shell's own frame: its lowest
point at nought, the hinge behind; metres.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter1d

HINGE = np.array([0.0, -0.74])  # where the fan starts: (across, ahead)
TOP = 0.80  # above this is only the upper valve
OPEN = 89.0  # how far to each side the fan opens, degrees
DEEPER, OUT = 0.55, 0.028  # how much more a rib stands out than it did, and how far its end stands out of the rim, of the ray's length
RINGS = {0: (0.10, 0.22, 0.35, 0.48, 0.60, 0.71, 0.81, 0.89, 0.95, 1.0), 1: (0.13, 0.32, 0.52, 0.70, 0.84, 0.94, 1.0), 2: (0.22, 0.55, 0.84, 1.0)}
THICK = (0.17, 0.075)  # no thicker than this, at the floor he stands on and in the walls toward the hinge
LIP = 0.985  # the rim's inner edge, of the ray's length


def _fan(P):
    q = P[:, [0, 2]] - HINGE
    return np.degrees(np.arctan2(q[:, 0], q[:, 1])), np.hypot(q[:, 0], q[:, 1])


class Read:
    """The generated surface read in the fan's own places."""

    def __init__(self, P):
        on = P[:, 1] < TOP
        self.y = P[on, 1]
        self.a, self.r = _fan(P[on])
        self.turns = np.arange(-OPEN, OPEN + 0.1, 1.0)
        self.far = gaussian_filter1d(np.array([np.quantile(self.r[np.abs(self.a - a) < 1.2], 0.998) for a in self.turns]), 1.0)

    def at(self, a, t, q, wide=1.3, deep=0.028):
        """The height of the surface at bearing `a`, `t` of the way to the rim: the `q` quantile of what is there."""
        far = np.interp(a, self.turns, self.far)
        for grown in (1.0, 1.6, 2.5, 4.0):
            on = (np.abs(self.a - a) < wide * grown) & (np.abs(self.r - t * far) < deep * grown)
            if on.sum() > 12:
                return float(np.quantile(self.y[on], q))
        raise SystemExit(f'nodens_shell: nothing of the shell at bearing {a:.0f}, {t:.2f} of the way out')

    def rays(self):
        """The bearings of the ribs' crests and furrows in turn: [(bearing, +1 a crest, -1 a furrow)]."""
        rows = np.array([[self.at(a, t, 0.05) for a in self.turns] for t in (0.62, 0.72, 0.82, 0.90)])
        relief = (rows - gaussian_filter1d(rows, 9.0, axis=1)).mean(0)
        relief = gaussian_filter1d(relief, 1.3)
        turns = np.flatnonzero(np.diff(np.sign(np.diff(relief))) != 0) + 1
        out = []
        for i in turns:
            kind = 1.0 if relief[i] < relief[i - 1] else -1.0  # (a rib stands down and out of the bowl)
            a = float(self.turns[i])
            if abs(a) > OPEN - 3.0:
                continue
            if out and (a - out[-1][0] < 3.0 or out[-1][1] == kind):
                continue
            out.append((a, kind))
        return [(-OPEN, 0.0), *out, (OPEN, 0.0)]


def levels(P):
    """The shell at each level of detail: {P0, T0, P1, ...}."""
    read = Read(P)
    rays = read.rays()
    between = [((a + b) / 2, (k + j) / 2) for (a, k), (b, j) in zip(rays, rays[1:])]
    fine = sorted([*rays, *between])
    print(f'  the shell: {sum(k > 0 for _, k in rays)} ribs', flush=True)
    out = {}
    for level, rings in RINGS.items():
        out[f'P{level}'], out[f'T{level}'] = _laid(read, fine if level == 0 else rays, rings)
    return out


def _laid(read, rays, rings):
    turns, kinds = np.array([a for a, _ in rays]), np.array([k for _, k in rays])
    n, m = len(rays), len(rings)
    far = np.interp(turns, read.turns, read.far) * (1.0 + OUT * kinds)
    under = np.array([[read.at(a, min(t, 0.97), 0.05) for t in rings] for a in turns])
    inside = np.array([[read.at(a, min(t, 0.95), 0.72) for t in rings] for a in turns])
    behind = np.clip((np.abs(turns) - 38.0) / 22.0, 0.0, 1.0)[:, None]  # (0 before, 1 toward the hinge, where the reading takes in the upper valve)
    under = under + behind * (gaussian_filter1d(under, 1.6, axis=0, mode='nearest') - under)
    under = np.where(np.arange(m) >= under.argmin(1)[:, None], np.maximum.accumulate(np.where(np.arange(m) >= under.argmin(1)[:, None], under, -1.0), axis=1), under)
    inside = np.minimum(inside, under + THICK[0] + behind * (THICK[1] - THICK[0]))
    for sheet in (under, inside):  # (each rib deeper than it was read)
        smooth = gaussian_filter1d(sheet, 2.2, axis=0, mode='nearest')
        sheet += DEEPER * (sheet - smooth) - 0.010 * kinds[:, None] * np.clip(np.asarray(rings) - 0.3, 0.0, 1.0)
    rim = np.array([read.at(a, 0.965, 0.90) for a in turns])
    rim = np.minimum(rim, 0.67 + 0.00035 * np.abs(turns))  # (what stands higher, toward the hinge, is the upper valve's)
    rim = 0.5 * rim + 0.5 * gaussian_filter1d(rim, 3.0, mode='nearest') + 0.024 * kinds
    inside = np.minimum(inside, rim[:, None] - 0.004)
    under = np.minimum(under, rim[:, None] - 0.040)
    under[:, -1], inside[:, -1] = rim - 0.022, rim
    inside[:, :-1] = np.maximum(inside[:, :-1], under[:, :-1] + 0.030)
    ways = np.stack([np.sin(np.radians(turns)), np.cos(np.radians(turns))], 1)

    def sheet(heights, lip):
        out = []
        for i in range(n):
            for j, t in enumerate(rings):
                x, z = HINGE + ways[i] * far[i] * t * (lip if j == m - 1 else 1.0)
                out.append((x, heights[i, j], z))
        return out
    back = float(np.interp(0.0, turns, under[:, 0])) + 0.26  # (the hinge: where the valve is lowest behind him)
    pts = [*sheet(under, 1.0), *sheet(inside, LIP), (HINGE[0], back - 0.03, HINGE[1] - 0.012), (HINGE[0], back, HINGE[1] + 0.03)]
    o, i_, a, b = 0, n * m, 2 * n * m, 2 * n * m + 1
    tris = []
    for i in range(n - 1):
        tris += [(a, o + i * m, o + (i + 1) * m), (b, i_ + (i + 1) * m, i_ + i * m)]
        for j in range(m - 1):
            p, q = i * m + j, (i + 1) * m + j
            tris += [(o + p, o + p + 1, o + q + 1), (o + p, o + q + 1, o + q), (i_ + p, i_ + q + 1, i_ + p + 1), (i_ + p, i_ + q, i_ + q + 1)]
        p, q = i * m + m - 1, (i + 1) * m + m - 1
        tris += [(o + p, i_ + p, i_ + q), (o + p, i_ + q, o + q)]
    for i, flip in ((0, False), (n - 1, True)):  # (the wall behind, where the fan's two sides end)
        wall = [(a, b, i_ + i * m), (a, i_ + i * m, o + i * m)]
        wall += [t for j in range(m - 1) for t in ((o + i * m + j, i_ + i * m + j, i_ + i * m + j + 1), (o + i * m + j, i_ + i * m + j + 1, o + i * m + j + 1))]
        tris += [t[::-1] if flip else t for t in wall]
    return np.array(pts), np.array(tris, int)[:, ::-1]
