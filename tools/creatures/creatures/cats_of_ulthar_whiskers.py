"""
The old general's whiskers ("whiskers bristling at a martial angle", The Dream-Quest; docs/creature_models/cats_of_ulthar.md). Tripo AI made them
with the body, each a straw four millimetres thick; the body is built without them (cats_of_ulthar_body._edit), and here each is found again on
the body as it was made, its own line down its middle, and laid back on that line fine as a whisker: a thin three-sided spike on a bone a side.
"""

from __future__ import annotations

import numpy as np

import cats_of_ulthar_body as made_by

LEAST = 500  # points of a straw of Tripo's: what has fewer is a scrap of one
OFF = 0.0045  # metres off the built body: past this a point is a straw's
THICK = (0.00125, 0.0009)  # its half thickness at the lip and halfway; its tip is a point
LONGER = 1.18  # Tripo ended each blunt: drawn out to its point
SUNK = 0.004  # its root this deep in the lip
TRIS = 9
_LINES = []


def _straws():
    """Each straw's points, by side."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.spatial import cKDTree
    built = made_by.shaped()[0]
    pts, tris = made_by.made().welded()
    face = made_by._face(pts) & (pts[:, 1] < 0.44)
    far = np.zeros(len(pts))
    far[face] = cKDTree(built).query(pts[face], workers=-1)[0]
    off = far > OFF
    t = tris[off[tris].all(1)]
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]]])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(pts), len(pts))), directed=False)[1]
    many = np.bincount(label[off])
    return [(pts[off & (label == k)], far[off & (label == k)]) for k in np.flatnonzero(many >= LEAST)]


def lines():
    """Each whisker's line: (side, its root in the lip, its middle, its tip)."""
    if not _LINES:
        for q, far in _straws():
            root = q[far < np.quantile(far, 0.08)].mean(0)
            along = q - root
            tip = q[np.linalg.norm(along, axis=1) > np.quantile(np.linalg.norm(along, axis=1), 0.95)].mean(0)
            d = (tip - root) / np.linalg.norm(tip - root)
            s = along @ d
            half = q[np.abs(s - 0.5 * np.linalg.norm(tip - root)) < 0.004].mean(0)
            _LINES.append(('L' if root[0] > 0 else 'R', root - (half - root) / np.linalg.norm(half - root) * SUNK, half, root + (tip - root) * LONGER))
    return _LINES


def laid():
    """The whiskers as built: points, triangles, and each point's bone."""
    pts, tris, bones = [], [], []
    for side, root, half, tip in lines():
        d = (tip - root) / np.linalg.norm(tip - root)
        u = np.cross(d, [0.0, 1.0, 0.0])
        u /= np.linalg.norm(u)
        v = np.cross(u, d)
        at = len(pts)
        for c, r in ((root, THICK[0]), (half, THICK[1])):
            pts += [c + r * (np.cos(a) * u + np.sin(a) * v) for a in (np.pi / 2, np.pi / 2 + 2 * np.pi / 3, np.pi / 2 + 4 * np.pi / 3)]
        pts.append(tip)
        for i in range(3):
            j = (i + 1) % 3
            tris += [(at + i, at + 3 + i, at + 3 + j), (at + i, at + 3 + j, at + j), (at + 3 + i, at + 6, at + 3 + j)]
        bones += ['whisk' + side] * 7
    p, t = np.array(pts), np.array(tris)
    n = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    middle = np.repeat([(a + b + c) / 3 for _, a, b, c in lines()], TRIS, axis=0)
    axis = np.repeat([(c - a) / np.linalg.norm(c - a) for _, a, b, c in lines()], TRIS, axis=0)
    out = p[t].mean(1) - middle
    out -= axis * np.einsum('ij,ij->i', out, axis)[:, None]
    if np.einsum('ij,ij->i', n, out).sum() < 0:
        t = t[:, ::-1]
    return p, t, bones
