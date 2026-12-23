"""
Zkauba's pieces as Tripo AI made them (docs/creature_models/zkauba.md, Phase 19a), and the tools they are cut with: a piece read whole
(`piece`), closed on a grid (`closed`) and drawn again from a field (`drawn`), and `kept`, which keeps what is slow to make beside the bodies
under what it was made from. Every piece is one high as generated, its own left +x, its face +z.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'zkauba')
SHAPE = 'v1'
_PIECES, _KEPT = {}, {}


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def piece(name):
    """A piece as generated, one high: its points, normals and colours, and its welded mesh."""
    if name not in _PIECES:
        def make():
            import mesh_ops
            b = tripo.Body('zkauba_' + name, 1.0)
            uv = np.zeros((len(b.P), 2))
            uv[np.asarray(b.T).ravel()] = np.asarray(b.UV, float).reshape(-1, 2)
            h, w = b.tex.shape[:2]
            rgb = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
            P, T = b.welded()
            return {'P': b.P, 'N': mesh_ops.normals(b.P, np.asarray(b.T, int)), 'C': rgb, 'WP': P, 'WT': T}
        d = kept('piece_' + name, os.path.getsize(os.path.join(os.path.dirname(WORK), 'zkauba_' + name, 'body.npz')), make)
        _PIECES[name] = (d['P'], d['N'], d['C'], d['WP'], np.asarray(d['WT'], int))
    return _PIECES[name]


def kept(name, key, make):
    """What `make` gives ({name: array}), kept under what it was made from."""
    path = os.path.join(WORK, f'{name}_{hashlib.sha1(repr((SHAPE, key)).encode()).hexdigest()[:10]}.npz')
    if path not in _KEPT:
        if not os.path.exists(path):
            os.makedirs(WORK, exist_ok=True)
            np.savez(path, **make())
        d = np.load(path)
        _KEPT[path] = {k: d[k] for k in d.files}
    return _KEPT[path]


def seen(name, most=60000):
    """A good many of a piece's points, for its page and its weights: points, normals, colours."""
    def make():
        P, N, C = piece(name)[:3]
        i = np.sort(np.random.default_rng(4).permutation(len(P))[:most])
        return {'P': P[i], 'N': N[i], 'C': C[i]}
    d = kept('seen_' + name, (most, os.path.getsize(os.path.join(os.path.dirname(WORK), 'zkauba_' + name, 'body.npz'))), make)
    return d['P'], d['N'], d['C']


def closed(name, voxel):
    """A piece closed on the grid: points, triangles, normals."""
    def make():
        import tripo_field
        Q, T, N = tripo_field.closed(*piece(name)[3:], voxel)
        return {'P': Q, 'T': T, 'N': N}
    d = kept('closed_' + name, voxel, make)
    return d['P'], np.asarray(d['T'], int), d['N']


def grid(lo, hi, voxel):
    """A grid over a box: its corner, its shape, its points."""
    import tripo_field
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    n = tuple(np.ceil((hi - lo) / voxel).astype(int) + 1)
    return lo, n, tripo_field.grid(lo, n, voxel)


def drawn(field, lo, n, voxel, one=True):
    """The surface of a field on a grid, its faces out: points, triangles (the largest shell alone, if `one`)."""
    import sdf
    import tripo_field
    P, F = sdf.surface_nets(np.asarray(field, np.float32).reshape(n), lo, voxel)
    if one:
        P, F = tripo_field.largest(P, F)
    T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    v = np.einsum('nk,nk->n', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum()
    return P, (T if v > 0 else T[:, ::-1])


def only(P, T, keep):
    """The triangles kept, with the points they use alone: points, triangles."""
    used, local = np.unique(np.asarray(T)[keep], return_inverse=True)
    return P[used], local.reshape(-1, 3)


def brought(P, T, target, centres=(), first=40000):
    """A shell brought down to about `target` triangles (gug_reduce.collapsed), parts of it drawn larger while it is done."""
    import gug_reduce
    import mesh_ops
    if len(T) > first and not len(centres):
        P, T = mesh_ops.decimate(P, T, first)
    return gug_reduce.collapsed(P, T, target, centres)
