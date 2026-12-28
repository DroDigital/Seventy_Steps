"""
The picture of the thing in Curwen's pits (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

from wear_retouch import ramp

FACE, OUT = np.array([0.1211, 0.7782, 0.2543]), np.array([0.31, -0.03, 0.95])  # the left of the two eyes the generator gave it, and the way it looks
THROAT, AHEAD = np.array([0.1010, 0.4830, 0.0900]), np.array([0.40, -0.10, 0.90])  # a hole in the bare flesh below its jaw, and how that lies: it is the pupil
LIDS = 0.052  # how far the lids go about an eye
SMALLER = 0.86  # the one in the throat against the one in the face
TURN = np.radians(-34.0)  # and it is set askew


def _frame(out):
    """The ways across and up a skin that faces `out`."""
    n = out / np.linalg.norm(out)
    across = np.cross([0.0, 1.0, 0.0], n)
    across /= np.linalg.norm(across)
    return across, np.cross(n, across), n


def _curwen(p):
    """“Nature had never made it in this form, for it was too palpably unfinished. The deficiencies were of the most surprising sort, and the abnormalities of
    proportion could not be described” (The Case of Charles Dexter Ward): one eye more opens in the raw flesh of its throat, where no eye should be."""
    q, n = p.at
    a, b, c = _frame(AHEAD)
    d, e, f = _frame(OUT)
    near = (np.linalg.norm(q - FACE, axis=-1) < 0.11) & (n @ f > 0.2)
    skin, ways = q[near], n[near]
    flat = cKDTree(np.stack([(skin - FACE) @ d, (skin - FACE) @ e], 1))

    def eye(points, _):
        o = (points - THROAT) / SMALLER
        x, y = o @ a, o @ b
        x, y = x * np.cos(TURN) - y * np.sin(TURN), x * np.sin(TURN) + y * np.cos(TURN)
        _, k = flat.query(np.stack([x, y], 1), 8, workers=-1)
        way = np.median(ways[k], axis=1)
        deep = np.median((skin[k] - FACE) @ f, axis=1)
        return FACE + x[:, None] * d + y[:, None] * e + deep[:, None] * f, way / np.linalg.norm(way, axis=1, keepdims=True)

    off = q - THROAT
    far = np.hypot(off @ a, (off @ b) * 1.15) / (LIDS * SMALLER)
    p.taken((np.abs(off @ c) < 0.05) * (1.0 - ramp(0.80, 1.0, far)), eye)


MENDED = {'curwen_pit_thing': _curwen}
