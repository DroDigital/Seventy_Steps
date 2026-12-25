"""
Yig's body (docs/creature_models/yig.md, Phase 15c, its Reference synthesis): the serpent-man's upper body generated alone with Tripo AI
(the sheet's part p1: a gaunt man's torso plated pale down the front, the long clawed arms, the cobra hood, the horned skull-like head with
its mouth gaping on the fangs), the wings cut from the body's fourth generation (yig_wings.py) and the coil built in code (yig.py: the
trunk rising out of one broad turn on the ground, the raised tail and its rattle), joined in one distance field. tripo_body.py brought the
torso unrigged to build/yig_torso/body.npz (`--ahead x`); here it is grown so that the hood stands 4.5 m up and its waist meets the
trunk 1.45 m up, remeshed closed and cut away under the waist (but for the arms, which hang lower), the wings joined as slabs on the
shoulder blades, the clay's coil joined smoothly under it. The mouth is the torso's own, open: the jaw holds what lies under the line of
the lips, the fangs stay with the head. Its left is +x, it faces +z.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import sdf
import tripo
import tripo_field

import yig_wings as wings

SOURCE = 0.951  # the torso as brought (its own height; 1 across)
GROW, AT = 4.06, (0.0, 0.64, -0.65)  # the torso grown and set on the trunk: its hood's top 4.5 m up, its waist 1.45 m up
CUT, CUT_X, JOIN = 1.5, 1.0, 0.15  # the torso cut away under this height within this |x| of the middle; joined to the clay over this
VOXEL = 0.025
FAR = 0.3
LIP = {'at': (-0.65, 3.774), 'fall': 0.2}  # the line of the lips seen from the side: (z, y) at the hinge, and its fall a metre forward
MOUTH = {'centre': -0.14, 'half': (0.3, 0.55)}  # the mouth's reach seen from above (about z)
FANGS = ((0.11, 3.746, 0.182), (0.1, 3.462, 0.162), 0.045)  # the left fang's root and tip, and how near is the fang's
SHAPE = 'v2'  # (bumped when the making changes: the cached body is made again)
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_TORSO, _SHAPED = [], []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def placed(p):
    """Points of the torso as brought set where Yig has them."""
    return np.asarray(p, float) * GROW + np.asarray(AT)


def made():
    """The torso as brought, its points set in place (its texture read for the page; read once)."""
    if not _TORSO:
        b = tripo.Body('yig_torso', SOURCE)
        b.P = placed(b.P)
        b.k = GROW
        b._tree = None
        _TORSO.append(b)
    return _TORSO[0]


def near(points):
    """How far each point lies from the torso as brought (metres; its vertices)."""
    from scipy.spatial import cKDTree
    b = made()
    if getattr(b, '_near', None) is None:
        b._near = cKDTree(b.P)
    return b._near.query(np.asarray(points, float).reshape(-1, 3))[0]


def lip(z):
    z0, y0 = LIP['at']
    return y0 - LIP['fall'] * (np.asarray(z, float) - z0)


def _clay_field(clay, lo, shape, h):
    """The clay's distance field on the grid (as sdf.field_of lays it, but on the grid given)."""
    f = np.full(shape, 1.0, np.float32)
    n = np.asarray(shape)
    for p in clay.prims:
        l, u = sdf._box(p)
        pad = p.k + 2 * h
        i0 = np.clip(np.floor((l - pad - lo) / h).astype(int), 0, n - 1)
        i1 = np.clip(np.ceil((u + pad - lo) / h).astype(int) + 1, 1, n)
        xs, ys, zs = (lo[a] + h * np.arange(i0[a], i1[a]) for a in range(3))
        q = np.stack(np.meshgrid(xs, ys, zs, indexing='ij'), -1).reshape(-1, 3)
        d = sdf.dist(p, q).reshape(len(xs), len(ys), len(zs)).astype(np.float32)
        box = f[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
        box[...] = sdf.smin(box, d, p.k)
    return f


def shaped(clay):
    """The body: the torso over the clay's coil, the wings on its back (points, quads); cached under build/yig/."""
    if _SHAPED:
        return _SHAPED[0]
    key = hashlib.sha1(repr((SHAPE, GROW, AT, CUT, CUT_X, JOIN, VOXEL, wings.GROW, wings.FROM, wings.ROOT, wings.TILT, wings.HALF, wings.CORNER,
                             wings.INNER, wings.LOW, wings.ARM_Z, [_said(p) for p in clay.prims]))
                       .encode()).hexdigest()[:12]
    path = os.path.join(HERE, 'build', 'yig', f'shaped_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        _SHAPED.append((d['P'], d['Q']))
        return _SHAPED[0]
    Q, N = _closed()
    lo_c, hi_c = clay.bounds()
    lo_w, hi_w = wings.box(0.0)
    lo = np.minimum(np.minimum(lo_c, Q.min(0)), lo_w) - 3 * VOXEL
    hi = np.maximum(np.maximum(hi_c, Q.max(0)), hi_w) + 3 * VOXEL
    shape = tuple(np.ceil((hi - lo) / VOXEL).astype(int) + 1)
    f = _clay_field(clay, lo, shape, VOXEL)
    pts = tripo_field.grid(lo, shape, VOXEL)
    torso = tripo_field.signed(Q, N, pts, far=FAR)
    torso = np.where(np.abs(pts[:, 0]) < CUT_X, np.maximum(torso, CUT - pts[:, 1]), torso).reshape(shape)
    f = sdf.smin(f, torso.astype(np.float32), JOIN)
    f = sdf.smin(f, wings.field(pts).astype(np.float32).reshape(shape), 0.06)
    P, F = sdf.surface_nets(f.astype(np.float32), lo, VOXEL)
    P, F = tripo_field.largest(P, F)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    np.savez_compressed(path, P=P, Q=F)
    _SHAPED.append((P, F))
    return _SHAPED[0]


def _said(p):
    """A prim as plain numbers (the cache's key)."""
    r = lambda v: None if v is None else np.round(np.asarray(v, float), 4).tolist()  # noqa: E731
    return (p.kind, p.bone, r(p.a), r(p.b), p.ra, p.rb, r(p.r), p.k, p.cut, p.squash, r(p.across))


def _closed():
    """The torso remeshed closed, set in place: points, normals (cached)."""
    path = os.path.join(HERE, 'build', 'yig', f'torso_closed_{GROW}_{VOXEL}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['Q'], d['N']
    b = made()
    P, T = b.welded()
    Q, _, N = tripo_field.closed(P, T, VOXEL * 0.8)
    np.savez_compressed(path, Q=Q, N=N)
    return Q, N


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def jaw_share(p):
    """How much of each point the jaw holds: under the line of the lips, within the mouth's reach seen from above, forward of the
    throat and above the chin's underside; none of the fangs (the head's, hanging past the line)."""
    p = np.asarray(p, float)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    hx, hz = MOUTH['half']
    inside = _smooth(1.12, 0.98, np.hypot(x / hx, (z - MOUTH['centre']) / hz))
    share = inside * _smooth(lip(z) + 0.01, lip(z) - 0.02, y) * _smooth(3.36, 3.44, y) * _smooth(-0.62, -0.5, z)
    root, tip, near = FANGS
    for side in (1.0, -1.0):
        a = np.array([root[0] * side, root[1], root[2]])
        b = np.array([tip[0] * side, tip[1], tip[2]])
        share = share * _smooth(near * 0.6, near, _segment(p, a, b))
    return share
