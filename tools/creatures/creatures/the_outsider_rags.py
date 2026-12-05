"""
The Outsider's jacket below its hips, made by hand on the finished body (the_outsider.extras): its "moldy, disintegrating apparel"
("The Outsider"), as its frames draw it, a jacket hanging open to the thighs: two front quarters parted, and the back, each two-sided and
riding its skirt bone, their hems rotted ragged (each point of the hem at a height of its own). Nothing else.
"""

from __future__ import annotations

import numpy as np

import the_outsider as body

S = body.S
Z = -0.014 * S  # the middle of the hips, from before to behind


def _flap(rows, around, bones, ragged, back=False):
    """A skirt of the jacket: rows of points round the hips (each a height, its half breadths across and along, and the bone it rides),
    `around` the angles across it (0 straight ahead, + to its left); the last row's points raised by `ragged` (one a column), its hem
    rotted away; two-sided, each side on points of its own (as Muñoz's coat)."""
    pts, names = [], []
    last = len(rows) - 1
    for r, ((y, ax, az), bone) in enumerate(zip(rows, bones)):
        for i, a in enumerate(around):
            t = np.radians(a + (180.0 if back else 0.0))
            lift = ragged[i] * (r / last)
            pts.append((ax * np.sin(t), y + lift, az * np.cos(t) + Z))
            names.append(bone)
    pts = np.array(pts)
    n = len(around)
    tris = []
    for r in range(len(rows) - 1):
        for i in range(n - 1):
            a, b, c, d = r * n + i, r * n + i + 1, (r + 1) * n + i, (r + 1) * n + i + 1
            tris += [(a, c, b), (b, c, d)]  # (facing out, as the coat's)
    tris = np.array(tris)
    inward = (pts - [0.0, 0.0, Z]) * [0.96, 1.0, 0.96] + [0.0, 0.0, Z]
    return {'points': np.concatenate([pts, inward]), 'tris': np.concatenate([tris, tris[:, ::-1] + len(pts)]), 'bones': names + names}


ROWS = [(0.93 * S, 0.17, 0.13), (0.82 * S, 0.188, 0.15), (0.7 * S, 0.196, 0.158)]
BACK = [(0.93 * S, 0.17, 0.152), (0.82 * S, 0.188, 0.172), (0.7 * S, 0.196, 0.18)]


def skirts():
    """The two front quarters, parted over the trousers, and the back, from the side seams round; each hem rotted to rags."""
    left = _flap(ROWS, (24.0, 44.0, 64.0, 84.0, 104.0), ['hips', 'tailL', 'tailL'], (0.06, 0.0, 0.08, 0.02, 0.05))
    right = _flap(ROWS, (-104.0, -84.0, -64.0, -44.0, -24.0), ['hips', 'tailR', 'tailR'], (0.03, 0.09, 0.0, 0.05, 0.1))
    back = _flap(BACK, (-80.0, -40.0, 0.0, 40.0, 80.0), ['hips', 'tailB', 'tailB'], (0.02, 0.07, 0.0, 0.1, 0.04), back=True)
    return [left, right, back]
