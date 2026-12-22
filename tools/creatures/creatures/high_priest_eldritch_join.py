"""
The three skins of the High Priest's second body put together (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): his hide
(high_priest_eldritch_body.py), the mask over it with both its faces (high_priest_eldritch_veil.py), and the slid robe round its foot
(high_priest_eldritch_slid.py), each collapsed first to its own share of the triangles (`FIRST`), then given to build.py as one mesh; and
how each hangs on the skeleton (`weights`), told after any collapse by which whole piece of the mesh a point is of.

The hide bends by height over the bones of the trunk, broadly, as fat does (`trunk_shares`); belly, throat, flanks and hump have each a
bone of their own under the skin that takes the most of it there (FLESH), to swell and draw in by; a forelimb's bones share it by how far
down the limb a point lies. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_eldritch_body as hill  # noqa: E402
import high_priest_eldritch_limb as limb  # noqa: E402
import high_priest_eldritch_slid as slid  # noqa: E402
import high_priest_eldritch_veil as veil  # noqa: E402
import high_priest_mask as mask  # noqa: E402
from region_skin import smooth  # noqa: E402

HIDE, MASK, LINING, ROBE, BOWL = range(5)  # what a point is of: the hide; the mask's outer face, its inner; the robe's outside, its inside
FIRST = {'hide': 18500, 'mask': 10500, 'robe': 12500}  # triangles each is brought to before they are joined
TRUNK = ('haunch', 'spine1', 'spine2', 'spine3', 'chest', 'neck', 'head')
MIDDLES = (0.47, 0.72, 0.955, 1.185, 1.425, 1.675, 2.0)  # the height each of them has the most of the hide at
FLESH = {  # a bone under the skin: where on the hide it has the most, how wide, how much of it there
    'belly': ((0.0, 0.84, 0.54), 0.25, 0.80), 'throat': ((0.01, 1.46, 0.42), 0.20, 0.75),
    'flankL': ((0.47, 0.72, -0.05), 0.24, 0.78), 'flankR': ((-0.47, 0.76, -0.02), 0.24, 0.78),
    'hump': ((0.0, 1.28, -0.42), 0.25, 0.78),
}
TOES = (-0.115, 0.0, 0.110)  # across a paw, where its three lobes have their middles (the swollen ends of it, by two and two)
_KEPT = {}


def trunk_shares(y):
    """How much each bone of TRUNK holds of the hide at each height: a quadratic spline over their middles."""
    y = np.atleast_1d(np.asarray(y, float))
    u = np.interp(y, MIDDLES, np.arange(len(MIDDLES)))
    d = np.abs(u[:, None] - np.arange(len(MIDDLES)))
    w = np.where(d < 0.5, 0.75 - d * d, np.where(d < 1.5, 0.5 * (1.5 - d) ** 2, 0.0))
    return w / w.sum(1, keepdims=True)


def _hide_weights(names, p):
    col = {n: i for i, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    trunk = trunk_shares(p[:, 1])
    flesh = {n: most * np.exp(-(np.linalg.norm(p - np.asarray(at), axis=1) / wide) ** 2) for n, (at, wide, most) in FLESH.items()}
    held = np.minimum(sum(flesh.values()), 0.85) / np.maximum(sum(flesh.values()), 1e-9)
    left, right, down = hill.limb_share(p)
    body = 1.0 - np.maximum(left, right)
    for n, v in flesh.items():
        w[:, col[n]] = v * held * body
    rest = body * (1.0 - sum(flesh.values()) * held)
    for i, n in enumerate(TRUNK):
        w[:, col[n]] += trunk[:, i] * rest
    for s, share, sign in (('L', left, 1.0), ('R', right, -1.0)):
        on = (share > 0) & (share >= (right if s == 'L' else left))
        t, q = down[on], p[on] * [sign, 1.0, 1.0]
        reach = smooth(-0.30, 0.60, t)
        across, up, out = (q - limb.LINE[3]).T
        elbow, wrist = smooth(0.35, 1.65, t), smooth(1.40, 2.60, t)  # (each bend is spread over a third of a metre and more: it rolls, it does not crease)
        toe = 0.92 * smooth(0.015, 0.105, out - 0.35 * up)
        lobe = np.clip(1.0 - np.abs(across[:, None] - np.asarray(TOES)) / (TOES[2] - TOES[1]), 0.0, 1.0)
        lobe[across > TOES[2], 2], lobe[across < TOES[0], 0] = 1.0, 1.0
        lobe /= lobe.sum(1, keepdims=True)
        part = share[on]
        for n, v in (('shoulder', 1.0 - reach), ('arm', reach * (1.0 - elbow)), ('fore', elbow * (1.0 - wrist)), ('paw', wrist * (1.0 - toe))):
            w[on, col[n + s]] += part * v
        for k in range(3):
            w[on, col[f'toe{s}{k + 1}']] += part * wrist * toe * lobe[:, k]
    return w


def _first(name):
    """One skin collapsed to its first share: points, triangles; kept in the work folder."""
    import hashlib
    import mesh_ops
    p, t = {'hide': hill.skin, 'mask': lambda: veil.shell()[:2], 'robe': slid.mesh}[name]()
    key = hashlib.sha1(f'{name}:{FIRST[name]}:{len(p)}:{float(np.abs(p).sum()):.4f}'.encode()).hexdigest()[:10]
    path = os.path.join(HERE, '..', 'build', hill.WORK, f'first_{name}_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['T']
    p, t = mesh_ops.decimate(p, t, FIRST[name], smooth=1 if name == 'robe' else 0)
    np.savez(path, P=p, T=t)
    return p, t


def joined():
    """The three skins as one mesh: points, triangles, and what each point is of (HIDE .. BOWL)."""
    if 'joined' not in _KEPT:
        points, tris, of, at = [], [], [], 0
        for name in FIRST:
            p, t = _first(name)
            points.append(p)
            tris.append(t + at)
            of.append(_sided(name, p, t))
            at += len(p)
        _KEPT['joined'] = (np.concatenate(points), np.concatenate(tris), np.concatenate(of))
    return _KEPT['joined']


def _sided(name, p, t):
    """The hide has one side; of the mask and the robe, whether each point lies outside or in."""
    if name == 'hide':
        return np.full(len(p), HIDE)
    if name == 'robe':
        return np.where(slid.colour(p)[1] > 0.5, BOWL, ROBE)
    return np.where(lining(p, veil.normals(p, t, 0)), LINING, MASK)


def lining(p, n):
    """Whether points of the mask, facing `n`, are of its inner face: as the points of the shell near them that face the same way are."""
    from scipy.spatial import cKDTree
    P, T, inner = veil.shell()
    if 'shell' not in _KEPT:
        _KEPT['shell'] = (cKDTree(P), veil.normals(P, T, 1))
    tree, faces = _KEPT['shell']
    near = tree.query(p, k=24)[1]
    away = p[:, None] - P[near]
    facing = (faces[near] * n[:, None]).sum(2)
    off = np.abs((away * faces[near]).sum(2)) / 0.008  # (how far from the plane of each: the two faces lie closer than their own points)
    count = np.clip(facing, 0.0, 1.0) ** 2 * np.exp(-off * off - (np.linalg.norm(away, axis=2) / 0.030) ** 2)
    return (count * np.where(inner[near], 1.0, -1.0)).sum(1) > 0


def pieces_of(points, faces):
    """What each point is of: the hide, the mask or the robe by the skin its whole connected part lies on, then its side of it."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from scipy.spatial import cKDTree
    P, _, of = joined()
    if 'tree' not in _KEPT:
        _KEPT['tree'] = cKDTree(P)
    near = of[_KEPT['tree'].query(points)[1]]
    if faces is None:
        return near
    faces = np.asarray(faces, int)
    e = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]]])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(points), len(points))), directed=False)[1]
    kind = np.array([0, 1, 1, 2, 2])
    out = np.full(len(points), HIDE)
    skins = {0: 'hide', 1: 'mask', 2: 'robe'}
    count = np.bincount(label)
    for lab in np.flatnonzero(count > 0):
        on = label == lab
        k = int(np.bincount(kind[near[on]], minlength=3).argmax())
        if k:
            number = np.full(len(points), -1)
            number[on] = np.arange(on.sum())
            out[on] = _sided(skins[k], points[on], number[faces[on[faces[:, 0]]]])
    return out


def weights(sk, points, of):
    """How much each bone holds of each point (N, bones), and the bone it is counted to (N,): `of` as `pieces_of` gives it."""
    names = sk.names
    w = np.zeros((len(points), len(names)))
    owner = np.zeros(len(points), int)
    on = of == HIDE
    if on.any():
        w[on] = _hide_weights(names, points[on])
        owner[on] = w[on].argmax(1)
    for sides, share, part in (((MASK, LINING), veil.shares, mask.NAMES), ((ROBE, BOWL), slid.shares, slid.NAMES)):
        on = np.isin(of, sides)
        if on.any():
            w[np.ix_(on, [names.index(n) for n in part])] = share(points[on])
            owner[on] = w[on].argmax(1)
    owner[of == LINING] = names.index('maskIn')
    owner[of == BOWL] = names.index('robeIn')
    return w, owner


def top(w, limit=4):
    """Each point's `limit` bones and their shares, the least dropped."""
    order = np.argsort(-w, 1)[:, :limit]
    most = np.take_along_axis(w, order, 1)
    most[most < 0.02] = 0.0
    return order.astype(np.uint8), most / most.sum(1, keepdims=True)
