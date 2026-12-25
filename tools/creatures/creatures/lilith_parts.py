"""
Lilith's horns and wings (docs/creature_models/lilith.md, Reference synthesis; the author, 2026-12-19: "add demon horns and wings"). Each
was generated alone with Tripo AI (the sheet has the prompts and the task ids) and brought unrigged (tripo_body.py lilith_wing --ahead=-y,
lilith_horn): one bat's wing, spread, its arm and four fingers and a ragged membrane; one ridged horn. Here they are cut (the horn's
knotted base), turned and grown onto her, and mirrored for her right: the wings from her shoulder blades, their membrane's inner edge
laid down her back; the horns from her brow, swept back and out. They join her body before its collapse (lilith.py `body`), so every
level of detail shares them; their colour is read from their own textures and brought to her skin's (lilith_paint.py). Left +x, faces
+z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo

WING_SOURCE, HORN_SOURCE = 0.951, 1.0  # each part's height as brought (its own: the box Tripo made it in is 1 across)
WING_GROW = 1.25  # the wing grown by this from its source: a span of about 2.4 m
WING_FROM = (0.0, 0.44, -0.479)  # on the source: the arm's root, at the top of the membrane's inner edge
WING_ROOT = (0.1, 1.43, -0.17)  # where that root is set: over her left shoulder blade, just behind the skin
WING_TILT = (-12.0, 28.0)  # degrees the wing is laid back about its root (its top behind) and swept back (its tip behind)
ELBOW = (0.022, 0.545, -0.258)  # on the source: where the wing's arm bends (2026-12-21: the bow of its bone, 37% of the way out)
KNUCKLE = (0.1, 0.845, -0.08)  # on the source: where the four fingers splay from the arm
TIP = (-0.115, 0.938, 0.399)  # on the source: the leading finger's tip
CORNER = (0.22, 0.25)  # on the source: the membrane's lower inner corner cut away, under the line from this height at its inner edge
# to this far out along its foot (it hung off her lower back, where a raking arm swung back passes behind her waist)
HORN_GROW = 0.36  # the horn grown by this: about a third of a metre from the brow
HORN_CUT = 0.14  # the source's knotted base below this height is cut away
HORN_FROM = (0.03, 0.14, 0.0)  # on the source: the shaft's foot, where the cut leaves it
HORN_ROOT = (0.056, 1.778, 0.08)  # where the foot is set: on her upper brow, sunk into the skull
HORN_TILT = (-42.0, 36.0)  # degrees the horn is laid back (its top behind) and splayed out (its top outward)
_SOURCES = {}


def source(name):
    """A part as brought, its texture read (once): 'lilith_wing' or 'lilith_horn'."""
    if name not in _SOURCES:
        _SOURCES[name] = tripo.Body(name, WING_SOURCE if name == 'lilith_wing' else HORN_SOURCE)
    return _SOURCES[name]


def _rx(a):
    a = np.radians(a)
    return np.array([[1.0, 0.0, 0.0], [0.0, np.cos(a), -np.sin(a)], [0.0, np.sin(a), np.cos(a)]])


def _ry(a):
    a = np.radians(a)
    return np.array([[np.cos(a), 0.0, np.sin(a)], [0.0, 1.0, 0.0], [-np.sin(a), 0.0, np.cos(a)]])


def _rz(a):
    a = np.radians(a)
    return np.array([[np.cos(a), -np.sin(a), 0.0], [np.sin(a), np.cos(a), 0.0], [0.0, 0.0, 1.0]])


def _turn(kind):
    """A part's turn about its root, for the left side: the wing's span (the source's +z) laid out along +x, then tilted and swept back;
    the horn laid back and splayed out."""
    if kind == 'wing':
        return _ry(WING_TILT[1]) @ _rx(WING_TILT[0]) @ _ry(90.0)
    return _rz(-HORN_TILT[1]) @ _rx(HORN_TILT[0])


def _frame(kind):
    if kind == 'wing':
        return np.array(WING_FROM), np.array(WING_ROOT), WING_GROW
    return np.array(HORN_FROM), np.array(HORN_ROOT), HORN_GROW


def place(p, kind, side):
    """Points on the source of `kind` ('wing' or 'horn') set where Lilith has them on `side` (+1 her left, -1 her right)."""
    f, r, grow = _frame(kind)
    q = ((np.asarray(p, float).reshape(-1, 3) - f) * grow) @ _turn(kind).T + r
    q[:, 0] *= side
    return q


def back(q, kind, side):
    """Points on her part of `kind` on `side` taken back to its source (for its texture)."""
    f, r, grow = _frame(kind)
    q = np.asarray(q, float).reshape(-1, 3).copy()
    q[:, 0] *= side
    return (q - r) @ _turn(kind) / grow + f


def joints(side):
    """The wing's root, elbow, knuckle and tip where Lilith has them on `side`: her wing's three bones (lilith.py)."""
    return [tuple(place([p], 'wing', side)[0].round(4)) for p in (WING_FROM, ELBOW, KNUCKLE, TIP)]


def _kept(kind):
    """The source's triangles kept: the wing's but for its membrane's lower inner corner; the horn's above its knotted base."""
    b = source('lilith_' + kind)
    c = b.P[b.T].mean(1)
    if kind == 'wing':
        out = c[:, 2] - WING_FROM[2]
        return b.T[c[:, 1] / CORNER[0] + out / CORNER[1] > 1.0]
    return b.T[c[:, 1] > HORN_CUT]


_PIECES = []


def pieces():
    """The four parts, each as (kind, side, points, triangles), placed and welded (the right side's winding turned, as it is mirrored):
    read once."""
    if _PIECES:
        return _PIECES
    out = _PIECES
    for kind in ('wing', 'horn'):
        b = source('lilith_' + kind)
        key = np.round(b.P / 1e-5).astype(np.int64)
        _, first, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
        tris = inverse.reshape(-1)[_kept(kind)]
        tris = tris[(tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])]
        used, tris = np.unique(tris, return_inverse=True)
        tris = tris.reshape(-1, 3)
        for side in (1.0, -1.0):
            out.append((kind, side, place(b.P[first][used], kind, side), tris if side > 0 else tris[:, ::-1].copy()))
    return out


_PLACED = {}


def _placed(kind, side):
    if (kind, side) not in _PLACED:
        _PLACED[(kind, side)] = next(p for k, s, p, _ in pieces() if k == kind and s == side)
    return _PLACED[(kind, side)]


def which(points, reach=0.03):
    """Which part each point lies on, within `reach` of its own points: kind per point ('' for none), side, and the distance to it."""
    from scipy.spatial import cKDTree
    q = np.asarray(points, float).reshape(-1, 3)
    kind, side = np.full(len(q), '', dtype=object), np.zeros(len(q))
    best = np.full(len(q), np.inf)
    for k in ('wing', 'horn'):
        for s in (1.0, -1.0):
            d = cKDTree(_placed(k, s)).query(q, distance_upper_bound=reach)[0]
            near = d < best
            kind[near], side[near], best[near] = k, s, d[near]
    return kind, side, best


def colour(points, kind, side):
    """The part's own texture at points on it."""
    return source('lilith_' + kind).colour(back(points, kind, side))
