"""
Brown Jenkin's naked tail, made by hand on the finished body (brown_jenkin.extras): the swarm's rat's (rat_swarm.py), at its size; too
thin for the clay's grid. Its body has "the shape of a rat", and the tale gives the tail no other.
"""

from __future__ import annotations

import numpy as np


def tube(TAIL):
    """The naked tail: a three-sided tube down its bones, tapering to a point, each ring riding the bone it rests at."""
    rings, names = [], []
    radii = [0.0094, 0.008, 0.0064, 0.0048, 0.0034, 0.0018]
    for i, (p, r) in enumerate(zip(TAIL, radii)):
        p = np.asarray(p)
        ahead = np.asarray(TAIL[min(i + 1, 5)]) - np.asarray(TAIL[max(i - 1, 0)])
        ahead /= np.linalg.norm(ahead)
        side = np.cross([0.0, 1.0, 0.0], ahead)
        side /= np.linalg.norm(side)
        up = np.cross(ahead, side)
        for k in range(3):
            a = 2 * np.pi * k / 3 + np.pi / 2
            rings.append(p + r * (np.cos(a) * up + np.sin(a) * side))
            names.append(f'tail{min(i + 1, 5)}' if i < 5 else 'tail5')
    tris = []
    for i in range(5):
        for k in range(3):
            a, b = i * 3 + k, i * 3 + (k + 1) % 3
            c, d = a + 3, b + 3
            tris += [(a, b, c), (b, d, c)]
    tip = len(rings)
    rings.append(np.asarray(TAIL[5]) + [0.0, 0.0, -0.012])
    names.append('tail5')
    last = 5 * 3
    tris += [(last + k, last + (k + 1) % 3, tip) for k in range(3)]
    return {'points': np.array(rings), 'tris': np.array(tris)[:, ::-1], 'bones': names}
