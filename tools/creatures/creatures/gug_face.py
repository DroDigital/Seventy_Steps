"""
What stands out of the gug's face, each a small shell of its own so it stays sharp (docs/creature_models/gug.md, Phase 16b): its fangs and
its eyes. The tale: "That mouth had great yellow fangs and ran from the top to the bottom of the head, opening vertically instead of
horizontally"; the "two pink eyes" "jutted two inches from each side, shaded by bony protuberances overgrown with coarse hairs".

Tripo's head has four great fangs and a few crumbs of others along its slit. One of the great ones is measured here (its line, its girth),
the four are laid again where they stood, and smaller ones of the same shape are laid along both edges of the slit from chin to crown, the
left edge's and the right's at different heights, so that they pass between one another when the halves shut. The eyes are Tripo's own,
which lay sunk in their lids, set out by the tale's two inches and made round. All in the head's own frame (gug_body.HEAD high, its left
+x, its face +z); each piece rides the half of the head it is on.
"""

from __future__ import annotations

import numpy as np

import gug_body as gb

EYE = {'at': (0.226, 0.892, 0.288), 'round': 0.068, 'look': (0.40, 0.04, 0.92)}  # the left one: its middle, its radius, the way it looks at rest
BROW = (0.215, 0.985, 0.245)
LIP = (  # the slit's left edge from chin to crown: (height, across, ahead)
    (0.08, 0.065, 0.208), (0.16, 0.073, 0.241), (0.24, 0.088, 0.267), (0.32, 0.098, 0.278), (0.40, 0.104, 0.276), (0.48, 0.108, 0.285), (0.56, 0.120, 0.274),
    (0.64, 0.112, 0.285), (0.72, 0.104, 0.310), (0.80, 0.089, 0.372), (0.88, 0.087, 0.352), (0.96, 0.086, 0.329), (1.04, 0.083, 0.297), (1.12, 0.078, 0.243))
GREAT = (  # the four great fangs where Tripo's stood: (side, root, way, length)
    (1, (0.150, 0.758, 0.352), (0.10, -0.93, 0.36), 0.185), (-1, (-0.140, 0.768, 0.352), (-0.08, -0.93, 0.36), 0.185),
    (1, (0.108, 0.462, 0.262), (-0.30, 0.62, 0.72), 0.150), (-1, (-0.104, 0.452, 0.268), (0.30, 0.62, 0.72), 0.150))
SMALL = {1: ((0.17, 0.105), (0.27, 0.125), (0.37, 0.130), (0.60, 0.145), (0.87, 0.145), (0.98, 0.130), (1.08, 0.105)),
         -1: ((0.12, 0.095), (0.22, 0.115), (0.32, 0.130), (0.55, 0.140), (0.66, 0.140), (0.92, 0.140), (1.03, 0.115))}
GIRTH = ((0.0, 0.19), (0.5, 0.135))  # a fang's own radius for its length, measured on Tripo's (its root, its middle)
SAG = 0.05  # how far its middle stands off its line


def lip(y):
    """The slit's left edge at a height: (across, ahead)."""
    t = np.array(LIP)
    return float(np.interp(y, t[:, 0], t[:, 1])), float(np.interp(y, t[:, 0], t[:, 2]))


def fang(root, way, length, rings=2, sides=3, stout=1.0):
    """One fang as a shell: points, tris (open at its root, which is sunk in the gum)."""
    way = gb.unit(way)
    out = np.cross(way, (0.0, 0.0, 1.0))
    out = gb.unit(out if np.linalg.norm(out) > 0.2 else np.cross(way, (0.0, 1.0, 0.0)))
    side = np.cross(way, out)
    pts = []
    for t, r in GIRTH[:rings]:
        mid = t * way + SAG * np.sin(np.pi * t) * side
        pts += [mid + stout * r * (np.cos(a) * side + np.sin(a) * out) for a in 2 * np.pi * (np.arange(sides) + 0.5) / sides]
    pts.append(way)
    pts = np.asarray(root, float) + length * np.array(pts)
    tris = [q for j in range(rings - 1) for k in range(sides) for q in ((j * sides + k, j * sides + (k + 1) % sides, (j + 1) * sides + (k + 1) % sides),
                                                                       (j * sides + k, (j + 1) * sides + (k + 1) % sides, (j + 1) * sides + k))]
    last = (rings - 1) * sides
    tris += [(last + k, last + (k + 1) % sides, rings * sides) for k in range(sides)]
    return pts, outward(pts, np.array(tris))


def outward(pts, tris):
    """A small convex piece's triangles wound outward."""
    n = np.cross(pts[tris[:, 1]] - pts[tris[:, 0]], pts[tris[:, 2]] - pts[tris[:, 0]])
    return tris if (np.einsum('ij,ij->i', n, pts[tris].mean(1) - pts.mean(0)) > 0).mean() > 0.5 else tris[:, ::-1]


def fangs():
    """Every fang: [(side, points, tris)], the great ones first."""
    out = [(s, *fang(root, way, length)) for s, root, way, length in GREAT]
    for s, row in SMALL.items():
        for y, length in row:
            x, z = lip(y)
            up = 0.25 if y < 0.5 else -0.25  # (the lower ones lean up, the upper down, as a jaw's do)
            out.append((s, *fang((s * (x + 0.015), y, z - 0.045), (-0.50 * s, up, 0.80), length + 0.045, rings=1, stout=1.25)))
    return out


def eye(s, round_=8):
    """An eyeball: points, tris (its hidden back left open): rings about the way it looks."""
    at, r = np.array(EYE['at']) * [s, 1, 1], EYE['round']
    look = gb.unit(np.array(EYE['look']) * [s, 1, 1])
    a = gb.unit(np.cross((0.0, 1.0, 0.0), look))
    b = np.cross(look, a)
    pts = [at + r * look]
    for deg in (36.0, 72.0, 112.0):
        c, q = np.cos(np.radians(deg)), np.sin(np.radians(deg))
        pts += [at + r * (c * look + q * (np.cos(t) * a + np.sin(t) * b)) for t in 2 * np.pi * np.arange(round_) / round_]
    tris = [(0, 1 + k, 1 + (k + 1) % round_) for k in range(round_)]
    for j in range(2):
        for k in range(round_):
            u, v = 1 + j * round_ + k, 1 + j * round_ + (k + 1) % round_
            tris += [(u, u + round_, v + round_), (u, v + round_, v)]
    pts = np.array(pts)
    tris = np.array(tris)
    n = np.cross(pts[tris[:, 1]] - pts[tris[:, 0]], pts[tris[:, 2]] - pts[tris[:, 0]])
    turned = np.einsum('ij,ij->i', n, pts[tris].mean(1) - at) < 0
    tris[turned] = tris[turned][:, ::-1]
    return pts, tris
