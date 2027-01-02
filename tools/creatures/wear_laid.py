"""
The originals of a creature put together from pieces, laid again as its modules laid them (tools/creatures/wear.py, wear_bodies.py). Its modules know where
each generated point of a piece went; that is all that is needed to find, for any place on the creature, the place on the original it came from
(wear_source.py, `Carried`). One function here to each of the kits the pieces were laid with.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import mesh_ops
import tripo
import wear_retouch
from wear_source import Carried, Source

MANY = 40000  # points of an original its place on the creature is told by
SMALL = 1e-4  # of an original's height: a step along it, to see which way a place on it faces once it is laid
CUT = 1.5  # grains of the field a piece was cut in: so far past the cut a place of its original is still of what was left of it

_originals = {}


def original(piece, height=1.0):
    """An original as it was generated, `height` high (read once); or one in a second picture of its own (wear_retouch.py, `COPIES`)."""
    if (piece, height) not in _originals:
        b = tripo.Body(wear_retouch.source_of(piece), height)
        _originals[piece, height] = Source(piece, b.P, b.T, b.UV)
    return _originals[piece, height]


def spots(source, many=MANY, keep=None):
    """Places spread evenly over an original (of what `keep` allows: (points) -> whether): points, the ways they face."""
    area = np.linalg.norm(np.cross(source.tri[:, 1] - source.tri[:, 0], source.tri[:, 2] - source.tri[:, 0]), axis=1).astype(float)
    if keep is not None:
        area = area * np.asarray(keep(source.mid.astype(float)), bool)
    r = np.random.default_rng(3)
    who = np.unique(r.choice(len(area), many, p=area / area.sum()))
    return source.mid[who].astype(float), source.N[who].astype(float)


def laid_by(source, place, many=MANY, keep=None, on=None):
    """An original laid by a function of its points as generated: (points) -> where they stand on the creature. `on`: the places it is told by, and the ways
    they face, where they are not simply all over it."""
    P, N = on or spots(source, many, keep)
    e = SMALL * float(np.ptp(source.mid[:, 1]))
    a = np.cross(N, np.where(np.abs(N[:, :1]) < 0.7, [[1.0, 0.0, 0.0]], [[0.0, 1.0, 0.0]]))
    a /= np.linalg.norm(a, axis=1, keepdims=True)
    b = np.cross(N, a)
    L = np.asarray(place(P), float)
    along, across, out = ((np.asarray(place(P + e * v), float) - np.asarray(place(P - e * v), float)) / (2 * e) for v in (a, b, N))
    ways = np.cross(along, across)
    ways *= np.where((ways * out).sum(1) < 0, -1.0, 1.0)[:, None]
    fine = np.isfinite(L).all(1) & (np.linalg.norm(ways, axis=1) > 1e-9)
    return Carried(source, L[fine], ways[fine], P[fine], N[fine])


def onto(p, points, faces, k=6):
    """The nearest place to each point on a mesh (`points`, a tree of them): of the triangles about its nearest points."""
    first = np.argsort(faces.ravel(), kind='stable')
    start = np.searchsorted(faces.ravel()[first], np.arange(len(points.data) + 1))
    out, least = p.copy(), np.full(len(p), np.inf)
    near = points.query(p, k=k, workers=-1)[1]
    for j in range(k):
        for n in range(8):  # (the triangles that point has)
            at = start[near[:, j]] + n
            has = at < start[near[:, j] + 1]
            t = points.data[faces[first[at[has]] // 3]]
            q = np.einsum('nk,nkd->nd', tripo._closest(p[has], t), t)
            d = np.linalg.norm(q - p[has], axis=1)
            better = np.flatnonzero(has)[d < least[has]]
            out[better], least[better] = q[d < least[has]], d[d < least[has]]
    return out


def _cut(pieces, kind):
    """What is left of the original of a piece (shells.Piece), one high and turned as the piece is; and places all over the surface the piece was closed to,
    with the ways they face. That surface is the outermost one: a cloth's folds lie in many layers, which come to lie on one another where the piece is drawn
    out or let down, and the stone it was made standing on, or a pipe that stuck out of it, lies nowhere on the creature at all."""
    p = pieces.of[kind]
    b = tripo.Body(wear_retouch.source_of(p.source), 1.0)
    P = np.asarray((p.faced or (lambda q: q))(b.P), float)
    left = p.cut(P[b.T].mean(1), np.zeros(len(b.T))) < CUT * p.voxel
    on, tris = pieces.whole(kind)
    ways = mesh_ops.normals(on, tris)
    some = np.sort(np.random.default_rng(3).permutation(len(on))[:MANY])
    return Source(p.source, P, b.T[left], b.UV[left]), (on[some], ways[some])


def of_laid(laid):
    """Every shell of a creature laid with shells.py (shells.Laid)."""
    cut = {s.kind: None for s in laid.shells}
    for kind in cut:
        cut[kind] = _cut(laid.pieces, kind)
    return [laid_by(cut[s.kind][0], s.place, on=cut[s.kind][1]) for s in laid.shells]


def of_whole(whole, pieces, say=False):
    """Every shell of a creature laid with shelled.py (shelled.Whole): each keeps the generated points it came from beside where they were laid. `pieces`:
    the folders of its originals; which one a shell was cut from is told by those points."""
    sources = {n: original(n) for n in pieces}
    trees = {n: cKDTree(s.mid) for n, s in sources.items()}
    out = []
    for s in whole.shells:
        L, W, _, R = s.cloud[:4]
        some = np.random.default_rng(1).permutation(len(R))[:400]
        far = {n: float(np.median(t.query(np.asarray(R, float)[some])[0])) for n, t in trees.items()}
        best = min(far, key=far.get)
        if say:
            print(f'  {s.name}: {best} ({far[best]:.4f})', flush=True)
        i = np.arange(len(L)) if len(L) <= MANY else np.sort(np.random.default_rng(3).permutation(len(L))[:MANY])
        out.append(Carried(sources[best], np.asarray(L, float)[i], np.asarray(W, float)[i], np.asarray(R, float)[i]))
    return out
