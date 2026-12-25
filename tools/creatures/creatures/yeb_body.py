"""
Yeb's body as generated, made whole, lifted and its skin's weights (docs/creature_models/yeb.md, Reference synthesis). Tripo AI made the
pod from the sheet's second prompt (`a2`, the take the sheet names): a black pod of wet ridged shell set with thorns and warts, two great
curved plates on its flanks sweeping forward and down to pincer points like a scarab's mandibles, two hooked crests on its top, a red
cleft down its front between ribbed edges with one round eye in it, and under it a compact root (`bulb`) that the limbs hang from;
tripo_body.py brought it unrigged to build/yeb/body.npz (`--ahead=-y`). Here it is grown to 4.26 m and remeshed closed, and lifted 1.2 m
off the ground: Yeb floats, held up on the four supports that reach down from its root (the author, 2026-12-21, asked: "Should yeb float
with just moving tendrils hanging down which also attack?"; docs/DECISIONS.md), its root low enough for the cane. Weighted by region onto
the module's own skeleton: each plate to its two bones (the shell from its hinge on the flank down to the widest, then the pincer), each
crest to its two, the root to its own bone, the rest to the trunk (`pod`, `core`, `crown`) by distance; the cleft's red inside takes its
share by hand. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo

GROWN = 4.26  # the pod's size, from the root's foot to the crests' top (data/bodies.ts H 5.46, less the lift)
LIFT = 1.2  # metres it floats: the root's foot above the ground
VOXEL = 0.02  # (metres) the voxel it is made again on before the collapse
SHAPE = 'v1'  # (bumped when the making changes: the cached body is made again)
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_BODY, _SHAPED = [], []

PLATES = {  # each plate's line: its hinge on the flank, its widest, the pincer's point (measured on the lifted body)
    'L': ((0.72, 4.35, -0.3), (1.6, 2.75, 0.62), (1.17, 1.52, 0.82)),
    'R': ((-0.72, 4.35, -0.3), (-1.6, 2.75, 0.62), (-1.15, 1.51, 0.79)),
}
CRESTS = {  # each crest's root, its top, its hooked end
    'L': ((0.42, 4.8, -0.15), (0.88, 5.42, 0.12), (1.36, 4.9, -0.12)),
    'R': ((-0.42, 4.8, -0.1), (-0.92, 5.37, 0.3), (-1.27, 4.85, 0.2)),
}
BULB = ((0.0, 2.5, 0.05), (0.0, 1.22, 0.08))  # the root's top, where it leaves the pod, and its foot
EYE = (0.0, 4.3, 0.33)  # the round eye near the cleft's top, a little behind its face (the ball Tripo made in it)
CLEFT = ((0.0, 2.75, 0.62), (0.0, 4.7, 0.6))  # the cleft's foot and its top, on its red floor


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def made():
    """The body as made and grown (its texture read for the page; read once). Its points stand on the ground: `colour` lifts them."""
    if not _BODY:
        _BODY.append(tripo.Body('yeb', GROWN))
    return _BODY[0]


def colour(p):
    """The texture Tripo painted, at points of the lifted body."""
    return made().colour(np.asarray(p, float) - [0.0, LIFT, 0.0])


def shaped():
    """The body to build on: grown, made again on voxels, its one great piece (points, triangles), lifted; cached in its work folder."""
    if _SHAPED:
        return _SHAPED[0]
    body = made()
    key = hashlib.sha1(repr((SHAPE, GROWN, LIFT, VOXEL, body.P.shape)).encode()).hexdigest()[:12]
    path = os.path.join(HERE, 'build', 'yeb', f'shaped_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        _SHAPED.append((d['P'], d['T']))
        return _SHAPED[0]
    from mesh_close import largest_closed
    P, T = largest_closed(*body.welded(), VOXEL)
    P[:, 1] += LIFT - P[:, 1].min()
    np.savez_compressed(path, P=P, T=T)
    _SHAPED.append((P, T))
    return _SHAPED[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, seg):
    """Each region and the bones that share it, first come first served: the root, each plate (out from the pod's sides, or below where
    the pincers leave it), each crest (above the pod's top, out to the side), the rest the trunk's."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = [((y < 2.55) & (np.hypot(x, z - 0.05) < 0.55), ['bulb', 'pod'], 0.18)]
    for s, sx in (('L', 1.0), ('R', -1.0)):
        side = x * sx
        plate = near('plate' + s, 'hook' + s)
        out.append((((side > 0.95) | ((side > 0.55) & (y < 2.9))) & (y < 4.45) & (plate < 0.6), ['plate' + s, 'hook' + s], 0.25))
        out.append(((side > 0.38) & (y > 4.62) & (near('crest' + s, 'crestTip' + s) < 0.4), ['crest' + s, 'crestTip' + s], 0.18))
    out.append((y > -1.0, ['pod', 'core', 'crown'], 0.45))
    return out


def cleft(p):
    """The cleft's red inside, between its ribbed edges: what the cleft bone opens and shuts."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    return smooth(0.3, 0.14, np.abs(x)) * smooth(0.2, 0.42, z) * smooth(2.55, 2.85, y) * smooth(4.95, 4.65, y)


def weights(names, sk, points):
    """Per-point skin weights over the skeleton's bones (no chain's: its pieces are weighted along it, yeb_limbs)."""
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
    for mask, bones, fall in _regions(p, seg):
        mask = mask & ~taken
        if not mask.any():
            continue
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    share = cleft(p)
    for f in ('pod', 'core'):
        moved = w[:, col[f]] * share
        w[:, col[f]] -= moved
        w[:, col['cleft']] += moved
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
