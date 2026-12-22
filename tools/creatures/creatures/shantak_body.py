"""
The shantak's body as generated, and its skin's weights (docs/creature_models/shantak.md). Tripo AI made it whole from the sheet's prompt
(one take, 2026-12-21: the sheet has its task); tripo_body.py brought it unrigged to build/shantak/body.npz, turned to face +z. Here it is
grown so that its ears' points stand at the capsule's 3.22 m, its wings grown about their roots (shantak_rig.grow), and weighted onto the
module's own skeleton. It is weighted as it was made, where its limbs' lines are plainest, on its skin gathered into cells of two
centimetres joined where the skin joins them: each cell takes the bones nearest for their girth, a wing's by how near each finger lies (a
web is held by the fingers either side of it), the jaw what lies under the line of the open mouth; then the weights are let run a little
along the skin, so that no seam between two regions tears. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import shantak_rig as rig_
import tripo
from region_skin import segment, smooth
from shantak_rig import GROWN, MADE, NECK, SIDES, TAIL, leg, wing

CELL = 0.02  # metres: the skin's cells its weights are reckoned on
RUN = 9  # how many times the weights run to the cells about them, half at a time: some four centimetres
GIRTH = {'hips': 0.4, 'spine': 0.42, 'chest': 0.4, 'neck1': 0.3, 'neck2': 0.24, 'neck3': 0.2, 'neck4': 0.2,  # how thick the body is about each bone
         'thigh': 0.2, 'shin': 0.11, 'shank': 0.07, 'foot': 0.12, 'toe': 0.05,
         'tail1': 0.24, 'tail2': 0.2, 'tail3': 0.16, 'tail4': 0.13, 'tail5': 0.1, 'tail6': 0.07}
_BODY = []
_SKIN = []


def made():
    """The body grown, wings and all (its texture read for the page; read once)."""
    if not _BODY:
        body = tripo.Body('shantak', GROWN)
        body.raw = body.P
        body.P = rig_.grow(body.raw)
        _BODY.append(body)
    return _BODY[0]


def _cells(points, tris):
    """The skin gathered into cells: each cell's middle, and which touch (pairs, both ways)."""
    at = np.floor(points / CELL).astype(np.int64)
    at -= at.min(0)
    size = at.max(0) + 1
    key = (at[:, 0] * size[1] + at[:, 1]) * size[2] + at[:, 2]
    _, cell = np.unique(key, return_inverse=True)
    n = int(cell.max()) + 1
    count = np.bincount(cell, minlength=n)
    mid = np.stack([np.bincount(cell, points[:, i], n) / count for i in range(3)], 1)
    ends = cell[tris]
    pairs = np.concatenate([ends[:, [0, 1]], ends[:, [1, 2]], ends[:, [2, 0]]])
    pairs = pairs[pairs[:, 0] != pairs[:, 1]]
    pairs = np.unique(np.concatenate([pairs, pairs[:, ::-1]]), axis=0)
    return mid, pairs


def _girth(name):
    if name in GIRTH:
        return GIRTH[name]
    return next(v for k, v in GIRTH.items() if name.startswith(k))


def _head(p, w, col):
    """The head, forward of the neck: the jaw under the open mouth's line, the lips at its corners, the ears; the rest the skull."""
    y, z = p[:, 1], p[:, 2]
    side = np.abs(p[:, 0])
    dy, dz = y - MADE['jaw'][1], z - MADE['jaw'][2]
    turn = np.degrees(np.arctan2(dy, dz))  # round the jaw's hinge: 0 ahead, -90 straight down
    far = np.hypot(dy, dz)
    head = (z > 1.14 - 0.25 * (y - 2.86)) & (y > 2.6) & (side < 0.3) | (turn > -104.0) & (turn < 0.0) & (far < 0.62) & (z > 1.17) & (y > 2.3) & (side < 0.2)
    q = p[head]
    share = np.zeros((len(q), len(col)))
    share[:, col['head']] = 1.0

    def give(to, amount):
        amount = np.clip(amount, 0.0, 1.0)
        share[:] *= (1.0 - amount)[:, None]
        share[:, col[to]] += amount
    under = smooth(-30.0, -42.0, turn[head]) * smooth(0.03, 0.12, far[head]) * smooth(-112.0, -98.0, turn[head])
    give('jaw', under)
    for s, m in zip(SIDES, (1.0, -1.0)):
        mine = q[:, 0] * m > 0.03
        lip = segment(q, rig_.side_of(MADE['lip'], s), rig_.side_of(MADE['lipEnd'], s))
        give('lip' + s, np.where(mine & (turn[head] > -34.0), 0.8 * smooth(0.1, 0.02, lip), 0.0))
        give('ear' + s, np.where(mine & (q[:, 2] < 1.33), smooth(2.99, 3.06, q[:, 1]) * smooth(0.05, 0.075, np.abs(q[:, 0])), 0.0))
    w[head] = share
    return head


def _wings(p, w, col, bones):
    """Each wing: its web to the fingers either side of each place, its arm to the arm's bones, the shoulder to the blade."""
    far = rig_.out(p)
    for s, m in zip(SIDES, (1.0, -1.0)):
        on = (far > 0.0) & (p[:, 0] * m > 0.0)
        q = p[on]
        names = wing(s)[1:]
        d = np.stack([bones[n](q) for n in names], 1)
        near = 1.0 / (d * d + 0.03 ** 2) ** 1.6
        near /= near.sum(1, keepdims=True)
        root = smooth(0.0, 0.2, far[on])[:, None]  # the flank and the breast's side hold it where it leaves them
        w[on] *= 1.0 - root
        for k, n in enumerate(names):
            w[on, col[n]] += near[:, k] * root[:, 0]
    for s, m in zip(SIDES, (1.0, -1.0)):  # the blade under the shoulder's mass
        near = segment(p, rig_.side_of(MADE['scap'], s), rig_.side_of(MADE['shoulder'], s))
        share = 0.7 * smooth(0.3, 0.1, near) * smooth(0.06, 0.16, p[:, 0] * m) * smooth(1.6, 1.85, p[:, 1])
        w *= (1.0 - share)[:, None]
        w[:, col['scap' + s]] += share


def skin():
    """The cells' places on the grown body, and each one's weights over the skeleton's bones."""
    if _SKIN:
        return _SKIN[0]
    from scipy.sparse import coo_matrix, diags
    body = made()
    p, pairs = _cells(body.raw, body.T)
    sk = rig_.skeleton(MADE)
    col = {n: i for i, n in enumerate(sk.names)}
    lines = {}
    for n in sk.names:
        i = sk.index(n)
        kids = sk.children(i)
        lines[n] = (sk.head[i], sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i]))
    bones = {n: (lambda q, a=a, b=b: segment(q, a, b)) for n, (a, b) in lines.items()}
    w = np.zeros((len(p), len(sk.names)))
    trunk = ['hips', 'spine', 'chest'] + NECK
    plain = trunk + TAIL + [b for s in SIDES for b in leg(s)]
    d = np.stack([bones[n](p) / _girth(n) for n in plain], 1)
    for k, n in enumerate(plain):  # (a leg holds nothing over the body's middle, the tail nothing before its root)
        if n[-1] in SIDES or n[-2:-1] in SIDES:
            s = n[-1] if n[-1] in SIDES else n[-2]
            d[p[:, 0] * (1.0 if s == 'L' else -1.0) < 0.06, k] = 99.0
        if n.startswith('tail'):
            d[p[:, 2] > 0.12, k] = 99.0
    share = np.exp(-((d - d.min(1, keepdims=True)) / 0.4) ** 2)
    w[:, [col[n] for n in plain]] = share / share.sum(1, keepdims=True)
    _wings(p, w, col, bones)
    _head(p, w, col)
    n = len(p)
    near = coo_matrix((np.ones(len(pairs)), (pairs[:, 0], pairs[:, 1])), shape=(n, n)).tocsr()
    near = diags(1.0 / np.maximum(np.asarray(near.sum(1)).ravel(), 1.0)) @ near
    for _ in range(RUN):
        w = 0.5 * w + 0.5 * (near @ w)
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    _SKIN.append((rig_.grow(p), w))
    return _SKIN[0]


class Grown(tripo.Fitted):
    """The module's skeleton, its skin the body's own as weighted here."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            cells, self._w = skin()
            self._near = cKDTree(cells)
        return self._w

    @property
    def body(self):
        return made()


class Cells:
    """The cells as a body's points: what the capsules are fitted to (tripo.clay)."""

    @property
    def P(self):
        return skin()[0]
