"""
Pickman's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

from wear_retouch import ramp

LEFT, RIGHT = np.array([0.0400, 0.8785], np.float32), np.array([-0.0422, 0.8785], np.float32)  # the middle of each eye with its lids, across and up


def _pickman(p):
    """“bloodshot eyes”, “the mould-caked body”, “a kind of unpleasant rubberiness” (Pickman's Model). His left eye came with a white window in it and the right one
    bloodshot: the right one is on both. And all he turns up to the sky, and the whole of his back, came the blue-white of plaster, on a body olive before and
    below: it takes the olive too, each place as light as it was. His nose and lips, his ears, his claws and the raw of his throat stay."""
    q, n = p.at
    across = np.array([-1.0, 1.0], np.float32)
    near = (np.linalg.norm(q[..., :2] - RIGHT, axis=-1) < 0.03) & (n[..., 2] > 0.0) & (q[..., 2] > 0.0)
    points, ways = q[near], n[near]
    tree = cKDTree(points[:, :2])

    def other(at, _):
        _, k = tree.query(RIGHT + (at[:, :2] - LEFT) * across, workers=-1)
        return points[k], ways[k]
    front = ramp(0.0, 0.2, n[..., 2]) * ramp(0.03, 0.05, q[..., 2])
    p.taken(p.ball((*LEFT, 0.08), (0.0155, 0.0120, 0.08), 0.35) * front, other)
    a, b = p.ab[..., 0], p.ab[..., 1]
    muzzle = p.ball((0.0, 0.845, 0.125), (0.055, 0.050, 0.075), 0.35)
    cold = ramp(0.030, -0.004, b) * ramp(0.022, 0.006, a) * ramp(0.26, 0.38, p.L) * (1.0 - muzzle)
    p.dye((140, 141, 100), 0.62, cold)


MENDED = {'pickman': _pickman}
