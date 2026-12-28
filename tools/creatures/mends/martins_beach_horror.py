"""
The picture of the Horror at Martin's Beach (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

from wear_retouch import ramp

SIDES = (0.147, 0.523, 1.131), (-0.147, 0.523, 1.131)  # the two eyes the generator gave it, one on each cheek
BALL, LIDS = 0.034, 0.062  # how wide such an eyeball is, and how far the lids and the shade go about it
BROW, OUT = np.array([0.0, 0.6211, 1.1474]), np.array([0.0, 0.5822, 0.8131])  # the socket pressed into the middle of its brow (martins_beach_horror_body.py), and the way it looks
SOCKET = 0.078
GROWN = 1.32  # the one eye against each of the two


def _cheek(p, y, z, side):
    """Where the skin of the cheek on that `side` (1 its left, -1 its right) lies at a height and a way forward, and how it faces there."""
    q, n = p.at
    near = (q[..., 0] * side > 0.09) & (n[..., 0] * side > 0.25) & (np.abs(q[..., 1] - 0.56) < 0.17) & (np.abs(q[..., 2] - 1.10) < 0.17)
    on, way = q[near][::3], n[near][::3]
    _, k = cKDTree(on[:, 1:]).query(np.stack([y, z], 1), 24, workers=-1)
    faces = np.median(way[k], axis=1)
    return np.stack([np.median(on[k][..., 0], axis=1), y, z], 1), faces / np.linalg.norm(faces, axis=1, keepdims=True)


def _martins_beach_horror(p):
    """“its single, deep-set eye” (The Horror at Martin's Beach), and “a single eye, equally alight”: it came with two, at its sides. One of them is set in the
    socket of the brow, larger, its iris alight; the hide has closed over the places of both."""
    q = p.at[0]
    off = q - BROW
    up = np.cross(OUT, [1.0, 0.0, 0.0])
    across, along = off[..., 0], off @ up
    far = np.hypot(across, along)
    there = np.abs(off @ OUT) < 0.06

    def eye(points, ways):
        o = points - BROW
        return _cheek(p, SIDES[0][1] + (o @ up) / GROWN, SIDES[0][2] - o[:, 0] / GROWN, 1.0)

    p.taken(there * (1.0 - ramp(0.72 * SOCKET, SOCKET, far)), eye)
    ball = there * (1.0 - ramp(0.90 * BALL * GROWN, BALL * GROWN, far))
    iris = ball * ramp(0.09, 0.20, p.L)
    rays = np.arctan2(along, across)
    fibre = 0.88 + 0.12 * np.sin(23.0 * rays + 2.0 * np.sin(5.0 * rays))
    p.light(2.0 * fibre, iris).dye((176, 196, 92), 0.9, iris)
    for at in SIDES:
        p.healed(p.ball(at, LIDS * 1.12, 0.3), lambda points, ways, s=np.sign(at[0]): _cheek(p, points[:, 1] + 0.105, points[:, 2] - 0.045, s))


MENDED = {'martins_beach_horror': _martins_beach_horror}
