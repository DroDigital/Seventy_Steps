"""
Yig's forked tongue (docs/creature_models/yig.md: "Fit the fangs, forked tongue, spine and rattle separately"): made by hand on the
finished body, riding its own two bones rigid. The fangs are the torso's own (yig_body.py: they hang from the upper jaw and stay with the
head). The tongue lies on the floor of the open mouth, its root on the jaw, two thin tines at its tip, and flicks out between the jaws.
Invented to fit: no frame shows the inside of the mouth. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

TONGUE = [(0.0, 3.705, -0.49), (0.0, 3.655, -0.25), (0.0, 3.615, -0.04)]  # its joints: the root, the middle, the fork
TINE = 0.11  # each tine's length past the fork, and its spread to either side
WIDE, THICK = 0.026, 0.009  # the tongue's half breadth and half thickness at its root
TONGUE_COLOUR = (0x2a, 0x16, 0x1a)  # near black, the forked tongue (invented)
SIDES = 6


def bones():
    """(name, parent, head, tail) for each of the pieces' bones."""
    return [('tongue1', 'jaw', TONGUE[0], TONGUE[1]), ('tongue2', 'tongue1', TONGUE[1], TONGUE[2])]


def _frame(d):
    d = d / np.linalg.norm(d)
    u = np.cross([0.0, 1.0, 0.0], d)
    u /= np.linalg.norm(u)
    return d, u, np.cross(d, u)


def _tube(path, wide, thick, bone):
    """A closed tube along `path`, its section `wide` by `thick` at each point (a point at each end closes it)."""
    pts, tris = [], []
    n = len(path)
    for i, c in enumerate(path):
        d, u, v = _frame(path[min(i + 1, n - 1)] - path[max(i - 1, 0)])
        pts += [c + u * wide[i] * cos(a) + v * thick[i] * sin(a) for a in np.linspace(0.0, tau, SIDES, endpoint=False)]
    for r in range(n - 1):
        for k in range(SIDES):
            a, b = r * SIDES + k, r * SIDES + (k + 1) % SIDES
            tris += [(a, b, b + SIDES), (a, b + SIDES, a + SIDES)]
    root, tip = n * SIDES, n * SIDES + 1
    pts += [path[0] - (path[1] - path[0]) * 0.1, path[-1] + (path[-1] - path[-2]) * 0.3]
    last = (n - 1) * SIDES
    for k in range(SIDES):
        tris.append((root, (k + 1) % SIDES, k))
        tris.append((tip, last + k, last + (k + 1) % SIDES))
    return {'points': np.array(pts), 'tris': np.array(tris), 'bones': [bone] * len(pts)}


def _tongue():
    j = [np.array(p) for p in TONGUE]
    out = []
    for i, bone in enumerate(('tongue1', 'tongue2')):
        path = np.array([j[i] + (j[i + 1] - j[i]) * t for t in (0.0, 0.5, 1.0)])
        share = np.array([0.0, 0.5, 1.0]) * 0.5 + i * 0.5
        out.append(_tube(path, WIDE * (1.0 - 0.4 * share), THICK * (1.0 - 0.3 * share), bone))
    d = (j[2] - j[1]) / np.linalg.norm(j[2] - j[1])
    for side in (1.0, -1.0):
        tine = np.array([j[2] - d * 0.01, j[2] + d * TINE * 0.5 + [side * TINE * 0.12, 0.0, 0.0],
                         j[2] + d * TINE + [side * TINE * 0.3, 0.0, 0.0]])
        out.append(_tube(tine, np.array([0.009, 0.006, 0.002]), np.array([0.006, 0.004, 0.002]), 'tongue2'))
    return out


def made():
    return _tongue()
