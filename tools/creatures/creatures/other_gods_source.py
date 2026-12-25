"""
The Other Gods' flesh as Tripo AI made it (docs/creature_models/other_gods.md, "Tripo"): the body `a5`, not rigged, a bloated sack of wet
black hide on two stumps whose one thick neck curls forward and down and ends blunt, with nothing on it; and the paw `q3`, one blunt paddle
of flesh, black without and dead pink within. The body is brought here to the size of the sheet (5.4 m to the top of its bow), turned to
face ahead, set over its capsule, and its feet, which are to be far too large for it, drawn out and turned forward. A string of its melted
hide that ran down to the ground behind its left leg is cut away (`LEG`). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from region_skin import smooth

ID = 'other_gods'
HEIGHT = 5.4
FACING = 37.0  # degrees the download is turned by to face ahead
ACROSS, AHEAD = 0.92, 0.22  # its breadth against its height, and how far ahead of the download's middle its capsule's is
FEET = {'L': (1.12, 0.10), 'R': (-1.12, 0.06)}  # the middle of each foot as made, across and through (metres, after the above)
GROWN = 1.24  # how much larger each foot is made
TOED = 24.0  # degrees each is turned in: both as made were splayed outward
CLOSER = 0.10  # and how much nearer each other they stand

LEG = (  # its left leg and foot, for the string of hide that ran down behind it to the ground: height, middle (across, through) and half its breadth and depth: what stands out of this is cut
    (0.00, 0.88, 0.07, 0.86, 0.98), (0.45, 0.90, -0.03, 0.82, 0.90), (0.80, 0.88, -0.10, 0.66, 0.74), (1.25, 0.86, -0.08, 0.68, 0.90), (1.60, 0.80, -0.05, 0.86, 1.25))

_MADE = {}


def _feet(p):
    """The feet drawn out about their own middles and turned in, the leg above each going over into the body."""
    out = p.copy()
    for s, (x, z) in FEET.items():
        side = 1.0 if s == 'L' else -1.0
        on = smooth(0.12, 0.40, p[:, 0] * side)
        k = smooth(1.05, 0.30, p[:, 1]) * on
        a = np.radians(-side * TOED) * k
        size = 1.0 + (GROWN - 1.0) * k
        dx, dz = (p[:, 0] - x) * size, (p[:, 2] - z) * size
        q = np.stack([x + dx * np.cos(a) + dz * np.sin(a) - side * CLOSER * k, p[:, 1], z - dx * np.sin(a) + dz * np.cos(a)], 1)
        out += (q - p) * (on > 0)[:, None]
    return out


def grown(p):
    """A point of the download, already of its height, where the model has it."""
    a = np.radians(FACING)
    q = p @ np.array([[np.cos(a), 0.0, np.sin(a)], [0.0, 1.0, 0.0], [-np.sin(a), 0.0, np.cos(a)]]).T
    return _feet(q * [ACROSS, 1.0, ACROSS] + [0.0, 0.0, AHEAD])


def made():
    """The body at the model's size, its texture with it (tripo.Body)."""
    if 'body' not in _MADE:
        b = tripo.Body(ID, HEIGHT)
        b.P = grown(b.P)
        _MADE['body'] = b
    return _MADE['body']


def paw():
    """The paw as made, a metre long: its wrist up, its palm ahead (+z)."""
    if 'paw' not in _MADE:
        _MADE['paw'] = tripo.Body(ID + '_paw', 1.0)
    return _MADE['paw']


class Sleeve:
    """The straight stretch of the generated arm (`p1`) between two heights, about the line through its own middles: what one_skin.Relief
    unrolls. (tube_dress.Tube tells a ring by the way over the skin, which these folds lengthen unevenly.)"""

    LOW, HIGH = 0.40, 0.93

    def __init__(self):
        self.body = tripo.Body(ID + '_arm', 1.0)
        P = self.body.P[(self.body.P[:, 1] > self.LOW - 0.02) & (self.body.P[:, 1] < self.HIGH + 0.02)]
        v = P[:, 1].copy()
        for _ in range(3):
            c, d = self._line(P, v)
            v = v + ((P - c) * d).sum(1) / (d * d).sum(1)
        c, d = self._line(P, v)
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        side = np.cross(d, [0.0, 0.0, 1.0])
        side /= np.linalg.norm(side, axis=1, keepdims=True)
        off = P - c
        x, y, u = (off * side).sum(1), (off * np.cross(d, side)).sum(1), (self.HIGH - v) / (self.HIGH - self.LOW)
        keep = (u >= 0.0) & (u <= 1.0)
        self.P, self.x, self.y, self.u = P[keep], x[keep], y[keep], u[keep]
        self.r = np.hypot(self.x, self.y)
        rows = np.clip((self.u * 24).astype(int), 0, 23)
        g = np.array([np.median(self.r[rows == i]) for i in range(24)])
        self._girth = np.convolve(np.pad(g, 2, mode='edge'), np.ones(5) / 5, 'valid')

    @staticmethod
    def _line(P, v):
        """The line through the middles of its rings at `v`, and the way it goes."""
        edges = np.linspace(v.min(), v.max(), 25)
        mids, at = [], []
        for a, b in zip(edges[:-1], edges[1:]):
            q = P[(v >= a) & (v < b)]
            mids.append((q.min(0) + q.max(0)) / 2)
            at.append((a + b) / 2)
        f = [np.polyfit(at, np.array(mids)[:, k], 3) for k in range(3)]
        return np.stack([np.polyval(c, v) for c in f], 1), np.stack([np.polyval(np.polyder(c), v) for c in f], 1)

    def own_girth(self, u):
        return np.interp(u, (np.arange(24) + 0.5) / 24, self._girth)

    def colour(self, points):
        return self.body.colour(points)
