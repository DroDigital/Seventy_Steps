"""
The Mi-Go's body as generated, and its skin's weights (the sheet: docs/creature_models/mi_go.md, "How it was made"). Tripo AI made it
from the sheet's words (2026-12-11; the sheet has the prompt and the task ids): tripo_body.py brought the download to
build/mi_go/body.npz unrigged, turned to face +z (`--ahead x`). Here it is grown so that its raised wings' upper edge stands at the
capsule's 1.82 m, and moved to its middle (`DX`); its own wings are cut away and the first generation's set on its back in their place
(`made`). Its skeleton is its own (mi_go.py: the crustaceous under-body and its spiked hind end, the convoluted ellipsoid where a head
would be with six tufts of its short feelers, two bat-like wings of six bones each, and three pairs of jointed legs, the front pair its
nipper-limbs); each point is weighted to the bones of the region it lies in (a wing, a leg, the hind end, the head and its feelers, the
under-body), by how near it lies to each.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 1.82  # the raised wings' upper edge, as made: the capsule's height (the ellipsoid's crown then 1.42 m, the under-body 0.4 to 0.8 m)
DX = 0.009  # how far Tripo stood it to its left of the middle (its six feet's mean), taken off
CUT = 0.26  # its own wings are cut off where they leave the body (|x| past this, above OWN_LOW)
OWN_LOW = 0.7
GRAFT_CUT = 0.3  # the first body's wings, cut where they leave its shoulders (|x| past this, above GRAFT_LOW), not its feelers ahead
GRAFT_LOW = 0.8
GRAFT_SHIFT = (-0.12, 0.0, 0.05)  # and set into this body's back: each drawn in toward the middle (the left's), and forward
EGG = ((0.0, 1.09, 0.03), (0.21, 0.34, 0.26))  # the ellipsoid where a head would be, as made: its middle and its half-widths (x, y, z)
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _parts(T, keep):
    """The connected pieces of the triangles `keep` (a mask), each as a mask of T, largest first."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    idx = np.flatnonzero(keep)
    t = T[idx]
    n = int(T.max()) + 1
    a = np.concatenate([t[:, 0], t[:, 1], t[:, 2]])
    b = np.concatenate([t[:, 1], t[:, 2], t[:, 0]])
    _, lab = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)), directed=False)
    tl = lab[t[:, 0]]
    out = []
    for v in np.unique(tl):
        m = np.zeros(len(T), bool)
        m[idx[tl == v]] = True
        out.append(m)
    return sorted(out, key=lambda m: -m.sum())


def _wings(P, T, cut, low, ahead=None, high=0.86):
    """The two wings of a body: on each side every piece of the triangles wholly past `cut` from the middle and above `low` that
    reaches above `high` (Tripo's web is in many pieces; what stays lower is a leg's knee)."""
    out = []
    for sx in (1.0, -1.0):
        v = (P[:, 0] * sx > cut) & (P[:, 1] > low)
        if ahead is not None:
            v &= ~ahead(P)
        m = np.zeros(len(T), bool)
        for piece in _parts(T, v[T].all(1)):
            if P[T[piece]][..., 1].max() > high:
                m |= piece
        out.append(m)
    return out


def made():
    """The body as made, grown and centred, its own wings taken off and the first generation's set on its back (the author's choice,
    2026-12-11: those wings read better; that body's face, which the tale has not, is left). `wing`: which side's wing each point is of
    (1 the left, -1 the right, 0 none). Built once."""
    if not _BODY:
        b = tripo.Body('mi_go', GROWN)
        b.P = b.P - [DX, 0.0, 0.0]
        own = _wings(b.P, b.T, CUT, OWN_LOW)
        keep = ~(own[0] | own[1])
        g = tripo.Body('mi_go_wings', GROWN)
        theirs = _wings(g.P, g.T, GRAFT_CUT, GRAFT_LOW, ahead=lambda p: (np.abs(p[:, 0]) < GRAFT_CUT + 0.04) & (p[:, 2] > 0.1))
        P, T, UV, side = [b.P], [b.T[keep]], [b.UV[keep] * [0.5, 1.0]], [np.zeros(len(b.P))]
        base = len(b.P)
        for m, sx in zip(theirs, (1.0, -1.0)):
            used, inv = np.unique(g.T[m], return_inverse=True)
            P.append(g.P[used] + np.array(GRAFT_SHIFT) * [sx, 1.0, 1.0])
            T.append(inv.reshape(-1, 3) + base)
            UV.append(g.UV[m] * [0.5, 1.0] + [0.5, 0.0])
            side.append(np.full(len(used), sx))
            base += len(used)
        used = np.unique(np.concatenate(T))  # (the body's own wings' points, now in no triangle, dropped)
        remap = np.full(base, -1)
        remap[used] = np.arange(len(used))
        b.P, b.T, b.UV = np.concatenate(P)[used], remap[np.concatenate(T)], np.concatenate(UV)
        b.wing = np.concatenate(side)[used]
        b.tex = np.concatenate([b.tex, g.tex], axis=1)  # the two pages side by side
        b._tree = b._tris = None
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def egg(p):
    """How far out each point lies on the ellipsoid's scale (1 on its surface as made, more on a feeler standing off it)."""
    (cx, cy, cz), (rx, ry, rz) = EGG
    return np.sqrt(((p[:, 0] - cx) / rx) ** 2 + ((p[:, 1] - cy) / ry) ** 2 + ((p[:, 2] - cz) / rz) ** 2)


ROOTS = ('wingArmL', 'wingArmR', 'wingForeL', 'wingForeR')
LEGS = ('N', 'M', 'H')  # the nipper-limbs ahead, the middle pair, the hindmost pair


def _regions(p, seg):
    """Which bones each point may be weighted to: (mask, bones, falloff in metres); the first region that claims a point keeps it."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        wing = [f'wing{n}{s}' for n in ('Arm', 'Fore', 'F1', 'F2', 'F3', 'F4')]
        out.append((made().wing == sx, wing + ['head'], 0.07))  # (its root blended into the ellipsoid it rises from)
    feelers = [f'feeler{k}' for k in range(6)]
    tufts = (y > 0.9) & (egg(p) > 1.1) & (near(*feelers) < 0.1) & (near(*ROOTS) > 0.1)  # (not the ellipsoid's flank under a wing's root)
    out.append((tufts, feelers + ['head'], 0.04))
    legs = {f'{g}{s}': [f'leg{g}{s}{k}' for k in (1, 2, 3)] for g in LEGS for s in 'LR'}
    nearest_leg = np.min([near(*b) for b in legs.values()], axis=0)
    out.append(((z < -0.2) & (np.abs(x) < 0.14) & (y < 0.62), ['abdomen', 'thorax'], 0.08))  # the hind end's spike
    out_ = np.hypot(x, z)
    leg = (out_ > 0.16) & (y < 0.8) & (nearest_leg < np.where(out_ < 0.3, 0.06, 0.12)) & (nearest_leg < near('thorax') - 0.02)
    out.append((leg, [], 0.0))  # (a leg: its points split among the legs below, weights())
    out.append(((y > 0.84) & (np.abs(x) < 0.3), ['head', 'thorax'], 0.12))
    out.append((y > -1.0, ['thorax', 'head', 'abdomen'], 0.1))
    return out, legs


def weights(names, sk, J):
    """Each point of the body's weights over `names` (N, B): within its region, every bone eased by how much nearer the nearest is."""
    p = made().P
    seg = {}
    for n in names:
        i = sk.index(n)
        kids = sk.children(i)
        tail = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i])
        seg[n] = _segment(p, sk.head[i], tail)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    taken = np.zeros(len(p), bool)
    regions, legs = _regions(p, seg)
    for mask, bones, fall in regions:
        mask = mask & ~taken
        if not bones:  # each leg's points its own: the leg it lies nearest, and the under-body where it roots
            which = np.argmin(np.stack([np.min([seg[b][mask] for b in chain], axis=0) for chain in legs.values()], 1), axis=1)
            for j, chain in enumerate(legs.values()):
                sub = np.flatnonzero(mask)[which == j]
                bones_j = chain + ['thorax']
                d = np.stack([seg[b][sub] for b in bones_j], 1)
                k = np.exp(-((d - d.min(1, keepdims=True)) / 0.04) ** 2)
                for c, b in enumerate(bones_j):
                    w[sub, col[b]] += k[:, c]
            taken |= mask
            continue
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    return w / w.sum(1, keepdims=True)
