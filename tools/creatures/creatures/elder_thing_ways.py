"""
The Elder Thing's five ways round ("At the Mountains of Madness", ch. II: all of it is five-fold): the angles of the barrel's ridges, on which its arms, its
legs and its eyes stand, and of the furrows between them, in which its wings and its mouths do; the directions there; and a line in a plane through its axis,
which a limb runs along (`Path`). An angle is from ahead (+z) toward its left (+x).
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np
from scipy.spatial import cKDTree

RIDGES = tuple(radians(72.0 * k) for k in range(5))
FURROWS = tuple(radians(72.0 * k + 36.0) for k in range(5))
HALF = radians(36.0)


def rdir(ang):
    """Out from the axis at an angle, level."""
    return np.array([sin(ang), 0.0, cos(ang)], float)


def tdir(ang):
    """Across that, to the left of one who looks out along it."""
    return np.array([cos(ang), 0.0, -sin(ang)], float)


def pt_cyl(ang, r, y, tang=0.0):
    """The point at an angle, so far out, so high, and so far across."""
    return rdir(ang) * r + tdir(ang) * tang + np.array([0.0, y, 0.0])


def about(angle, r, y, across=0.0):
    """Many such points."""
    s, c = np.sin(angle), np.cos(angle)
    return np.stack(np.broadcast_arrays(s * r + c * across, np.asarray(y, float), c * r - s * across), -1)


def folded(points):
    """How far round from the nearest ridge each point is (toward the left: more than nothing)."""
    return (np.arctan2(points[:, 0], points[:, 2]) + HALF) % (2.0 * HALF) - HALF


class Path:
    """A line in a plane through the axis, by its points (how far out, how high): where it is at each length along it, and which way is up from it."""

    def __init__(self, *points):
        from scipy.interpolate import CubicSpline
        q = np.array(points, float)
        at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        fine = np.linspace(0.0, at[-1], 400)
        line = CubicSpline(at, q)(fine)
        self.at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        self.line, self.long = line, float(self.at[-1])
        way = np.gradient(line, self.at, axis=0)
        self.way = way / np.linalg.norm(way, axis=1, keepdims=True)

    def off(self, s, up):
        """Places `s` along it and `up` from it: how far out, how high."""
        s = np.asarray(s, float)
        q = np.stack([np.interp(s, self.at, self.line[:, k]) for k in (0, 1)], -1)
        w = np.stack([np.interp(s, self.at, self.way[:, k]) for k in (0, 1)], -1)
        w /= np.linalg.norm(w, axis=1, keepdims=True)
        q = q + w * (np.minimum(s, 0.0) + np.maximum(s - self.long, 0.0))[:, None]  # (past its ends it goes on straight)
        return q[:, 0] - w[:, 1] * up, q[:, 1] + w[:, 0] * up

    def of(self, r, y):
        """How far along it the point nearest to a place is."""
        return float(self.at[np.argmin(np.hypot(self.line[:, 0] - r, self.line[:, 1] - y))])

    def on(self, r, y):
        """How far along it places are, and how far up from it: the other way about of `off`."""
        q = np.stack([r, y], 1)
        i = cKDTree(self.line).query(q)[1]
        d, w = q - self.line[i], self.way[i]
        return self.at[i] + (d * w).sum(1), d[:, 1] * w[:, 0] - d[:, 0] * w[:, 1]
