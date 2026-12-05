"""
Charles le Sorcier's tunic below the waist, made by hand on the finished body (charles_le_sorcier.extras): the "long mediaeval tunic of
dark colour" ("The Alchemist") falling from the hips to above his ankles in four widening panels round him, before, behind and at each
side, each two-sided and riding its skirt bone; the thighs push the front and the back as he strides (biped.Rig), and the sides a
little. His figure is "almost lost within the voluminous folds of his peculiar garment": the skirts stand well off the legs.
"""

from __future__ import annotations

import numpy as np

import biped
import charles_le_sorcier as body

S = body.S
Z = -0.01 * S  # the middle of the hips, from before to behind


def _flap(rows, around, bones, back=False, inset=1.0):
    """A panel of the skirts: rows of points round the hips (each a height, its half breadths across and along, and the bone it rides),
    `around` the angles across it (0 straight ahead, + to his left), two-sided, each side on points of its own (as Muñoz's coat);
    `inset` draws a side panel a hair within the front and the back where they overlap, so the two never fight for a pixel."""
    pts, names = [], []
    for (y, ax, az), bone in zip(rows, bones):
        for a in around:
            t = np.radians(a + (180.0 if back else 0.0))
            pts.append((ax * inset * np.sin(t), y, az * inset * np.cos(t) + Z))
            names.append(bone)
    pts = np.array(pts)
    n = len(around)
    tris = []
    for r in range(len(rows) - 1):
        for i in range(n - 1):
            a, b, c, d = r * n + i, r * n + i + 1, (r + 1) * n + i, (r + 1) * n + i + 1
            tris += [(a, c, b), (b, c, d)]  # (facing out, as the coat's)
    tris = np.array(tris)
    inward = (pts - [0.0, 0.0, Z]) * [0.965, 1.0, 0.965] + [0.0, 0.0, Z]
    return {'points': np.concatenate([pts, inward]), 'tris': np.concatenate([tris, tris[:, ::-1] + len(pts)]), 'bones': names + names}


# the skirts' rows: from the hips, widening to the hem above the ankles (each a height, its half breadths)
ROWS = [(0.92 * S, 0.19, 0.162), (0.68 * S, 0.236, 0.206), (0.45 * S, 0.266, 0.236), (0.22 * S, 0.29, 0.258)]


def _cut(name, around):
    """A panel's rows cut again at the knee, where the skirt folds, its angles across, and the bone each row rides (biped.skirt_rows)."""
    rows, bones = biped.skirt_rows(ROWS, body.TAILS, name)
    return rows, around, bones


def skirts():
    """The four panels: the front and the back over the legs, the two sides between, overlapping each a little."""
    front = _flap(*_cut('tailF', (-52.0, -26.0, 0.0, 26.0, 52.0)))
    back = _flap(*_cut('tailB', (-52.0, -26.0, 0.0, 26.0, 52.0)), back=True)
    left = _flap(*_cut('tailL', (40.0, 65.0, 90.0, 115.0, 140.0)), inset=0.985)
    right = _flap(*_cut('tailR', (-140.0, -115.0, -90.0, -65.0, -40.0)), inset=0.985)
    return [front, back, left, right]
