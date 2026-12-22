"""
The being of Ib's body as generated, made soft (docs/creature_models/being_of_ib.md, Phase 16b). Tripo AI made it from the sheet's
prompt (the takes the sheet names) and tripo_body.py brought it unrigged: the body `a2` (build/being_of_ib/body.npz), lean and stooped,
with the bulging glassy eyes and the red pouting lips, but hung about with thorny strands and wearing a pointed elf's ears; and `a3`
(build/being_of_ib_ears/body.npz), of which only the scallop-shell ears are kept ("curious ears").

Here `a2` is grown to 1.70 m, remeshed closed and its field worked (tripo_shaped.py): everything thinner than a finger is opened away
(the strands and the elf's ears), but for the hands, the feet and the face; what is left is smoothed, for the tale has them "soft as
jelly"; the lips are swollen. The scallop ears are cut from `a3` as a closed piece, grown, and set on the head's sides where the others were
(mirrored: one ear, both sides). The skin is weighted by region onto the module's own skeleton. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import region_skin as rs
import tripo
import tripo_shaped

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'being_of_ib')
GROWN = 1.70  # the crown as it stands bowed (data/bodies.ts: H)
VOXEL = 0.009  # the grid the closed body is drawn on again (a finger is about three of it across)
SHAPE = 'v1'
THIN = 0.017  # what is thinner than twice this is opened away (the strands, the elf's ears); metres
SOFT = 0.016  # how far the trunk and the limbs are smoothed; metres
EYES = {'L': (0.107, 1.485, 0.362), 'R': (-0.105, 1.483, 0.362)}  # the balls' middles
EYE_R = 0.048
LIPS = ((0.0, 1.388, 0.435), (0.0, 1.333, 0.42))  # the upper lip's line and the lower's, at the middle
_BODY, _SHAPED, _EARS, _CLOUD = [], [], [], []


def made():
    """The body as made and grown (its texture read for the page; read once)."""
    if not _BODY:
        _BODY.append(tripo.Body('being_of_ib', GROWN))
    return _BODY[0]


def _kept(g):
    """Where the body is left as fine as it was made (1): the hands from the wrist, the feet, the eyes and their lids, the lips."""
    side = np.abs(g[:, 0])
    hands = rs.smooth(0.27, 0.30, side) * rs.smooth(0.76, 0.70, g[:, 1])
    feet = rs.smooth(0.17, 0.12, g[:, 1])
    out = np.maximum(hands, feet)
    for c in EYES.values():
        out = np.maximum(out, rs.smooth(0.085, 0.066, np.linalg.norm(g - np.asarray(c), axis=1)))
    mouth = np.linalg.norm((g - [0.0, 1.36, 0.42]) / [0.115, 0.062, 0.085], axis=1)
    return np.maximum(out, rs.smooth(1.3, 1.0, mouth))


def _lips(g):
    """How much each place is the lips' (1 at the lips' line, 0 a finger's breadth off): swollen by it."""
    x = g[:, 0]
    out = np.zeros(len(g))
    for (x0, y0, z0), sag in zip(LIPS, (0.022, -0.012)):
        t = np.clip(np.abs(x) / 0.085, 0.0, 1.0)
        line = np.stack([x, y0 - sag * t ** 2, z0 - 0.075 * t ** 2], 1)
        d = np.linalg.norm((g - line) / [1.0, 1.0, 1.4], axis=1)
        out = np.maximum(out, rs.smooth(0.036, 0.010, d) * rs.smooth(1.15, 0.9, np.abs(x) / 0.085))
    return out


def _edit(f, g):
    """The field opened (what is thin goes), softened and the lips swollen."""
    import sdf
    from scipy import ndimage
    from scipy.spatial import cKDTree
    lo, hi = g.min(0), g.max(0)
    n = tuple(int(round(v)) + 1 for v in (hi - lo) / VOXEL)
    f = np.asarray(f, np.float32)
    kept = _kept(g)
    core, _ = sdf.surface_nets((f + THIN).reshape(n), lo, VOXEL)  # the body drawn in by THIN: what is thinner has none
    near = (f > -THIN) & (f < 4 * THIN)
    opened = f.copy()
    opened[near] = np.maximum(f[near], cKDTree(core).query(g[near], k=1)[0] - THIN)
    f1 = opened + (f - opened) * kept
    soft = ndimage.gaussian_filter(f1.reshape(n), SOFT / VOXEL).ravel()
    fine = ndimage.gaussian_filter(f1.reshape(n), 0.6).ravel()
    f2 = soft + (fine - soft) * kept
    return f2 - 0.007 * (1.0 - kept) - 0.010 * _lips(g)  # (the smoothing draws a round limb in: it is given back; the lips swollen)


def shaped():
    """The body to build on: grown, closed, opened and softened (points, quads; cached in build/being_of_ib)."""
    if not _SHAPED:
        _SHAPED.append(tripo_shaped.shaped('being_of_ib', made(), VOXEL, _edit, (SHAPE, THIN, SOFT, LIPS)))
    return _SHAPED[0]


# The scallop ears of `a3`: the left one cut from the head as a closed piece, grown and set on this head's sides.
EAR_FROM = {'x': 0.203, 'y': (1.424, 1.59), 'z': (0.112, 0.225)}  # the box the left ear stands in, on `a3` grown to 1.70 m
EAR_VOXEL = 0.0027
EAR_ROOT = np.array([0.208, 1.487, 0.152])  # where it leaves that head
EAR_AT = np.array([0.128, 1.482, 0.150])  # where it is sunk into this one
EAR_GROWN = 1.62
EAR_TURN = (4.0, 16.0, 10.0)  # pitch, yaw, roll (degrees): turned a little back and up from facing straight ahead
EAR_TRIS = 2600  # what the piece is collapsed to before it is joined


def _turned(p, back=False):
    from rig import euler, qmat
    R = qmat(euler(*EAR_TURN))
    return p @ R if back else p @ R.T


def ear_source():
    if not _EARS:
        _EARS.append(tripo.Body('being_of_ib_ears', GROWN))
    return _EARS[0]


def _ear_box(g):
    """How far each place is outside the piece cut out (under 0 inside): the head's side slopes back and its cheek swells below, so the
    ear is what stands off them, ahead of the hump and behind the cheek."""
    box = EAR_FROM
    x, y, z = g.T
    side = box['x'] + 0.35 * np.clip(0.15 - z, 0.0, 1.0) + 0.8 * np.clip(1.458 - y, 0.0, 1.0)
    front = 0.167 + 0.55 * np.clip(y - 1.512, 0.0, 1.0)
    return np.max([side - x, box['y'][0] - y, y - box['y'][1], box['z'][0] - z, z - front], axis=0)


def _ear():
    """The left ear in `a3`'s own frame (points, tris): its field cut by `_ear_box`, closed, its cut edges rounded, collapsed to a working
    density and kept beside the body."""
    key = hashlib.sha1(repr((EAR_FROM, EAR_TRIS, EAR_VOXEL, 'v3')).encode()).hexdigest()[:10]
    path = os.path.join(WORK, f'ear_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['T']
    import mesh_ops
    import sdf
    import tripo_field
    from scipy import ndimage
    from scipy.spatial import cKDTree
    P, T = ear_source().welded()
    lo = np.array([EAR_FROM['x'] - 0.012, EAR_FROM['y'][0] - 0.012, EAR_FROM['z'][0] - 0.012])
    hi = np.array([0.318, EAR_FROM['y'][1], EAR_FROM['z'][1] + 0.006])
    near = ((P > lo - 0.02) & (P < hi + 0.02)).all(1)
    N = mesh_ops.normals(P, T)[near]
    P = P[near]
    n = tuple(int(np.ceil(v / EAR_VOXEL)) + 1 for v in hi - lo)
    g = np.stack(np.meshgrid(*[lo[k] + EAR_VOXEL * np.arange(n[k]) for k in range(3)], indexing='ij'), -1).reshape(-1, 3)
    d, i = cKDTree(P).query(g, k=5)
    inside = np.sign(np.einsum('ijk,ijk->ij', g[:, None] - P[i], N[i]).mean(1))
    f = np.maximum(d[:, 0] * inside, _ear_box(g)).reshape(n)
    f = ndimage.gaussian_filter(f, 0.8) - 0.0008
    P, F = sdf.surface_nets(f, lo, EAR_VOXEL)
    F = np.asarray(F, int)
    if F.shape[1] == 4:
        F = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    P, F = tripo_field.largest(P, F)
    P, F = mesh_ops.decimate(P, F, EAR_TRIS)
    os.makedirs(WORK, exist_ok=True)
    np.savez(path, P=P, T=F)
    return P, F


def ear(s):
    """The `s` ear where it stands on this head: (points, tris), its faces outward."""
    P, T = _ear()
    q = _turned((P - EAR_ROOT) * EAR_GROWN) + EAR_AT
    T = np.asarray(T, int)
    if s == 'L':
        return q, T
    return q * [-1.0, 1.0, 1.0], T[:, ::-1]


def ear_colour(points, s):
    """The ear's own paint at points on the placed ear."""
    q = np.asarray(points, float).reshape(-1, 3) * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
    return ear_source().colour(_turned(q - EAR_AT, back=True) / EAR_GROWN + EAR_ROOT)


def joined():
    """The body and its ears in one mesh: (points, tris, how many of the points are the body's, how many each ear's)."""
    P, Q = shaped()
    Q = np.asarray(Q, int)
    T = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
    lp, lt = ear('L')
    rp, rt = ear('R')
    n, m = len(P), len(lp)
    return np.concatenate([P, lp, rp]), np.concatenate([T, lt + n, rt + n + m]), n, m


def cloud():
    """The body's colours where they lie at rest: (points, colours), the body's own texture softened over its skin, the ears' theirs."""
    if not _CLOUD:
        from scipy.spatial import cKDTree
        P, _ = shaped()
        col = made().colour(P)
        near = cKDTree(P).query(P, k=12)[1]
        keep = _kept(P)[:, None]
        for _ in range(3):  # (the strands' shadows painted in the folds go with the strands)
            col = col * keep + col[near].mean(1) * (1.0 - keep)
        pts, cols = [P], [col]
        for s in 'LR':
            q, _ = ear(s)
            pts.append(q)
            cols.append(ear_colour(q, s))
        _CLOUD.append((np.concatenate(pts), np.concatenate(cols)))
    return _CLOUD[0]
