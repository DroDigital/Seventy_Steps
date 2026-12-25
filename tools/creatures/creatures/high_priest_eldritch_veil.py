"""
The High Priest's mask as his second body wears it (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): the one piece of silk
both bodies share (high_priest_mask.py `made`), the last threads of the cape's red band taken off its hem, laid on the new head
(high_priest_eldritch_body.SEAT) and given its other face. The game draws a surface from its front alone, and this silk is seen from
beneath and from either side as it swings: so an inner face lies close under the outer, turned the other way, and the two are joined all
round the hem. Its colours are the robed body's own (`colour`). Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_cloth as cloth  # noqa: E402
import high_priest_eldritch_body as hill  # noqa: E402
import high_priest_mask as mask  # noqa: E402
import tripo  # noqa: E402
import tripo_field  # noqa: E402
from region_skin import smooth  # noqa: E402

THIN, DEEP = 0.006, 0.022  # how far under the outer face the inner lies: at the hem, and from `WITHIN` of it inward
WITHIN = 0.05
HOLE = 0.30  # metres round: a smaller gap than this in the silk is one of the cut's, and is closed
_KEPT = {}


def own(p):
    """Points of this body's rest frame as they lie in the robed body's, where the silk was made and is coloured."""
    turn, move = hill.SEAT
    at = np.asarray(mask.BONES[0][2])
    return (np.asarray(p, float) - at - move) @ np.asarray(turn) + at


def _silk():
    """The mask's own triangles as made: what its colour is read from."""
    if 'silk' not in _KEPT:
        p, t, uv = cloth.piece('mask')
        b = object.__new__(tripo.Body)
        b.P, b.T, b.UV, b.tex, b.k, b.names = p, t, uv, cloth.made().tex, cloth.made().k, []
        b._tree = b._tris = None
        _KEPT['silk'] = b
    return _KEPT['silk']


def colour(p):
    """Tripo's colour at points of the mask at rest on this body."""
    return _silk().colour(own(p))


def _rims(t):
    """The open edges of a sheet, as its triangles turn them."""
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    n = int(t.max()) + 1
    code, back = e[:, 0] * n + e[:, 1], e[:, 1] * n + e[:, 0]
    return e[~np.isin(code, back)]


def _closed_holes(p, t):
    """The small gaps in the sheet closed, each with a fan about its middle."""
    after = {int(a): int(b) for a, b in _rims(t)}
    points, tris, seen = [p], [t], set()
    n = len(p)
    for start in list(after):
        if start in seen:
            continue
        ring, at = [], start
        while at in after and at not in seen:
            seen.add(at)
            ring.append(at)
            at = after[at]
        round_it = float(np.linalg.norm(p[ring] - p[np.roll(ring, -1)], axis=1).sum())
        if at != start or len(ring) < 3 or round_it > HOLE:
            continue
        points.append(p[ring].mean(0)[None])
        tris.append(np.array([(b, a, n) for a, b in zip(ring, ring[1:] + ring[:1])]))
        n += 1
    return np.concatenate(points), np.concatenate(tris)


def _sheet():
    """The outer face alone, in the robed body's frame: the red threads off, the hem's edge evened."""
    p, t = mask.made(16000)
    c = p[t].mean(1)
    rgb = _silk().colour(c)
    red = rgb[:, 0] > 1.9 * rgb[:, 1]
    ribbon = red & (c[:, 1] < 1.56) & (c[:, 2] < -0.02)
    dark = rgb @ [0.30, 0.59, 0.11] < 0.30
    shred = (red & (c[:, 1] > 1.50) & (c[:, 1] < 1.86) & (c[:, 2] < 0.30)) | (dark & (c[:, 0] < -0.20) & (c[:, 1] > 1.50) & (c[:, 1] < 1.82) & (c[:,
            2] < -0.13) & (c[:, 2] > -0.28))
    tongue = (c[:, 0] > 0.09) & (c[:, 1] > 1.58) & (c[:, 1] < 1.715) & (c[:, 2] > 0.10) & (c[:, 2] < 0.315)  # (rags the cut left beside the fall)
    tongue |= (c[:, 0] > 0.10) & (c[:, 0] < 0.225) & (c[:, 1] > 1.58) & (c[:, 1] < 1.80) & (c[:, 2] > 0.19) & (c[:, 2] < 0.325)
    tongue |= (c[:, 0] < -0.055) & (c[:, 0] > -0.215) & (c[:, 1] > 1.58) & (c[:, 1] < 1.785) & (c[:, 2] > 0.195) & (c[:, 2] < 0.305)
    p, t = tripo_field.largest(p, t[~(ribbon | shred | tongue)])
    p, t = _closed_holes(p, t)
    rim = _rims(t)
    for _ in range(10):  # (each point of the edge drawn halfway to the middle of the two beside it)
        beside, many = np.zeros_like(p), np.zeros(len(p))
        for a, b in (rim.T, rim.T[::-1]):
            np.add.at(beside, a, p[b])
            np.add.at(many, a, 1)
        on = many == 2
        p[on] += 0.5 * (beside[on] / 2 - p[on])
    return p, t


def normals(p, t, rounds=4):
    """Each point's normal, evened over its neighbours so many times."""
    fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    n = np.zeros_like(p)
    for i in range(3):
        np.add.at(n, t[:, i], fn)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    for _ in range(rounds):
        m = n.copy()
        for i in range(3):
            np.add.at(m, t[:, i], n[t[:, (i + 1) % 3]] + n[t[:, (i + 2) % 3]])
        n = m / (np.linalg.norm(m, axis=1, keepdims=True) + 1e-12)
    return n


def shell():
    """The mask at rest on this body, both faces: points, triangles, and which points are the inner face's."""
    if 'shell' not in _KEPT:
        from scipy.spatial import cKDTree
        p, t = _sheet()
        p = mask.carried(p, hill.SEAT)
        rim = _rims(t)
        far = cKDTree(p[np.unique(rim)]).query(p)[0]
        under = THIN + (DEEP - THIN) * smooth(0.0, WITHIN, far)
        q = p - normals(p, t) * under[:, None]
        n = len(p)
        a, b = rim.T
        join = np.concatenate([np.stack([b, a, a + n], 1), np.stack([b, a + n, b + n], 1)])
        _KEPT['shell'] = (np.concatenate([p, q]), np.concatenate([t, t[:, ::-1] + n, join]), np.r_[np.zeros(n, bool), np.ones(n, bool)])
    return _KEPT['shell']


def from_edge(p):
    """How far points of the mask at rest on this body lie from its nearest edge."""
    from scipy.spatial import cKDTree
    if 'edge' not in _KEPT:
        P, T, inner = shell()
        n = len(P) // 2
        rim = np.unique(_rims(T[~inner[T].any(1)]))
        _KEPT['edge'] = cKDTree(P[rim[rim < n]])
    return _KEPT['edge'].query(p)[0]


def falls_before(p):
    """Whether points of the mask at rest are of the long fall that hangs before the throat, clear of what is under the silk."""
    q = own(p)
    return (q[:, 2] > 0.36) & (q[:, 1] < 2.0)


def shares(p):
    """How much each of high_priest_mask.NAMES holds of points of the mask at rest on this body."""
    return mask.shares(own(p))
