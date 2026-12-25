"""
The Mi-Go's nippers ("From a central pad, pairs of saw-toothed nippers projected in opposite directions—quite baffling as to function, if
indeed the whole object were exclusively an organ of locomotion": "The Whisperer in Darkness"). Tripo ended the front pair of legs in a
hooked claw and no nippers, so they are made here and set on the body as grown: from the pad of each nipper-limb, where its shank meets
the claw, a pair of flat horny blades projecting in opposite directions, one forward and in across its front, one back and out, each
toothed along one edge with three saw-teeth and a point. They ride the claw's bone. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

PAD = (0.385, 0.22, 0.43)  # the left nipper-limb's pad, as grown (mi_go.J's)
WAYS = ((-0.45, -0.1, 0.89), (0.55, -0.1, -0.83))  # the left pad's two nippers: forward and in, back and out
LONG, WIDE, THICK, TOOTH = 0.17, 0.06, 0.014, 0.026  # a nipper's length, its width at the root, its thickness, a tooth's depth
K = 7  # stations along a nipper: the teeth at the odd ones, then its point
TRIS = 4 * (8 * (K - 1) + 4 + 2)  # of every level's: four nippers


def _frame(way, sx):
    d = np.array(way, float) * [sx, 1.0, 1.0]
    d /= np.linalg.norm(d)
    u = np.cross([0.0, 1.0, 0.0], d)
    u /= np.linalg.norm(u)
    return d, u, np.cross(d, u)


def _station(i, d, u, n, root):
    """The spine's point and the toothed edge's at station i (each a pair across the nipper's thickness)."""
    along = LONG * i / K
    w = WIDE * (1.0 - 0.75 * i / K)
    c = root + d * along
    tooth = TOOTH if i % 2 == 1 else 0.0
    spine, edge = c + u * w / 2, c - u * (w / 2 + tooth)
    t = n * THICK / 2 * (1.0 - 0.6 * i / K)
    return [spine + t, spine - t, edge + t, edge - t]


def _nipper(bone, way, sx):
    d, u, n = _frame(way, sx)
    root = np.array(PAD) * [sx, 1.0, 1.0]
    pts = []
    for i in range(K):
        pts += _station(i, d, u, n, root)
    pts.append(root + d * LONG)
    tip = len(pts) - 1
    tris = [(0, 1, 3), (0, 3, 2)]  # the root's end
    for i in range(K - 1):
        a, b = 4 * i, 4 * (i + 1)
        for p, q in ((0, 2), (3, 1), (1, 0), (2, 3)):  # the face, the other face, the spine's wall, the edge's
            tris += [(a + p, b + p, b + q), (a + p, b + q, a + q)]
    a = 4 * (K - 1)
    tris += [(a + 0, tip, a + 2), (a + 3, tip, a + 1), (a + 1, tip, a + 0), (a + 2, tip, a + 3)]
    pts = np.array(pts)
    tris = np.array(tris)
    out = []
    for t in tris:  # each face turned outward, away from the nipper's own line
        c = pts[t].mean(0)
        axis = root + d * float((c - root) @ d)
        nrm = np.cross(pts[t[1]] - pts[t[0]], pts[t[2]] - pts[t[0]])
        out.append(t if nrm @ (c - axis) >= 0.0 else t[::-1])
    return {'points': pts, 'tris': np.array(out), 'bones': [bone] * len(pts)}


EDGE = tuple(np.array(PAD) + _frame(WAYS[0], 1.0)[0] * LONG * 0.55 - _frame(WAYS[0], 1.0)[1] * WIDE * 0.3)  # the forward nipper's teeth


def pieces():
    """The four nippers, each a piece riding its claw's bone (build.py `extras`)."""
    return [_nipper(f'legN{s}3', way, sx) for s, sx in (('L', 1.0), ('R', -1.0)) for way in WAYS]
