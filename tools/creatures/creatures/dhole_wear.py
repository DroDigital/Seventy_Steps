"""
The bhole's originals where they lie on it (tools/creatures/wear.py): Tripo made it in two shells, a column and a ring on the ground round it, and
dhole_body.py lays both along one line. It says of a place on the worm which place on Tripo's body it is; here every point of Tripo's is carried the other way.
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import dhole_body as body
from wear_bodies import Body
from wear_source import Source

TORN = 0.25  # metres: a triangle drawn longer than this ran over the place the ring is cut at


def shells(P, T):
    """Which triangles are the ring's, and which the column's (dhole_body.py, `_shells`)."""
    of = np.unique(np.round(P / (body.source().k * 1e-5)).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)[T]
    e = np.concatenate([of[:, [0, 1]], of[:, [1, 2]]])
    label = connected_components(coo_matrix((np.ones(len(e), np.int8), (e[:, 0], e[:, 1])), shape=(of.max() + 1,) * 2), directed=False)[1]
    ring, column = np.argsort(-np.bincount(label))[:2]
    return label[of[:, 0]] == ring, label[of[:, 0]] == column


def ringed(p):
    """The ring's points where they are laid, and how far along the line each is."""
    l = body.line()
    s = np.linspace(0.0, l.foot + body.JOIN + body.OVER, 4000)
    way = l.ring_way(s)
    round_ = way[0] + np.mod(np.degrees(np.arctan2(p[:, 0], p[:, 2])) - way[0], 360.0)
    at = np.where(round_ <= way[-1], np.interp(round_, way, s), np.inf)
    on = np.where(np.isfinite(at), at, s[-1])
    g = np.maximum(l.thick(on), 1e-3)[:, None]
    a, b = np.hypot(p[:, 0], p[:, 2]) - body.RING['r'], p[:, 1] - body.RING['y']
    return l.at(on) + g * (a[:, None] * body._unit(l.at(on, 'Au')) + b[:, None] * body._unit(l.at(on, 'Bu'))), at


def raised(p):
    """And the column's."""
    l, col = body.line(), body.pieces()[2]
    i = cKDTree(col.C).query(p, workers=-1)[1]
    t = col.t[i] + np.einsum('ij,ij->i', p - col.C[i], col.T[i])
    C, T = (np.stack([np.interp(t, col.t, v[:, k]) for k in range(3)], -1) for v in (col.C, col.T))
    T = body._unit(T)
    A = body._unit(np.array([1.0, 0.0, 0.0]) - T * T[:, :1])
    a, b = np.einsum('ij,ij->i', p - C, A), np.einsum('ij,ij->i', p - C, np.cross(A, T))
    s = l.lip - (col.lip - t)
    g = l.stout(s)[:, None]
    return l.at(s) + g * (a[:, None] * body._unit(l.at(s, 'Al')) + b[:, None] * body._unit(l.at(s, 'Bl'))), s


def laid(mod, sk):
    b, l = body.source(), body.line()
    over = l.foot + body.JOIN - body.OVER / 2  # where the ring begins to give over to the column: there its nearly black underside would begin to show
    out = []
    for mine, place, lo, hi in zip(shells(b.P, b.T), (ringed, raised), (-1.0, over), (over, np.inf)):
        used, tris = np.unique(b.T[mine], return_inverse=True)
        tris = tris.reshape(-1, 3)
        q, s = place(b.P[used])
        on = s[tris]
        fine = ((on >= lo) & (on <= hi)).all(1) & (np.linalg.norm(q[tris] - q[np.roll(tris, -1, 1)], axis=2).max(1) < TORN)
        out.append(Source('dhole', q, tris[fine], b.UV[mine][fine]))
    return Body(out, mod.HEIGHT)
