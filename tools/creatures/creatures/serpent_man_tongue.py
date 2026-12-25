"""
The standing serpent man's forked tongue (docs/creature_models/serpent_man.md: "The tongue flicks between breaths"): made by hand on the
finished body (Tripo's has none) and rigid on a bone of its own (`tongue`) on the jaw. At rest it lies in the closed mouth; between
breaths its clips slide it out past the snout and flutter it (serpent_man_clips.py). A flat stem and two tines, each a diamond in
section narrowing to its point. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

ROOT = np.array([0.0, 1.866, 0.03])  # far back in the mouth (the snout's section measured: its underside 1.84 m up here)
FORK = np.array([0.0, 1.852, 0.118])  # where it parts, inside the closed lips
TINES = (np.array([0.016, 1.846, 0.152]), np.array([-0.016, 1.846, 0.152]))  # (3 cm inside the snout's tip)
BONE = (tuple(ROOT), tuple(FORK))
TRIS = 48
OUT = 0.11  # how far a flick slides it, along its own length: the fork's tips 8 cm clear of the snout, its root still within
WAY = (FORK - ROOT) / np.linalg.norm(FORK - ROOT)
RED = (0x8a, 0x2c, 0x30)  # a dull red: invented, so that it reads against the night (no frame shows it)


def _strand(a, b, w, t):
    """A flat strand from `a` to a point at `b`: a diamond in section, `w` its half breadth and `t` its half thickness at `a`, closed
    there: 6 points, 16 triangles."""
    d = (b - a) / np.linalg.norm(b - a)
    u = np.cross([0.0, 1.0, 0.0], d)
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    rows = [(a, w, t), (a + (b - a) * 0.6, w * 0.7, t * 0.8)]
    pts = []
    for c, ww, tt in rows:
        pts += [c + u * ww, c + v * tt, c - u * ww, c - v * tt]
    pts += [b, a]
    tris = []
    for k in range(4):
        k1 = (k + 1) % 4
        tris += [(k, 4 + k, 4 + k1), (k, 4 + k1, k1)]
        tris.append((4 + k, 8, 4 + k1))
        tris.append((k, k1, 9))
    return np.array(pts), np.array(tris)


def made():
    """The stem and its two tines, all on the tongue's bone."""
    pieces = [_strand(ROOT, FORK + [0.0, 0.0, 0.008], 0.012, 0.005)]  # (bold for the game's frame: a true snake's is lost in it)
    pieces += [_strand(FORK, tip, 0.006, 0.0035) for tip in TINES]
    return [{'points': p, 'tris': t, 'bones': ['tongue'] * len(p)} for p, t in pieces]
