"""
The block of stone the gnorri draws out of the ground and throws (docs/creature_models/gnorri.md, Phase 16b): "their singular labyrinths" in
one stone, the size and the make of the game's own shot (render/shotShapesWork.ts `meander`: a slab with a square spiral cut on its face), so
that what leaves its hands is what flies. A prop, not an organ: a box with its edges worn off, carried on a bone of its own beside the
chest's, put away inside the chest by a morph and set in the world by its clip while it is out (gnorri_rig.py `stone_at`). Metres.
"""

from __future__ import annotations

import numpy as np

SIZE = np.array([0.60, 0.46, 0.68])  # across, up, along
WORN = 0.045  # how far its edges are worn back
AT = (0.0, 1.13, 0.05)  # where it lies put away: inside the chest (the body as it stands)
TRIS = 44
# the spiral on its upper face, as the shot has it: each stroke's middle (across, along) and its size, shares of the shot's own unit
STROKES = [((0.0, 0.52), (0.95, 0.13)), ((0.42, 0.0), (0.13, 1.04)), ((0.06, -0.46), (0.82, 0.13)), ((-0.3, -0.17), (0.13, 0.66)),
           ((-0.1, 0.1), (0.45, 0.13))]
UNIT = SIZE / [1.3, 1.0, 1.5]


def mesh():
    """The block about its own middle: points, triangles (wound outward)."""
    h, w = SIZE / 2, WORN
    points, at = [], {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for face in range(3):  # a corner's three points, one on each of its faces
                    p = np.array([sx, sy, sz]) * (h - w)
                    p[face] = (sx, sy, sz)[face] * h[face]
                    at[(sx, sy, sz, face)] = len(points)
                    points.append(p + _chipped(sx, sy, sz, face))
    tris = []

    def lay(*ring):
        ids = [at[r] for r in ring]
        mid = np.mean([points[i] for i in ids], axis=0)
        for k in range(1, len(ids) - 1):
            a, b, c = ids[0], ids[k], ids[k + 1]
            n = np.cross(points[b] - points[a], points[c] - points[a])
            tris.append((a, b, c) if n @ mid > 0 else (a, c, b))

    for face in range(3):  # the six sides
        for sign in (-1, 1):
            ring = []
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                s = [u, v]
                s.insert(face, sign)
                ring.append((*s, face))
            lay(*ring)
    for face in range(3):  # the twelve edges between two sides
        a, b = [k for k in range(3) if k != face]
        for sa in (-1, 1):
            for sb in (-1, 1):
                def corner(end, side):
                    s = [0, 0, 0]
                    s[face], s[a], s[b] = end, sa, sb
                    return (*s, side)
                lay(corner(-1, a), corner(1, a), corner(1, b), corner(-1, b))
    for sx in (-1, 1):  # the eight corners
        for sy in (-1, 1):
            for sz in (-1, 1):
                lay(*[(sx, sy, sz, f) for f in range(3)])
    return np.array(points), np.array(tris, int)


def _chipped(sx, sy, sz, face):
    """A little out of true, each corner its own way: a stone hewn by hand and long under water."""
    k = (sx + 1) * 2 + (sy + 1) + (sz + 1) // 2
    turn = np.array([np.sin(3.1 * k + 1.0), np.sin(5.3 * k + 0.4), np.sin(7.7 * k + 2.2)]) * 0.012
    turn[face] = 0.0
    return turn


def laid():
    """The block where it lies put away in the rest pose."""
    P, T = mesh()
    return P + np.asarray(AT), T


def carved(local, share=1.0):
    """Whether places on the block (about its middle) lie in the spiral cut on its upper face; `share`: in so much of its width, about its middle line."""
    q = np.asarray(local, float) / UNIT
    on = np.zeros(len(q), bool)
    for (cx, cz), (w, d) in STROKES:
        rim = (1.0 - share) * min(w, d)
        w, d = w - rim, d - rim
        on |= (np.abs(q[:, 0] - cx) < w / 2) & (np.abs(q[:, 2] - cz) < d / 2)
    return on & (q[:, 1] > 0.47)
