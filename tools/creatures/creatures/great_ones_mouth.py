"""
The Great One's mouth cut open: the head Tripo made has its lips shut in one skin, and "the voices of earth's gods are high and wild". The
finished mesh is cut along the line between the lips and a dark pocket sewn in behind it, as Hypnos's was (hypnos_mouth.py).

    parted(P, T)      the mesh with its lips cut apart
    inside(points)    how much each point is of the mouth's inside, for the paint
"""

from __future__ import annotations

import numpy as np

import hypnos_mouth as knife

LINE = 3.8112  # the line between the lips, metres up; it is all but level from corner to corner
CORNER = 0.047  # its corners, across from the middle
DEEP, HALF, APART = 0.050, 0.0045, 0.0004  # how far back the pocket goes; its roof and its floor, shut, from the line; the lips from it


def lip(x):
    """How far ahead the crease between the lips stands at `x` (measured on the drawn head)."""
    return np.interp(np.abs(np.asarray(x, float)), [0.0, 0.010, 0.020, 0.030, 0.036, 0.042, 0.048, 0.054, 0.060],
                     [0.2597, 0.2590, 0.2563, 0.2497, 0.2445, 0.2392, 0.2342, 0.2272, 0.2195])


def parted(P, T):
    return knife.parted(P, T, LINE, CORNER, lip, DEEP, HALF, APART)


def inside(points):
    p = np.asarray(points, float)
    deep = lip(p[..., 0]) - p[..., 2]
    t = np.clip((deep - 0.003) / 0.007, 0.0, 1.0)
    return (t * t * (3 - 2 * t) * (np.abs(p[..., 1] - LINE) < HALF + 0.003) * (np.abs(p[..., 0]) < CORNER) * (p[..., 2] > lip(0.0) - DEEP - 0.015))
