"""
The High Priest's silk (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22), which both his bodies wear: Tripo AI's robed body
(`build/high_priest/body.npz`) grown to his height, its hem drawn in, and cut into the pieces it is made of: the paler `mask` laid over
the crown and hanging before and behind, the red-bordered `cape`, the two sleeves closed over the paws, and the `robe`. The first body
(high_priest.py) wears all of it; at the change (high_priest_change.py) the cape and the emptied sleeves are left on the floor and the
second (high_priest_eldritch.py) carries on the same mask and the same robe, slid down, in the same colours.

The pieces are one shell as made. Each is known by where it lies and by the crease at its lip: labels spread over the skin from seeds
(a random walk on the mesh gathered into cells of `CELL`), all but stopped where the skin folds inward. Its left is +x; it faces +z;
metres.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import tripo  # noqa: E402

BODY = 'high_priest'  # the work folder Tripo's robed body lies in
HEIGHT = 2.16  # his capsule's (data/entities/named.ts: a scale of 2.4, a robed body's 0.9 of it)
SHIFT = -0.14  # metres back: as made it leans out over its toes, and its column stands before its own middle
HEM = {'below': 0.46, 'beyond': 0.52, 'keep': 0.42}  # as made the hem lies as wide as he is tall: under `below`, what lies past `beyond` of the middle keeps this much of its way out
PIECES = ('mask', 'cape', 'sleeveL', 'sleeveR', 'robe')
CELL = 0.012
CREASE = 9.0  # how hard an inward fold stops a label
# how bright the palest of Tripo's silk (the mask) is laid, of its own: at 1.0 it burnt like a lamp in the Dreamlands' light, where he is met, and at
# 0.62 its folds were still lost within three metres of the lantern
PALE = 0.52
LUMA = (0.35, 0.80)  # from what brightness the silk is taken down, and from what all the way: the robe's gold and dark red lie as Tripo made them
WARM = (1.10, 0.95, 0.52)  # and the palest turned back to gold: "a yellow silken mask" (laid lower, with less gold, it went khaki by moon)
MATTER = (0.5, 0.33, 0.09)  # the silk's middle colour as laid: what the game tones either body from (their OWN_MATTER)

_made = None


def smooth(lo, hi, v):
    t = np.clip((v - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def laid(rgb):
    """Tripo's silk as it lies on either body's page: one rule for both, so nothing changes colour with the body."""
    rgb = np.asarray(rgb, float)
    pale = smooth(*LUMA, rgb @ np.array([0.2126, 0.7152, 0.0722]))[..., None]
    return rgb * (1.0 + (PALE - 1.0) * pale) * (1.0 + (np.array(WARM) - 1.0) * pale)


def drawn_in(p):
    """The hem drawn in toward him: nobody who stands before him stands on his silk."""
    p = np.array(p, float)
    r = np.linalg.norm(p[:, [0, 2]], axis=1)
    low = 1.0 - smooth(HEM['below'] * 0.45, HEM['below'], p[:, 1])
    out = np.maximum(r - HEM['beyond'], 0.0)
    to = r - out * (1.0 - HEM['keep']) * low
    k = to / np.maximum(r, 1e-6)
    p[:, 0] *= k
    p[:, 2] *= k
    return p


def made():
    """Tripo's robed body as he wears it: grown, stood over his own middle, the hem drawn in (a tripo.Body)."""
    global _made
    if _made is None:
        _made = tripo.Body(BODY, HEIGHT)
        _made.P[:, 1] -= _made.P[:, 1].min()
        _made.P[:, 2] += SHIFT
        _made.P = drawn_in(_made.P)
    return _made


def _seeds(q, n):
    """Where each piece surely is, on the body as made (before SHIFT): q the cells' middles, n their normals."""
    x, y, z = q.T
    front, back = n[:, 2] > 0.2, n[:, 2] < 0.0
    mask, cape, left, right, robe = range(5)
    out = [
        (robe, y < 0.62),
        (robe, front & (y < 0.95) & (np.abs(x) < 0.33) & (z > 0.45)),
        (robe, back & (y < 0.96) & (np.abs(x) < 0.25) & (z < 0.2)),
        (robe, back & (y < 0.9) & (np.abs(x) < 0.45) & (z < 0.2)),
        (robe, back & (y > 0.92) & (y < 1.08) & (np.abs(x) > 0.24) & (np.abs(x) < 0.42) & (z < 0.1)),
        (robe, front & (x > -0.27) & (x < -0.17) & (y > 1.05) & (y < 1.3) & (z > 0.3)),
        (robe, front & (x > 0.25) & (x < 0.36) & (y > 1.05) & (y < 1.3) & (z > 0.3)),
        (cape, front & (x > -0.3) & (x < -0.19) & (y > 1.5) & (y < 1.68) & (z > 0.25)),
        (cape, front & (x > 0.25) & (x < 0.42) & (y > 1.5) & (y < 1.68) & (z > 0.25)),
        (cape, back & (y > 1.05) & (y < 1.22) & (np.abs(x) < 0.12) & (z < 0.0)),
        (cape, back & (y > 1.33) & (y < 1.42) & (np.abs(x) > 0.36) & (np.abs(x) < 0.46)),
        (cape, back & (x > -0.4) & (x < -0.27) & (y > 1.32) & (y < 1.42) & (z < 0.1)),
        (cape, back & (x > 0.27) & (x < 0.36) & (y > 1.24) & (y < 1.3) & (z < 0.1)),
        (mask, y > 2.02),
        (mask, front & (np.abs(x - 0.04) < 0.09) & (y > 1.2) & (y < 2.0) & (z > 0.5)),
        (mask, back & (np.abs(x) < 0.12) & (y > 1.45) & (y < 1.95)),
        (mask, back & (np.abs(x) < 0.25) & (y > 1.5) & (y < 1.7) & (z < 0.05)),
    ]
    for s, sleeve in ((1.0, left), (-1.0, right)):
        out += [
            (cape, (s * x > 0.45) & (y > 1.52) & (y < 1.62)),
            (sleeve, (s * x > 0.5) & (y > 0.78) & (y < 0.98) & (z > 0.38)),
            (sleeve, (s * x > 0.56) & (y > 1.05) & (y < 1.3) & (z > 0.05)),
            (sleeve, (s * x > 0.5) & (s * x < 0.66) & (y > 1.36) & (y < 1.43) & (z > 0.05) & (z < 0.35)),
        ]
    return out


def _walk():
    """Each point's share of each piece, (N, 5): how surely a walk over the skin from it ends in that piece's seeds."""
    from scipy.sparse import coo_matrix, diags
    from scipy.sparse.linalg import cg
    body = tripo.Body(BODY, HEIGHT)
    p, t = body.P, body.T
    p[:, 1] -= p[:, 1].min()
    fn = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    vn = np.zeros_like(p)
    for i in range(3):
        np.add.at(vn, t[:, i], fn)
    vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12
    cell = np.floor(p / CELL).astype(np.int64) + 4000
    side = (vn[:, 0] > 0) * 1 + (vn[:, 2] > 0) * 2  # (two sheets that touch stay two)
    code = ((cell[:, 0] * 10 ** 9 + cell[:, 1] * 10 ** 5 + cell[:, 2]) * 4) + side
    inv = np.unique(code, return_inverse=True)[1].reshape(-1)
    n = inv.max() + 1
    count = np.bincount(inv, minlength=n)
    q = np.stack([np.bincount(inv, p[:, i], n) / count for i in range(3)], 1)
    m = np.stack([np.bincount(inv, vn[:, i], n) / count for i in range(3)], 1)
    m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12
    e = inv[np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])]
    e = np.unique(np.sort(e[e[:, 0] != e[:, 1]], 1), axis=0)
    d = q[e[:, 1]] - q[e[:, 0]]
    fold = np.clip(-((m[e[:, 1]] - m[e[:, 0]]) * d).sum(1) / (np.linalg.norm(d, axis=1) + 1e-9), 0.0, 2.0)
    w = np.exp(-CREASE * fold) + 0.004
    a = coo_matrix((np.r_[w, w], (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
    seed = np.full(n, -1)
    for i, where in _seeds(q, m):
        seed[where] = i
    free = seed < 0
    lap = (diags(np.asarray(a.sum(1)).ravel()) - a).tocsr()
    inner, border = lap[free][:, free], -lap[free][:, ~free]
    pre = diags(1.0 / np.maximum(inner.diagonal(), 1e-9))
    out = np.zeros((n, len(PIECES)))
    for i in range(len(PIECES)):
        out[seed == i, i] = 1.0
        out[free, i] = cg(inner, border @ (seed[~free] == i).astype(float), rtol=1e-6, maxiter=4000, M=pre)[0]
    out = np.clip(out, 0.0, 1.0)
    return (out / np.maximum(out.sum(1, keepdims=True), 1e-9))[inv].astype(np.float32)


def shares():
    """Each point of `made()`'s share of each of PIECES, (N, 5), summing to one; kept in the work folder."""
    path = os.path.join(HERE, '..', 'build', BODY, 'cloth.npz')
    if os.path.exists(path):
        return np.load(path)['shares']
    out = _walk()
    np.savez(path, shares=out)
    return out


def labels():
    """The piece each point is of, an index of PIECES."""
    return shares().argmax(1)


def piece(*names):
    """The triangles of these pieces alone (each by its corners' most), as (points, triangles, uv) of an open sheet of `made()`, its
    points numbered anew; the texture is `made().tex`."""
    body = made()
    want = np.isin(labels(), [PIECES.index(n) for n in names])
    tris = body.T[want[body.T].sum(1) >= 2]
    used, inverse = np.unique(tris, return_inverse=True)
    corner = np.asarray(body.UV).reshape(len(body.T), 3, 2)[want[body.T].sum(1) >= 2]
    return body.P[used], inverse.reshape(-1, 3), corner
