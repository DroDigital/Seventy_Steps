"""
The standing stone the gug tears out of the ground and throws (docs/creature_models/gug.md, Phase 16b: `gug_stone`), a prop built in code:
a rough slab 2.1 m long, as long as the sphere the thrown one hits with is wide (data/foeMovesGreater.ts, its radius by the root of the
body's k), broader toward its foot, one face paler with lichen toward its crown and its foot dark with the earth it stood in. It rests
inside the trunk, laid as the left pair of paws would hold it; while it is not in use it is drawn to a speck at its own foot (`stow`), so
that when the paws strain at the ground it grows up between them.
"""

from __future__ import annotations

import numpy as np

import gug_body as gb

LONG, WIDE, THICK = 2.10, 0.92, 0.62
AT = np.array([0.0, 2.95, -0.12])  # its middle at rest, inside the trunk
HOLD = 0.73  # how far past the paws its middle is held: they have it by the crown's end, a third of a metre down
SIDES = 6
RINGS = (  # up its length (0 its crown, which the paws hold; 1 its foot): (place, girth, turned)
    (0.02, 0.56, 0.0), (0.36, 0.90, 0.10), (0.70, 1.08, -0.06), (0.96, 0.70, 0.12))
WAYS = (gb.ACROSS, gb.AXIS, gb.BACK)  # its breadth, its length (toward its foot) and its thickness, in the left pair's own rest


def slab():
    """Its shell in its own measure (breadth, length from the middle, thickness): points, tris."""
    pts = []
    for j, (t, g, turn) in enumerate(RINGS):
        for k in range(SIDES):
            a = 2 * np.pi * k / SIDES + turn
            rough = 1.0 + 0.10 * np.sin(5.1 * k + 2.3 * j) + 0.06 * np.sin(2.7 * k * j + 1.0)
            c, s = np.cos(a), np.sin(a)
            box = 1.0 / max(abs(c), abs(s)) ** 0.55  # (squarer than an egg)
            pts.append((0.5 * WIDE * g * rough * box * c, LONG * (t - 0.5) + 0.03 * np.sin(3.3 * k + j), 0.5 * THICK * g * rough * box * s))
    tris = []
    for j in range(len(RINGS) - 1):
        for k in range(SIDES):
            a, b = j * SIDES + k, j * SIDES + (k + 1) % SIDES
            tris += [(a, b, b + SIDES), (a, b + SIDES, a + SIDES)]
    for base, order in ((0, (0, 2, 1)), ((len(RINGS) - 1) * SIDES, (0, 1, 2))):
        for k in range(1, SIDES - 1):
            t = (base, base + k, base + k + 1)
            tris.append(tuple(t[i] for i in order))
    pts, tris = np.array(pts), np.array(tris)
    n = np.cross(pts[tris[:, 1]] - pts[tris[:, 0]], pts[tris[:, 2]] - pts[tris[:, 0]])
    turned = np.einsum('ij,ij->i', n, pts[tris].mean(1)) < 0
    tris[turned] = tris[turned][:, ::-1]
    return pts, tris


TRIS = 2 * SIDES * (len(RINGS) - 1) + 2 * (SIDES - 2)


def rest():
    """The slab where it rests: points, tris."""
    p, t = slab()
    F = np.stack(WAYS, 1)
    if np.linalg.det(F) < 0:
        t = t[:, ::-1]
    return AT + p @ F.T, t


def own(p):
    """Points of the resting slab in its own measure."""
    return (np.asarray(p, float) - AT) @ np.stack(WAYS, 1)


FOOT = AT + (0.5 * LONG - 0.06) * gb.AXIS  # where it is drawn to when it is put away


def stow(p, on):
    """The offsets that draw it to a speck at its own foot."""
    return ((FOOT - p) * 0.985) * on[:, None]
