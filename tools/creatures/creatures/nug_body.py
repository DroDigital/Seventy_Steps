"""
Nug's body as generated, made whole, and its skin's weights (docs/creature_models/nug.md, Reference synthesis). Tripo AI made the mass
from the sheet's third prompt (the take the sheet names): a headless heaving lump of ivory-pink flesh crouched on four limbs, black
globe eyes of every size bulging all over it and a cluster of them over the front, hooked pale horns on its crown, the front split from
top to bottom by a tall maw between two thick toothed lips, a long bony ridge hanging down before it from the crown like a lolling
tongue, two long knuckled forelimbs set wide on hooked black claws and two short hind legs folded under it; tripo_body.py brought it
unrigged to build/nug/body.npz (`--ahead x`). Here it is grown to 5.81 m and remeshed closed (the maw is the body's own opening: nothing
is cut). Weighted by region onto the module's own skeleton: each limb's column to its own bones (the left forelimb and hind leg lie in
one column, told apart by which bones lie nearer), the shoulders to the collar and the chest, the rest to the trunk by distance; then
the lips, the hanging ridge (`beak`), the maw's red inside (`throat`), the side folds and the back's knots take their shares by hand.
The body Tripo made is not even: its left forelimb reaches further ahead, its right hind leg is drawn in under it, so each side's
joints are its own. Its left is +x, it faces +z.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo

GROWN = 5.81  # the top of the mass (data/bodies.ts: H)
VOXEL = 0.022  # (metres) the voxel it is made again on before the collapse (Mother Hydra's)
MID = -0.12  # the maw's middle across (the body is not even: its lips meet a little to its right)
SHAPE = 'v1'  # (bumped when the making changes: the cached body is made again)
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_BODY, _SHAPED = [], []


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def made():
    """The body as made and grown (its texture read for the page; read once)."""
    if not _BODY:
        _BODY.append(tripo.Body('nug', GROWN))
    return _BODY[0]


def shaped():
    """The body to build on: grown and made again on voxels, its one great piece (points, triangles), cached in its work folder."""
    if _SHAPED:
        return _SHAPED[0]
    body = made()
    key = hashlib.sha1(repr((SHAPE, GROWN, VOXEL, body.P.shape)).encode()).hexdigest()[:12]
    path = os.path.join(HERE, 'build', 'nug', f'shaped_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        _SHAPED.append((d['P'], d['T']))
        return _SHAPED[0]
    from mesh_close import largest_closed
    P, T = largest_closed(*body.welded(), VOXEL)
    P[:, 1] -= max(0.0, P[:, 1].min())
    np.savez_compressed(path, P=P, T=T)
    _SHAPED.append((P, T))
    return _SHAPED[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, seg, sk):
    """Each region of the body and the bones that share it, first come first served: a forelimb's hand, then its arm (where the arm
    lies nearer than the hind leg in the same column), a hind leg, the shoulders, the rest the trunk's."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        side = x * sx
        arm = near('arm' + s, 'fore' + s, 'hand' + s)
        leg = near('thigh' + s, 'shin' + s, 'foot' + s)
        out.append(((side > 1.6) & (y < 0.9) & (near('hand' + s) < 0.9) & (near('fore' + s, 'hand' + s) < leg), ['hand' + s], 0.1))  # (the claws, all of them)
        out.append(((side > 1.6) & (y < 1.25) & (near('hand' + s) < 0.5) & (near('hand' + s) < leg), ['fore' + s, 'hand' + s], 0.1))
        wrist = sk.head[sk.index('hand' + s)]
        out.append(((side > 1.3) & (y < 1.6) & (z > wrist[2] - 0.2) & (arm < 0.85) & (arm < leg - 0.04), ['fore' + s, 'hand' + s], 0.12))  # (the knuckled front)
        out.append(((side > 1.3) & (arm < 0.6) & (arm < leg - 0.04) & (y < 3.4), ['arm' + s, 'fore' + s, 'hand' + s], 0.12))
        out.append(((side > -0.1) & (y < 0.6) & (near('foot' + s) < 0.8) & (near('foot' + s) < near('fore' + s, 'hand' + s)), ['shin' + s, 'foot' + s], 0.12))  # (the hoof and its heel)
        out.append(((side > -0.1) & (leg < 0.62) & (y < 2.3), ['thigh' + s, 'shin' + s, 'foot' + s, 'hips'], 0.14))
        out.append(((side > 1.0) & (y > 3.0) & (near('clav' + s, 'arm' + s) < 0.6), ['clav' + s, 'arm' + s, 'chest', 'spine'], 0.2))
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'head'], 0.4))
    return out


def weights(names, sk, points):
    """Per-point skin weights over the skeleton's bones (no chain's: its pieces are weighted along it, nug_tentacles)."""
    p = np.asarray(points, float)
    seg = {}
    for n in names:
        i = sk.index(n)
        kids = sk.children(i)
        tail = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i])
        seg[n] = _segment(p, sk.head[i], tail)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    taken = np.zeros(len(p), bool)
    for mask, bones, fall in _regions(p, seg, sk):
        mask = mask & ~taken
        if not mask.any():
            continue
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    trunk = ('hips', 'spine', 'chest', 'head')
    shares = [(lip(p, 1.0), trunk, 'lipL'), (lip(p, -1.0), trunk, 'lipR'), (throat(p), trunk + ('lipL', 'lipR'), 'throat')]
    beak = _beak(p, seg)
    for k, b in enumerate(('beak0', 'beak1', 'beak2')):
        shares.append((beak[k], trunk, b))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        shares.append((fold(p, sx), trunk + ('clav' + s, 'arm' + s), 'fold' + s))
    for k, c in enumerate(KNOTS):
        shares.append((knot(p, c), trunk, f'knot{k}'))
    for share, froms, to in shares:
        for f in froms:
            moved = w[:, col[f]] * share
            w[:, col[f]] -= moved
            w[:, col[to]] += moved
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    if len(p) == len(shaped()[0]):  # (on the body built on: each forelimb's root blended into the flank it grows from)
        w = _soften(w, shaped()[1], (np.abs(p[:, 0]) > 1.2) & (p[:, 1] > 0.7) & (p[:, 1] < 3.6), SOFTEN)
    return w


SOFTEN = 260  # rounds of blending each point's weights with its neighbours' about the forelimbs' roots (the body grows them from its flanks)


def _soften(w, T, zone, rounds):
    """Each point of `zone` given half its own weights and half its neighbours' (along the mesh's edges), `rounds` times: a limb fused
    into the body it grows from then stretches the flank with it as it lifts, not tears from it."""
    from scipy.sparse import coo_matrix
    T = np.asarray(T, int)
    a, b = T.ravel(), np.roll(T, -1, 1).ravel()
    n = len(w)
    A = coo_matrix((np.ones(2 * len(a)), (np.r_[a, b], np.r_[b, a])), shape=(n, n)).tocsr()
    A.data[:] = 1.0
    deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1.0)[:, None]
    for _ in range(rounds):
        w[zone] = 0.5 * w[zone] + 0.5 * (A @ w)[zone] / deg[zone]
    return w


def lip(p, sx):
    """A side's lip: the front of the mass beside the maw, from its edge out to where the cheek of the mass turns back, down the maw's
    length (its corners at top and bottom held by the trunk)."""
    x, y, z = p[:, 0] - MID, p[:, 1], p[:, 2]
    side = x * sx
    return (smooth(-0.05, 0.12, side) * smooth(1.05, 0.7, side) * smooth(0.45, 0.75, z) * smooth(1.15, 1.6, y) * smooth(4.7, 4.25, y)
            * smooth(1.55, 1.3, z))


def throat(p):
    """The maw's red inside: its back wall and its floor, behind the lips."""
    x, y, z = p[:, 0] - MID, p[:, 1], p[:, 2]
    return smooth(0.45, 0.25, np.abs(x)) * smooth(0.2, 0.42, z) * smooth(1.0, 0.85, z) * smooth(1.3, 1.6, y) * smooth(4.4, 4.1, y)


BEAK = ((-0.05, 4.55, 1.5), (-0.05, 3.45, 1.86), (-0.03, 2.25, 1.8), (0.0, 0.95, 1.62), (0.02, 0.72, 1.58))  # the hanging ridge's line, top down


def _beak(p, seg):
    """The ridge hanging before the maw: what lies within it (in front of the lips, near its line), shared down its three bones."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    line = np.array(BEAK)
    d = np.min([_segment(p, line[i], line[i + 1]) for i in range(len(line) - 1)], axis=0)
    on = smooth(0.4, 0.3, d) * smooth(1.32, 1.48, z) * smooth(4.6, 4.3, y)
    out = []
    for k in range(3):
        a, b = line[k], line[k + 1] if k < 2 else line[-1]
        mine = _segment(p, a, b)
        out.append(mine)
    out = np.array(out)
    k = np.exp(-((out - out.min(0)) / 0.15) ** 2)
    k /= k.sum(0)
    return k * on


def fold(p, sx):
    """A side's fold: the flank behind the shoulder, where the slits open for the burst."""
    c = np.array(FOLDS['L' if sx > 0 else 'R'])
    d = np.linalg.norm((p - c) / [0.35, 0.55, 0.45], axis=1)
    return smooth(1.0, 0.6, d)


def knot(p, c):
    """One of the back's swollen knots (they swell in turn for the boils)."""
    return smooth(0.42, 0.25, np.linalg.norm(p - np.asarray(c), axis=1))


FOLDS = {'L': (1.48, 3.2, -0.9), 'R': (-1.72, 3.15, -0.9)}  # each flank's fold, on its surface behind the shoulder
KNOTS = ((0.4, 4.49, -1.3), (-0.35, 3.94, -1.42), (0.4, 3.28, -1.76), (-0.24, 2.57, -1.79))  # the back's knots, top down, on its surface
