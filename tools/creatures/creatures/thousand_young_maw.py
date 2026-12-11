"""
The Thousand Young's teeth (the sheet, docs/creature_models/thousand_young.md: "a wide horizontal tooth-lined slit mouth hidden low beneath
the front edge"; invented, fitting). Tripo closed the maw's lips over nothing, so the teeth are made here and set on the body as grown: a
jagged row of pale fangs along each lip, the length of the slit from corner to corner round the blunt front, the upper hanging down over
the lower lip on the head, the lower rising over the upper on the jaw, between them, so they bare when it gapes. Its left is +x; it faces
+z; metres.
"""

from __future__ import annotations

import numpy as np

import thousand_young_body as made_by

UPPER, LOWER = 13, 12  # fangs along the upper lip and the lower
WIDE = 52.0  # degrees either side of ahead, about the front's middle, the slit reaches round the blunt front
MIDDLE = 0.55  # metres: the front's rounding is about an upright line this far ahead
LONGEST, SHORTEST = 0.08, 0.045  # the fangs ahead, and at the corners
THICK = 0.012  # a fang's root's radius ahead (at the corners two-thirds of it)
SINK = 0.012  # a fang's root lies this far inside the lip
TRIS = (UPPER + LOWER) * 4  # of every level's: four faces a fang


def _front(y, a):
    """The front's surface at height `y`, at `a` degrees from ahead about the upright line MIDDLE ahead: (point, its outward way)."""
    p = made_by.made().P
    d = np.array([np.sin(np.radians(a)), 0.0, np.cos(np.radians(a))])
    rel = p - [0.0, y, MIDDLE]
    off = rel - np.outer(rel @ d, d)
    near = (np.abs(rel[:, 1]) < 0.006) & (np.linalg.norm(off, axis=1) < 0.012) & (rel @ d > 0.0)
    reach = float((rel[near] @ d).max())
    return np.array([0.0, y, MIDDLE]) + d * reach, d


def _fang(bone, root, tip, r):
    """A fang: a three-sided spike from its root in the lip to its point."""
    d = (tip - root) / np.linalg.norm(tip - root)
    u = np.cross(d, [1.0, 0.0, 0.0])
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    ring = [root + (u * np.cos(a) + v * np.sin(a)) * r for a in (0.0, 2.1, 4.2)]
    return {'points': np.array(ring + [tip]), 'tris': np.array([(0, 1, 3), (1, 2, 3), (2, 0, 3), (0, 2, 1)]), 'bones': [bone] * 4}


def teeth():
    """The two rows of fangs, each a piece riding its bone (build.py `extras`): the upper on the head, the lower on the jaw."""
    rng = np.random.default_rng(11)  # (a fixed draw: no two fangs alike, the same each build)
    slit = made_by.SLIT
    out = []
    for bone, count, at, way, lean in (('head', UPPER, slit + 0.028, -1.0, 0.0), ('jaw', LOWER, slit - 0.028, 1.0, 0.5)):
        for k in range(count):
            a = -WIDE + 2 * WIDE * (k + lean) / (count - 1 + lean)
            ahead = 1.0 - abs(a) / WIDE
            length = (SHORTEST + (LONGEST - SHORTEST) * ahead) * (0.8 + 0.4 * rng.random()) * (0.85 if bone == 'jaw' else 1.0)
            lip, d = _front(at, a)
            far, d2 = _front(at + way * length, a)  # (its root 2.8 cm from the slit: the rest hangs over the other lip)
            root = lip - d * SINK
            tip = far + d2 * 0.01 + np.array([np.sin(np.radians(a)), 0.0, 0.0]) * 0.004 * rng.standard_normal()
            out.append(_fang(bone, root, tip, THICK * (0.67 + 0.33 * ahead)))
    return out
