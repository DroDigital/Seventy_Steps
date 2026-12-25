"""
Shub-Niggurath's five pieces cut from what Tripo AI made (docs/creature_models/shub_niggurath.md, Phase 20b): the boiling mass of matted hair, one
cloven leg, one rope of roots, one curl of cloud that is a horn from far off, and one goat's mouth. The mouth came as a whole head, against what
was asked: it is cut off before the eyes, for she has none. Every piece is closed on a grid first (tripo_field.py) and keeps its place in the piece
as generated, one high, which its page is read by; then it is brought down to its share of the triangles, for each level of detail apart.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'shub_niggurath')
SHAPE = 'v5'
VOXEL = {'mass': 0.0065, 'leg': 0.0060, 'rope': 0.0065, 'horn': 0.0085, 'mouth': 0.0070}
CLOSED = {'mass': 0.026, 'leg': 0.030, 'rope': 0.030, 'horn': 0.045, 'mouth': 0.022}  # loops of hair narrower than twice this are filled: each is a hole that no collapse can close
FROM = {'mass': 'shub_niggurath', **{n: 'shub_niggurath_' + n for n in ('leg', 'rope', 'horn', 'mouth')}}
TURNED = ('leg', 'mouth')  # made facing its +x: turned to face +z
SHARE = {  # the triangles one of each kind is given, at each level of detail
    'mass': (10500, 5200, 1900), 'leg': (1120, 520, 190), 'rope': (780, 330, 110), 'horn': (760, 340, 110), 'mouth': (640, 270, 90), 'root': (118, 58, 24),
}
_PIECES, _KEPT = {}, {}


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _faced(name, P):
    return np.stack([-P[:, 2], P[:, 1], P[:, 0]], 1) if name in TURNED else P


def piece(name):
    """A piece as generated, one high: its points, normals and colours, and its welded mesh."""
    if name not in _PIECES:
        import mesh_ops
        b = tripo.Body(FROM[name], 1.0)
        uv = np.zeros((len(b.P), 2))
        uv[np.asarray(b.T).ravel()] = np.asarray(b.UV, float).reshape(-1, 2) if len(b.UV) != len(b.P) else np.asarray(b.UV, float)[np.asarray(b.T).ravel()]
        h, w = b.tex.shape[:2]
        rgb = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
        P = _faced(name, b.P)
        q, t = b.welded()
        _PIECES[name] = (P, mesh_ops.normals(P, np.asarray(b.T, int)), rgb, _faced(name, q), t)
    return _PIECES[name]


def kept(name, key, make):
    """What `make` gives ({name: array}), kept beside the body under what it was made from."""
    path = os.path.join(WORK, f'{name}_{hashlib.sha1(repr((SHAPE, key)).encode()).hexdigest()[:10]}.npz')
    if path not in _KEPT:
        if not os.path.exists(path):
            np.savez(path, **make())
        d = np.load(path)
        _KEPT[path] = {k: d[k] for k in d.files}
    return _KEPT[path]


# -- where a tube-like piece runs, as generated: (how far down it, 0 its root) ---------------------------------------------------------------

LEG = {'hip': (0.012, 0.955, 0.010), 'stifle': (-0.004, 0.735, 0.006), 'hock': (0.020, 0.505, -0.006), 'fetlock': (0.032, 0.165, -0.026), 'hoof': (0.040, 0.085, 0.004), 'tip': (0.042, 0.0, 0.085)}
HORN = np.array([(0.02, 0.05, -0.05), (0.04, 0.30, -0.17), (0.04, 0.55, -0.29), (0.02, 0.78, -0.22), (0.0, 0.85, 0.02), (0.0, 0.68, 0.25), (0.0, 0.36, 0.42)])
ROPE_TOP = 0.985


def rope_axis(y):
    """The middle of the rope as generated at each height: it was made a little crooked, and is laid straight."""
    def make():
        P = piece('rope')[0]
        at = np.linspace(0.0, 1.0, 26)
        mid = np.array([np.median(P[np.abs(P[:, 1] - a) < 0.03][:, [0, 2]], axis=0) for a in at])
        k = np.array([0.25, 0.5, 0.25])
        for _ in range(3):
            mid[1:-1] = np.stack([np.convolve(mid[:, i], k, 'valid') for i in (0, 1)], 1)
        return {'at': at, 'mid': mid}
    d = kept('rope_axis', 1, make)
    return np.stack([np.interp(y, d['at'], d['mid'][:, i]) for i in (0, 1)], -1)


# -- the cuts -------------------------------------------------------------------------------------------------------------------------------


def _field(name, cut):
    """The piece closed, `cut(points, field)` made in it, its largest shell drawn again."""
    import sdf
    import tripo_field
    s = VOXEL[name]
    Q, _, N = tripo_field.closed(*piece(name)[3:], s)
    lo, hi = Q.min(0) - 4 * s, Q.max(0) + 4 * s
    n = tuple(np.ceil((hi - lo) / s).astype(int) + 1)
    g = tripo_field.grid(lo, n, s)
    f = cut(g, _filled(tripo_field.signed(Q, N, g, far=0.12).reshape(n), CLOSED[name], s).reshape(-1))
    P, F = tripo_field.largest(*sdf.surface_nets(np.asarray(f, np.float32).reshape(n), lo, s))
    T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    v = np.einsum('nk,nk->n', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum()
    return P, (T if v > 0 else T[:, ::-1])


def _filled(f, r, s):
    """A field with what is narrower than twice `r` filled: the shell grown by `r`, then drawn back by as much. (The mouth's own hollow is wider.)"""
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    grown = distance_transform_edt(np.pad(f < r, 3)) * s
    back = (r - grown)[3:-3, 3:-3, 3:-3]
    return gaussian_filter(np.minimum(np.where(f < r, back, r), np.maximum(f, -r)).astype(np.float32), 0.7)


def _muzzle(g, f):
    """Cut off before the eyes, slanted: the beard is kept, the brow is not; and what stands to the sides of it, the ears, is gone."""
    x, y, z = g.T
    f = np.minimum(f, np.linalg.norm((g - [-0.075, 0.52, 0.055]) / [0.17, 0.22, 0.055], axis=1) * 0.055 - 0.055)  # (the throat has an end, deep and dark)
    behind = 0.055 + 0.10 * smooth(0.62, 0.90, y) - z
    return np.maximum(np.maximum(f, behind), np.maximum(np.abs(x + 0.075) - 0.27, 0.03 - y))


CUTS = {
    'mass': lambda g, f: np.maximum(f, 0.03 - g[:, 1]), 'leg': lambda g, f: np.maximum(f, g[:, 1] - 0.965),
    'rope': lambda g, f: np.maximum(np.maximum(f, g[:, 1] - ROPE_TOP), 0.022 - g[:, 1]), 'horn': lambda g, f: np.maximum(f, 0.03 - g[:, 1]), 'mouth': _muzzle,
}


def _larger(kind, P):
    """What is drawn larger while a piece is brought down, so that it keeps more of the triangles."""
    if kind == 'leg':
        return [(np.array([0.0, 0.05, 0.0]), 1.7, smooth(0.24, 0.12, P[:, 1]))]
    if kind == 'mouth':
        return [(np.array([0.0, 0.50, 0.30]), 1.5, smooth(0.14, 0.24, P[:, 2]) * smooth(0.10, 0.25, P[:, 1]))]
    return ()


def mesh(kind, level=0):
    """One of a kind at a level of detail, in its own frame: points, triangles."""
    name = 'rope' if kind == 'root' else kind

    def make():
        import gug_reduce
        import mesh_ops
        P, T = whole(name)
        many = max(6000, 5 * SHARE[kind][0])
        if len(T) > many:
            P, T = mesh_ops.decimate(P, T, many)
        p, t = gug_reduce.collapsed(P, T, SHARE[kind][level], _larger(kind, P))
        return {'P': p, 'T': t}
    d = kept(f'{kind}{level}', (VOXEL[name], CLOSED[name], SHARE[kind]), make)
    return d['P'], np.asarray(d['T'], int)


def whole(name):
    """A piece cut, dense."""
    def make():
        P, T = _field(name, CUTS[name])
        return {'P': P, 'T': T}
    d = kept('cut_' + name, (VOXEL[name], CLOSED[name]), make)
    return d['P'], np.asarray(d['T'], int)
