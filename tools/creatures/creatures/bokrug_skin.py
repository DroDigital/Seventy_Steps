"""
How Bokrug's joined body (bokrug_body.py) is bound to his bones (bokrug.py), each of its shells by a rule of its own:

    the hide   along him by how far from his muzzle a point stands, each joint of the back, the neck and the tail blended wide, so that he bends
               as a newt does; a leg along its own line from the shoulder or the hip down, the hide let go of over the breadth of the
               joint; the shoulder's blade a share of the hide over it; the lower jaw by its bearing about the hinge
    the fin    each point the spines' it stands between (bokrug_fin.py), its rail the back's
    the weed   its own chain's, its cut end the hide's it is set in (bokrug_weed.py)

    weights(names, points, faces)    (N, bones)
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import bokrug_body as made
import bokrug_fin as fin
import bokrug_weed as weed
from tube_dress import _project

smooth = made.smooth

# along him, from the tail's end to the muzzle: each bone, where it gives over to the next, and half the breadth it does it in
LINE = (
    ('tail8', -6.20, 0.26), ('tail7', -5.68, 0.28), ('tail6', -5.14, 0.28), ('tail5', -4.60, 0.28), ('tail4', -4.05, 0.28), ('tail3', -3.50, 0.28),
    ('tail2', -2.95, 0.30), ('tail1', -2.35, 0.32), ('hips', -0.85, 0.46), ('spine', 0.25, 0.46), ('chest', 1.15, 0.36), ('neck', 1.75, 0.30),
    ('nape', 2.25, 0.26), ('head', None, None),
)
HINGE = (2.13, 2.30)  # the jaw's: height, along
LEGS = {  # each leg's line (its left one; the right is its mirror): joints from the trunk out, half the breadth each gives way in
    'fore': (((0.98, 1.95, 0.42), (1.68, 1.20, 0.42), (1.83, 0.42, 0.72), (1.90, 0.15, 1.16), (1.98, 0.05, 1.76)), (0.30, 0.18, 0.15)),
    'hind': (((0.60, 1.65, -1.62), (1.10, 0.97, -1.74), (1.25, 0.36, -2.36), (1.66, 0.06, -2.32)), (0.27, 0.15)),
}
BONES = {'fore': ('arm', 'fore', 'paw', 'toes'), 'hind': ('thigh', 'shin', 'foot')}
_KEPT = {}


def along(z, names):
    """The trunk's shares by z alone (N, bones)."""
    col = {n: k for k, n in enumerate(names)}
    out = np.zeros((len(z), len(names)))
    before = np.ones(len(z))
    for bone, end, wide in LINE:
        past = np.zeros(len(z)) if end is None else smooth(end - wide, end + wide, z)
        out[:, col[bone]] = np.clip(before - past, 0.0, 1.0)
        before = past
    return out


def _limb(p, which):
    """A leg's own shares, (N, its bones), by the nearest place on its line; `p` with its side's x positive."""
    line, wide = LEGS[which]
    line = np.array(line)
    ends = np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))
    s = _project(line, p)
    out = np.zeros((len(p), len(BONES[which])))
    before = np.ones(len(p))
    for k in range(len(BONES[which])):
        past = smooth(ends[k] - wide[k], ends[k] + wide[k], s) if k < len(wide) else np.zeros(len(p))
        out[:, k] = np.clip(before - past, 0.0, 1.0)
        before = past
    return out


def _held(p, which):
    """How far each point is the leg's and not the trunk's it springs from; `p` with its side's x positive."""
    x, y, z = p.T
    if which == 'fore':
        at = np.interp(y, (0.35, 0.9, 1.0, 2.0, 2.4), (0.94, 1.02, 0.98, 1.12, 1.24))
        wide = np.interp(y, (0.35, 0.9), (0.12, 0.24))  # (narrow at the ground, where a claw lies near the belly and is none of it)
        out = smooth(at - wide, at + wide, x) * smooth(2.50, 1.95, y)
        span = np.maximum(smooth(-0.50, -0.08, z) * smooth(1.40, 0.95, z), smooth(1.05, 0.80, y))
        return out * span * (z > -0.75)
    at = np.interp(y, (0.7, 0.9, 1.9), (0.62, 0.66, 0.80))
    out = smooth(at - 0.20, at + 0.20, x) * smooth(2.25, 1.65, y)
    span = np.maximum(smooth(-0.80, -1.25, z) * smooth(-2.80, -2.35, z), smooth(1.05, 0.80, y))
    return out * span * (z < -0.75) * (z > -3.3)


def jaw_share(p):
    """How much of each point is the lower jaw's: ahead of the hinge and under the line between the lips, the throat's skin going with it less
    and less toward the breast."""
    y, z = p[:, 1] - HINGE[0], p[:, 2] - HINGE[1]
    turn = np.degrees(np.arctan2(y, z))
    return smooth(1.0, -13.0, turn) * smooth(-112.0, -58.0, turn) * smooth(0.10, 0.45, np.hypot(y, z)) * smooth(1.75, 2.35, p[:, 2])


def hide(names, points):
    """The body's shares (N, bones)."""
    p = np.asarray(points, float)
    col = {n: k for k, n in enumerate(names)}
    out = along(p[:, 2], names)
    jaw = jaw_share(p)
    for b in ('head', 'nape', 'neck'):
        moved = out[:, col[b]] * jaw
        out[:, col[b]] -= moved
        out[:, col['jaw']] += moved
    for side, m in (('L', 1.0), ('R', -1.0)):
        q = p * [m, 1.0, 1.0]
        blade = 0.80 * np.exp(-(np.linalg.norm((q - [0.95, 2.05, 0.42]) / [0.55, 0.48, 0.55], axis=1)) ** 2) * (q[:, 0] > 0.25)
        out *= 1.0 - blade[:, None]
        out[:, col['scap' + side]] += blade
        for which in ('fore', 'hind'):
            held = _held(q, which)
            at = np.nonzero(held > 1e-4)[0]
            own = _limb(q[at], which)
            low = smooth(0.42, 0.24, q[at, 1])[:, None] * own[:, 1:2]  # (the sole and the claws are the foot's, not the shank's over it)
            own[:, 1:3] += np.concatenate([-low, low], 1)
            out[at] *= 1.0 - held[at, None]
            for k, b in enumerate(BONES[which]):
                out[at, col[b + side]] += own[:, k] * held[at]
    return out


def shells(points, faces):
    """Which of bokrug_body.PARTS each point is of: the shell its whole connected piece lies on."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    P, _, part = made.joined()
    points = np.asarray(points, float)
    if 'tree' not in _KEPT:
        _KEPT['tree'] = cKDTree(P)
    near = part[_KEPT['tree'].query(points)[1]]
    if faces is None:
        return near
    one = np.unique(np.round(points, 5), axis=0, return_inverse=True)[1].reshape(-1)
    f = one[np.asarray(faces, int)]
    a, b = f.reshape(-1), np.roll(f, -1, axis=1).reshape(-1)
    n, piece = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(int(one.max()) + 1,) * 2), directed=False)
    piece = piece[one]
    votes = np.zeros((n, len(made.PARTS)))
    np.add.at(votes, (piece, near), 1.0)
    return votes.argmax(1)[piece]


def weights(names, points, faces=None):
    p = np.asarray(points, float).reshape(-1, 3)
    names = list(names)
    col = {n: k for k, n in enumerate(names)}
    of = shells(p, faces)
    out = np.zeros((len(p), len(names)))
    at = of == made.PARTS.index('body')
    out[at] = hide(names, p[at])
    at = of == made.PARTS.index('fin')
    if at.any():
        back = fin.rooted(p[at])[:, None]
        own = fin.weights(p[at])
        out[at] = back * along(p[at][:, 2], names)
        for k in range(own.shape[1]):
            out[at, col[f'fin{k + 1}']] += own[:, k] * (1.0 - back[:, 0])
    for name in weed.STRANDS:
        at = of == made.PARTS.index(name)
        if not at.any():
            continue
        own = weed.weights(name, p[at])
        under = hide(names, p[at] if weed.lies(name) else weed.joints(name)[:1])
        out[at] = own[:, -1:] * under
        for k, b in enumerate(weed.bones(name)):
            out[at, col[b]] += own[:, k]
    return out / np.maximum(out.sum(1, keepdims=True), 1e-9)
