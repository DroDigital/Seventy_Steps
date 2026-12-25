"""
Tsathoggua's bat ears (docs/creature_models/tsathoggua.md, Reference synthesis: "Large pointed bat ears"; Clark Ashton Smith: "a vague
suggestion of both the bat and the sloth"). The body Tripo AI made has none, only two short horn-points where they belong; one
pointed leathery ear was generated alone with Tripo AI (the sheet's part p1; docs/CREATURE_MODELS.md §13, parts on their own) and
brought unrigged (tripo_body.py tsathoggua_ear --ahead x). Here it is grown, set over each horn-point and turned out and forward, its
hollow to the front; the right is the left's mirror. It joins the body's field as a slab of its own thickness, which the body's coarser
grid keeps (tsathoggua_body._field), and its colour is read from its own texture (tsathoggua_paint.py). Its left is +x, it faces +z.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

import tripo

HIGH = 0.85  # the ear's height, metres
FOOT = (0.9, 3.22, 1.28)  # its foot on the left of the crown (the horn-point's), sunk into the head
ROLL, YAW, PITCH = 28.0, 34.0, -12.0  # degrees: its tip leant out, its hollow turned out and forward, leant back
HALF = 0.04  # the slab's half thickness about the ear's surface
_EAR = []


def made():
    """The ear as generated and grown, its foot's middle at the origin (read once)."""
    if not _EAR:
        body = tripo.Body('tsathoggua_ear', HIGH)
        foot = body.P[body.P[:, 1] < 0.05 * HIGH]
        body.P = body.P - np.array([foot[:, 0].mean(), 0.0, foot[:, 2].mean()])
        body._tree = None
        _EAR.append(body)
    return _EAR[0]


def _turn():
    """The left ear's turn: rolled about z, then turned about y, then leant about x."""
    r, y, p = radians(-ROLL), radians(YAW), radians(PITCH)
    rz = np.array([[cos(r), -sin(r), 0], [sin(r), cos(r), 0], [0, 0, 1]])
    ry = np.array([[cos(y), 0, sin(y)], [0, 1, 0], [-sin(y), 0, cos(y)]])
    rx = np.array([[1, 0, 0], [0, cos(p), -sin(p)], [0, sin(p), cos(p)]])
    return rx @ ry @ rz


def placed(side):
    """The ear's points where they stand on the head: side +1 the left, -1 the right (the mirror)."""
    q = made().P @ _turn().T + np.asarray(FOOT)
    q[:, 0] *= side
    return q


def own(points, side):
    """Points on the placed ear taken back to the ear as generated (for its texture)."""
    q = np.asarray(points, float).reshape(-1, 3).copy()
    q[:, 0] *= side
    return (q - np.asarray(FOOT)) @ _turn()


def joints(side):
    """The ear's bone on `side`: its foot and its tip, where they stand on the head."""
    foot = np.asarray(FOOT, float)
    tip = foot + _turn() @ np.array([0.0, HIGH, 0.0])
    foot, tip = foot.copy(), tip.copy()
    foot[0] *= side
    tip[0] *= side
    return tuple(foot.round(4)), tuple(tip.round(4))


def share(points, side):
    """How much of each point the ear's own bone carries: none off the ear, rising from its foot to all of it a fifth of the way up."""
    q = np.asarray(points, float).reshape(-1, 3)
    on = which(q) == side
    h = own(q, side)[:, 1] / HIGH
    t = np.clip((h - 0.04) / 0.16, 0.0, 1.0)
    return on * t * t * (3 - 2 * t)


def box(pad=0.1):
    """The two ears' bounds, padded: (lo, hi)."""
    both = np.concatenate([placed(1.0), placed(-1.0)])
    return both.min(0) - pad, both.max(0) + pad


def field(points):
    """The distance outside the two ears' slabs (negative inside), at points near them; far points read as far."""
    from scipy.spatial import cKDTree
    q = np.asarray(points, float).reshape(-1, 3)
    out = np.full(len(q), 1.0)
    lo, hi = box()
    near = np.all((q >= lo) & (q <= hi), axis=1)
    for side in (1.0, -1.0):
        d = cKDTree(placed(side)[::2]).query(q[near])[0]
        out[near] = np.minimum(out[near], d - HALF)
    return out


def which(points, reach=0.06):
    """Which ear each point is on: +1 the left, -1 the right, 0 neither (within `reach` of its surface)."""
    from scipy.spatial import cKDTree
    q = np.asarray(points, float).reshape(-1, 3)
    out = np.zeros(len(q))
    for side in (1.0, -1.0):
        d = cKDTree(placed(side)[::4]).query(q, distance_upper_bound=reach + HALF)[0]
        out[d <= reach + HALF] = side
    return out
