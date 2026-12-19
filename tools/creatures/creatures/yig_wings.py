"""
Yig's wings (docs/creature_models/yig.md, Reference synthesis: "a pair of ragged bat-like wings with thick leathery membranes spread from
the shoulder blades"). His body's fourth generation (the sheet's a4, brought unrigged: tripo_body.py yig_a4 --ahead x) drew a winged snake
whose torso is a snake's neck; its wings are kept, cut from it here (each side's membrane and finger bones, outside the arms and above
its waist) and set on the shoulder blades of the torso generated alone (yig_body.py), grown so that they spread 5.4 m. They join the
body's field as a slab of their own thickness about the membrane, which the body's grid keeps (yig_body.shaped); their colour is read from
the a4's own texture (yig_paint.py), and each rides two bones: the wing's arm from the blade to the knuckle where its fingers splay, and
the hand out to the tip (yig.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo

SOURCE = 0.901  # the a4 as brought (its own height; 1 across)
GROW = 6.5  # the wings grown by this from the a4's size
FROM = (0.17, 0.7, -0.05)  # the left wing's root on the a4, where it leaves its back
ROOT = (0.6, 3.4, -1.2)  # where the root is set on Yig's back (behind the hood, over the left shoulder blade, sunk a little in)
TILT = (35.0, 15.0)  # degrees the wing is laid back about its root (its top behind) and swept back (its tip behind): clear of the hood
INNER, LOW, ARM_Z = 0.17, 0.4, -0.03  # the cut: outside this |x|, above this height, and behind this z where the a4's arms hang
KNUCKLE = (0.3, 0.8, -0.08)  # on the a4: where the left wing's fingers splay
TIP = (0.5, 0.89, -0.2)  # on the a4: the left wing's outermost finger's tip
HALF = 0.03  # the slab's half thickness about the membrane
CORNER = (0.3, 0.47)  # on the a4: the membrane's lower inner corner cut away, within this of the middle and under this height
_A4 = []


def _source():
    """The a4 as brought, its texture read (once)."""
    if not _A4:
        _A4.append(tripo.Body('yig_a4', SOURCE))
    return _A4[0]


def _turn():
    """The left wing's turn about its root: laid back, then swept back (TILT)."""
    a, c = np.radians(TILT[0]), np.radians(TILT[1])
    rx = np.array([[1.0, 0.0, 0.0], [0.0, np.cos(a), -np.sin(a)], [0.0, np.sin(a), np.cos(a)]])
    ry = np.array([[np.cos(c), 0.0, np.sin(c)], [0.0, 1.0, 0.0], [-np.sin(c), 0.0, np.cos(c)]])
    return ry @ rx


def _set(p, side):
    """Points on the a4's wing on `side` set where Yig has them."""
    p = np.asarray(p, float).reshape(-1, 3)
    f = np.array([FROM[0] * side, FROM[1], FROM[2]])
    r = np.array([ROOT[0] * side, ROOT[1], ROOT[2]])
    q = (p - f) * GROW
    q[:, 0] *= side
    q = q @ _turn().T
    q[:, 0] *= side
    return q + r


def back(q, side):
    """Points on Yig's wing on `side` taken back to the a4 (for its texture)."""
    q = np.asarray(q, float).reshape(-1, 3)
    f = np.array([FROM[0] * side, FROM[1], FROM[2]])
    r = np.array([ROOT[0] * side, ROOT[1], ROOT[2]])
    q = q - r
    q[:, 0] *= side
    q = q @ _turn()
    q[:, 0] *= side
    return q / GROW + f


def joints(side):
    """The wing's root, knuckle and tip where Yig has them."""
    pts = [FROM, KNUCKLE, TIP]
    return [tuple(_set([(p[0] * side, p[1], p[2])], side)[0].round(4)) for p in pts]


def _cut():
    """The a4's wing triangles' points on each side: {side: points}."""
    b = _source()
    c = b.P[b.T].mean(1)
    ax = np.abs(c[:, 0])
    arm = (ax < 0.36) & (c[:, 1] < 0.6) & (c[:, 2] > ARM_Z)
    corner = (ax < CORNER[0]) & (c[:, 1] < CORNER[1])  # the membrane's lower inner corner, hanging by the waist over the rattle
    wing = (ax > INNER) & (c[:, 1] > LOW) & ~arm & ~corner
    out = {}
    for side in (1.0, -1.0):
        tris = b.T[wing & (np.sign(c[:, 0]) == side)]
        out[side] = b.P[np.unique(tris)]
    return out


_PLACED = {}


def placed(side):
    """The wing's points on `side` where Yig has them (read once)."""
    if side not in _PLACED:
        _PLACED[side] = _set(_cut()[side], side)
    return _PLACED[side]


def box(pad=0.1):
    both = np.concatenate([placed(1.0), placed(-1.0)])
    return both.min(0) - pad, both.max(0) + pad


def field(points):
    """The distance outside the two wings' slabs (negative inside), at points near them; far points read as far."""
    from scipy.spatial import cKDTree
    q = np.asarray(points, float).reshape(-1, 3)
    out = np.full(len(q), 1.0)
    for side in (1.0, -1.0):
        w = placed(side)
        lo, hi = w.min(0) - 0.1, w.max(0) + 0.1
        near = np.all((q >= lo) & (q <= hi), axis=1)
        d = cKDTree(w[::2]).query(q[near])[0]
        out[near] = np.minimum(out[near], d - HALF)
    return out


def which(points, reach=0.05):
    """Which wing each point is on: +1 the left, -1 the right, 0 neither (within `reach` of its membrane)."""
    from scipy.spatial import cKDTree
    q = np.asarray(points, float).reshape(-1, 3)
    out = np.zeros(len(q))
    for side in (1.0, -1.0):
        d = cKDTree(placed(side)[::3]).query(q, distance_upper_bound=reach + HALF)[0]
        out[d <= reach + HALF] = side
    return out


def colour(points, side):
    """The a4's texture at points on Yig's wing on `side`."""
    return _source().colour(back(points, side))
