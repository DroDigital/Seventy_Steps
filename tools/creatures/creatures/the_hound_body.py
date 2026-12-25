"""
The Hound's body as generated, and its skin's weights (the sheet: docs/creature_models/the_hound.md, "Remade with Tripo"). Tripo AI made it
from the tale's words (2026-12-10; the sheet has the prompt and the task ids): tripo_body.py brought the download to build/the_hound/body.npz
unrigged, turned to face +z (`--ahead x`). Here it is grown so that its raised wings' tips stand where its frames hold them, and moved to
its middle (`DX`). Its skeleton is the Hound's own (the_hound.py: a dog's four legs, the trunk, the neck, the skull and its jaw, the ears,
the amulet on its band, six of the tail, and each wing an arm of two bones and three fingers), fitted to this body; each point is weighted
to the bones of the region it lies in (the amulet, an ear, a wing, a leg, the tail, the head and neck, the trunk), by how near it lies to
each, and the jaw's points are given to the jaw under the line of the open mouth.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 1.604  # its raised wings' tips as made: the frames' 1.6 m (its capsule 1.32 m, the wings 0.3 over it: `model.over`)
DX = 0.008  # how far Tripo stood it to its left of the middle (its four feet's mean), taken off
FLANK = (0.24, 0.38)  # from the middle: within the first the web along the flank is all the trunk's, past the second all the wing's
FLANK_Y = (1.08, 1.22, 1.15, 1.3)  # and below the first, up to the second (the arm's root, above it, stays the wing's); behind
BEHIND = 0.08  # the arm's root (z under this) the web over the back, up to the third and fourth
_BODY = []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def made():
    """The body as made, grown and centred (built once)."""
    if not _BODY:
        b = tripo.Body('the_hound', GROWN)
        b.P = b.P - [DX, 0.0, 0.0]
        _BODY.append(b)
    return _BODY[0]


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _regions(p, seg):
    """Which bones each point may be weighted to: (mask, bones, falloff in metres); the first region that claims a point keeps it."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = [(near('amulet') < 0.032, ['amulet'], 0.02)]
    for s in 'LR':
        out.append(((near('ear' + s) < 0.05) & (y > 1.28), ['ear' + s, 'head'], 0.02))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        wing = ((ax > 0.22) & (y > 0.93)) | (ax > 0.3)
        out.append((wing, [f'wing{s}{k}' for k in range(1, 6)] + ['chest', 'scap' + s], 0.06))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ax = x * sx
        fore = ['scap' + s, 'arm' + s, 'fore' + s, 'paw' + s]
        out.append(((ax > np.where(y > 0.62, 0.11, 0.04)) & (z > 0.12) & (near(*fore[1:]) < np.where(y > 0.6, 0.07, np.where(y > 0.25, 0.1, 0.16))), fore + ['chest'], 0.04))  # (above the elbow, not the ribs inside the upper arm)
        hind = ['thigh' + s, 'shin' + s, 'meta' + s, 'foot' + s]
        out.append(((ax > 0.04) & (z < -0.04) & (near(*hind) < np.where(y > 0.6, 0.08, np.where(y > 0.25, 0.1, 0.16))), hind + ['hips'], 0.04))  # (the toes' claws spread wide)
    tail = [f'tail{i}' for i in range(1, 7)]
    out.append(((z < -0.42) & (near(*tail) < 0.07), tail + ['hips'], 0.05))
    out.append(((z > 0.36) & (y > 0.96) & (np.abs(x) < 0.2), ['chest', 'neck', 'head'], 0.06))
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'neck', 'thighL', 'thighR', 'tail1'], 0.07))  # (the ribs the trunk's, not the swinging blades')
    return out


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
    for mask, bones, fall in _regions(p, seg):
        mask = mask & ~taken
        d = np.stack([seg[b][mask] for b in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, b in enumerate(bones):
            w[mask, col[b]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    for s, sx in (('L', 1.0), ('R', -1.0)):  # the web along the flank is fixed to the trunk, as a bat's is: a swept wing then stretches
        # it, and does not carry it into the back
        high = np.where(p[:, 2] < BEHIND, _smooth(FLANK_Y[3], FLANK_Y[2], p[:, 1]), _smooth(FLANK_Y[1], FLANK_Y[0], p[:, 1]))
        share = _smooth(FLANK[1], FLANK[0], p[:, 0] * sx) * high * (p[:, 2] < 0.3)
        for k in range(1, 6):
            moved = w[:, col[f'wing{s}{k}']] * share
            w[:, col[f'wing{s}{k}']] -= moved
            w[:, col['spine']] += moved * 0.5
            w[:, col['chest']] += moved * 0.5
    jaw = _jaw(p, J)
    for f in ('head', 'neck'):
        moved = w[:, col[f]] * jaw
        w[:, col[f]] -= moved
        w[:, col['jaw']] += moved
    return w / w.sum(1, keepdims=True)


def _jaw(p, J):
    """The lower jaw: the muzzle's points under the open mouth's line (its corner to the lower fangs' front), from the hinge forward,
    between the cheeks (the jaws stand open as made, so the line runs between the teeth)."""
    (az, ay), (bz, by) = J['gape']
    side = ((bz - az) * (p[:, 1] - ay) - (by - ay) * (p[:, 2] - az)) / np.hypot(bz - az, by - ay)  # (below the line: negative)
    hinge = np.asarray(J['jaw'])
    return (_smooth(0.008, -0.008, side) * _smooth(hinge[2] - 0.04, hinge[2] + 0.03, p[:, 2]) * (p[:, 1] > 1.03)
            * _smooth(0.1, 0.075, np.abs(p[:, 0])))
