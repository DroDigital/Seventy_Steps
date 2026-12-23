"""
Cthulhu's flesh made one skin (docs/creature_models/cthulhu.md, "Built"): the body Tripo AI made, its own blunt root-ends cut away
(cthulhu_source.py); the flesh about his mouth his feelers grow from (they are pieces of their own: cthulhu_feelers.py); a heavy brow, and a
fold of hide round each of the six eyes, open where it looks, a slit; all joined as distance fields (one_skin.py). `off_body` says how far
a point is outside it. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import cthulhu_source as source
import one_skin
import sdf
import tripo_field
from region_skin import segment, smooth

SHAPE = 'v1'  # (bumped when the making changes: the kept arrays are made again)
VOXEL = 0.13
FOLD = 0.20  # metres of hide over an eye's ball, before it sags
SLIT = (66.0, 25.0, 12.0)  # degrees from where an eye looks: how far its slit runs to each corner, how far it opens, and how far its outer corner is drawn up
STOP = 2  # voxels: a gap narrower than twice this between two folds is flesh
EASE = 6  # rounds of easing
SOCKET = 0.05  # metres of room round a ball

_MADE = {}


# --- the body made one ---

def _trunk():
    """The download closed, its root-ends cut away, its muzzle and the folds round its eyes laid on: its points, their normals, triangles."""
    key = (SHAPE, VOXEL, source.S, source.AHEAD, sorted(source.EYES.items()), sorted(source.LOOKS.items()), source.SUNK, source.BROW, source.MUZZLE, source.ENDS, FOLD, SLIT)
    return one_skin.kept(source.ID, 'trunk', key, _cut)


def _cut():
    from scipy.ndimage import binary_fill_holes
    from mesh_ops import normals
    Q, _, N = tripo_field.closed(*source.made().welded(), VOXEL * 0.6)
    v = VOXEL
    lo, hi = Q.min(0) - 4 * v, Q.max(0) + 4 * v
    n = tuple(np.ceil((hi - lo) / v).astype(int))
    g = tripo_field.grid(lo, n, v)
    f = one_skin.signed(Q, N, g, 0.6)
    solid = binary_fill_holes(np.pad((f < 0).reshape(n), 1))[1:-1, 1:-1, 1:-1].ravel()
    f = np.where(solid & (f > 0), -0.6, f)
    head = np.flatnonzero((np.abs(g[:, 0]) < 5.5) & (g[:, 1] > 16.0) & (g[:, 1] < 28.0) & (g[:, 2] > 3.0))
    q, h = g[head], f[head]
    h = -sdf.smin(-h, _ends(q), 0.30)
    h = sdf.smin(h, _muzzle(q), 0.70)
    h = sdf.smin(h, _brow(q), 0.55)
    for name, c, r, way in source.eyes():  # each socket opened, and the hide laid round it
        h = -sdf.smin(-h, np.linalg.norm(q - c - 0.35 * r * way, axis=1) - 1.02 * r, 0.10)
        h = sdf.smin(h, _fold(q, name), 0.12)
    f[head] = h
    P, F = tripo_field.largest(*sdf.surface_nets(f.astype(np.float32).reshape(n), lo, v))
    T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    return [P, normals(P, T), T]


def _ends(q):
    """How far each point is outside what is cut of its own root-ends."""
    top, back, aside = source.ENDS
    d = np.stack([q[:, 1] - source.S * top, source.S * (back + source.AHEAD) - q[:, 2], np.abs(q[:, 0]) - source.S * aside], 1)
    return np.linalg.norm(np.maximum(d, 0.0), axis=1) + np.minimum(d.max(1), 0.0)


def _brow(q):
    line, thick = source.BROW
    on = np.column_stack([np.abs(q[:, 0]), q[:, 1:]])
    at = source.grown(np.array(line))
    return np.min([segment(on, a, b) for a, b in zip(at[:-1], at[1:])], 0) - thick * source.S


def _muzzle(q):
    c, h = source.MUZZLE
    h = np.array(h) * source.S
    e = (q - source.grown(c)) / h
    r = np.linalg.norm(e, axis=1)
    return (r - 1.0) * r / np.maximum(np.linalg.norm(e / h, axis=1), 1e-6) * 0.9


def frame(way, s):
    """The axes an eye turns by: across to its outer corner, up, and ahead where it looks."""
    f = np.asarray(way, float)
    r = np.cross([0.0, 1.0, 0.0], f)
    r *= (1.0 if s == 'L' else -1.0) / np.linalg.norm(r)
    u = np.cross(f, r)
    return r, u * (1.0 if u[1] > 0 else -1.0), f


def _fold(q, name):
    """The hide round one eye: a shell over its ball, heavy above, open along a slit whose outer corner is drawn up."""
    c, r, way = source.eye(name[0], name[1])
    x, y, f = frame(way, name[0])
    d = q - c
    far = np.linalg.norm(d, axis=1)
    across = np.degrees(np.arctan2(d @ x, d @ f))
    up = np.degrees(np.arcsin(np.clip((d @ y) / np.maximum(far, 1e-6), -1.0, 1.0)))
    round_ = np.arctan2(up, across)
    own = {'1': 0.4, '2': 2.3, '3': 4.1}[name[1]]
    heavy = 1.0 + 0.55 * np.sin(round_) + 0.16 * np.sin(3 * round_ + own) + 0.10 * np.sin(5 * round_ + 2 * own)
    shell = far - r - FOLD * heavy
    wide, high, lift = SLIT
    e = np.hypot(across / wide, (up - lift * across / wide) / high) - 1.0
    return np.maximum(shell, -np.radians(e * high) * far * 0.9)


def off_body(points, far=4.0):
    """How far each point is outside the body's own skin negative inside."""
    P, N, _ = _trunk()
    return one_skin.signed(P, N, np.asarray(points, float), far)


def shaped():
    """The whole skin: points and quads."""
    if 'skin' not in _MADE:
        key = (SHAPE, VOXEL, STOP, EASE, SOCKET, FOLD, SLIT, sorted(source.EYES.items()), sorted(source.LOOKS.items()), source.SUNK, source.BROW, source.S, source.AHEAD, source.MUZZLE, source.ENDS)
        _MADE['skin'] = one_skin.kept(source.ID, 'skin', key, _joined)
    return _MADE['skin']


def _joined():
    from scipy.ndimage import binary_fill_holes
    v = VOXEL
    P, N, _ = _trunk()
    lo, hi = P.min(0) - 0.5, P.max(0) + 0.5
    lo[1] = -0.5
    n = np.ceil((hi - lo) / v).astype(int) + 1
    f = one_skin.signed(P, N, tripo_field.grid(lo, n, v), 1.0).reshape(tuple(n))
    solid = binary_fill_holes(np.pad(f < 0, 1))[1:-1, 1:-1, 1:-1]
    whole = one_skin.stopped(np.where(solid & (f > 0), -1.0, f).astype(np.float32), v, STOP)
    for _, c, r, _ in source.eyes():  # the balls taken out of their folds
        i0 = np.clip(np.floor((c - r - 0.5 - lo) / v).astype(int), 0, n - 1)
        i1 = np.clip(np.ceil((c + r + 0.5 - lo) / v).astype(int) + 1, 1, n)
        near = np.linalg.norm(tripo_field.grid(lo + v * i0, i1 - i0, v) - c, axis=1).reshape(tuple(i1 - i0)) - (r + SOCKET)
        box = whole[i0[0]:i1[0], i0[1]:i1[1], i0[2]:i1[2]]
        box[...] = -sdf.smin(-box, near.astype(np.float32), 0.04)
    pts, quads = tripo_field.largest(*sdf.surface_nets(one_skin.unpinched(whole, 0.008), lo, v))
    return [one_skin.eased(pts, quads, EASE, np.ones(len(pts))), quads]
