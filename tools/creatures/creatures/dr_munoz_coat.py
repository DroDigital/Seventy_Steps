"""
Dr Muñoz's coat skirts, made by hand on the finished body (dr_munoz.extras): two front quarters parted over the trousers, and the back,
each two-sided and riding its skirt bone ("clad in somewhat formal dress of perfect cut and fit"). (2026-12-04: the knife, the brass
nozzle and the hose that were made here are gone with the canister: the tale gives him none of them.)
"""

from __future__ import annotations

import numpy as np

import dr_munoz as body

S = body.S


def _flap(rows, around, bones, back=False):
    """A skirt of the coat: rows of points round the hips (each a height, its half breadths across and along, and the bone it rides),
    `around` the angles across it (0 straight ahead, + to his left), two-sided, each side on points of its own (as the corpse's smock)."""
    pts, names = [], []
    for (y, ax, az), bone in zip(rows, bones):
        for a in around:
            t = np.radians(a + (180.0 if back else 0.0))
            pts.append((ax * np.sin(t), y, az * np.cos(t) - 0.012))
            names.append(bone)
    pts = np.array(pts)
    n = len(around)
    tris = []
    for r in range(len(rows) - 1):
        for i in range(n - 1):
            a, b, c, d = r * n + i, r * n + i + 1, (r + 1) * n + i, (r + 1) * n + i + 1
            tris += [(a, c, b), (b, c, d)]  # (facing out, as the smock's)
    tris = np.array(tris)
    inward = pts * [0.96, 1.0, 0.96]
    return {'points': np.concatenate([pts, inward]), 'tris': np.concatenate([tris, tris[:, ::-1] + len(pts)]), 'bones': names + names}


S = body.S


def skirts():
    """The coat's skirts below its button: two front quarters parted over the trousers, and the back, from the side seams round."""
    rows = [(0.905 * S, 0.172, 0.13), (0.8 * S, 0.192, 0.152), (0.715 * S, 0.2, 0.16)]
    left = _flap(rows, (5.0, 30.0, 55.0, 80.0, 102.0), ['hips', 'skirtL', 'skirtL'])
    right = _flap(rows, (-102.0, -80.0, -55.0, -30.0, -5.0), ['hips', 'skirtR', 'skirtR'])
    back = _flap([(0.905 * S, 0.172, 0.158), (0.8 * S, 0.192, 0.18), (0.715 * S, 0.2, 0.186)], (-76.0, -38.0, 0.0, 38.0, 76.0), ['hips', 'skirtB', 'skirtB'], back=True)
    return [left, right, back]
