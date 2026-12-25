"""
Everything the Great One is made of, one shell after another (docs/creature_models/great_ones.md): the trunk with its lips cut, the two legs,
the skirt, the mantle, the sash's two ends and the seven locks. Which of them a point is of, and where on its sheet of cloth or hair it
lies, is what its weights (great_ones_skin.py), its charts and its paint are asked by.

    PARTS
    joined()                points, triangles, which of PARTS each point is of
    of(points, faces)       the same for any points of the finished mesh: the shell their whole connected piece lies on
    laid(name, points)      where on a sheet each point lies: across it (u) and down it (v), 0..1
    made_of(name, points)   and which point of the body Tripo made it from is there
"""

from __future__ import annotations

import numpy as np
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import great_ones_body as body
import great_ones_cloth as cloth
import great_ones_hair as hair
import great_ones_mouth as mouth
from hypnos_skin import _links

PARTS = ('trunk', 'legL', 'legR', *cloth.NAMES, *hair.LOCKS)
FINE = {'skirt': (240, 60), 'mantle': (160, 80), 'sashA': (12, 60), 'sashB': (12, 60)}  # how finely each sheet is asked, across and down
_KEPT = {}


def sheet(name):
    return hair.lock(name) if name in hair.LOCKS else cloth.sheet(name)


def joined():
    if 'joined' not in _KEPT:
        P, T, part = [], [], []
        for i, name in enumerate(PARTS):
            p, t = body.low(name) if name in body.TRIS else sheet(name).mesh()
            if name == 'trunk':
                p, t = mouth.parted(p, t)
            elif name in body.TRIS:
                p = body.slimmed(p, name[-1])
            T.append(t + sum(len(q) for q in P))
            P.append(p)
            part.append(np.full(len(p), i))
        _KEPT['joined'] = np.concatenate(P), np.concatenate(T), np.concatenate(part)
        _KEPT['tree'] = cKDTree(_KEPT['joined'][0])
    return _KEPT['joined']


def of(points, faces=None):
    part = joined()[2]
    near = part[_KEPT['tree'].query(points)[1]]
    if faces is None:
        return near
    n, piece = connected_components(_links(len(points), faces), directed=False)
    votes = np.zeros((n, len(PARTS)))
    np.add.at(votes, (piece, near), 1.0)
    return votes.argmax(1)[piece]


def _told(name):
    """A sheet's places, finely: their tree, each one's u and v, and the source's own point there."""
    if name not in _KEPT:
        s = sheet(name)
        u, v = s.grid(*FINE.get(name, (8, 80)))
        _KEPT[name] = cKDTree(s.at(u, v)), u, v, s.of(u, v)
    return _KEPT[name]


def laid(name, points):
    tree, u, v, _ = _told(name)
    d, i = tree.query(points, k=4)
    w = 1.0 / (d + 1e-5) ** 2
    w /= w.sum(1, keepdims=True)
    if sheet(name).closed:  # (round it: the mean of the ways, not of the numbers)
        a = 2.0 * np.pi * u[i]
        across = np.arctan2((np.sin(a) * w).sum(1), (np.cos(a) * w).sum(1)) / (2.0 * np.pi) % 1.0
    else:
        across = (u[i] * w).sum(1)
    return across, (v[i] * w).sum(1)


def made_of(name, points):
    tree, _, _, source = _told(name)
    return source[tree.query(points)[1]]
