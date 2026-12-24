"""
Azathoth's four pieces cut from what Tripo AI made (docs/creature_models/azathoth.md, Phase 20d): the sprawl of domes and threads round a hollow,
one mouth, one rope of knots, one dome. Every piece is closed on a grid first (tripo_field.py) and keeps its place in the piece as generated, one
high, which its page is read by; then it is brought down to its share of the triangles, for each level of detail apart. (The way of
shub_niggurath_pieces.py.)
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'azathoth')
SHAPE = 'v2'
VOXEL = {'mass': 0.0135, 'mouth': 0.0095, 'rope': 0.0065, 'dome': 0.0120}
CLOSED = {'mass': 0.040, 'mouth': 0.052, 'rope': 0.026, 'dome': 0.036}  # threads that stand off with less than twice this under them are filled to what they lie on
SHARE = {'mass': (9000, 5200, 1600), 'mouth': (720, 380, 120), 'rope': (560, 320, 90), 'dome': (820, 440, 140)}  # the triangles of one of each kind, at each level of detail
ROPE_TOP, ROPE_FOOT = 0.985, 0.02
_PIECES, _KEPT = {}, {}


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def piece(name):
    """A piece as generated, one high: its points, normals and colours, and its welded mesh."""
    if name not in _PIECES:
        import mesh_ops
        b = tripo.Body('azathoth_' + name, 1.0)
        uv = np.zeros((len(b.P), 2))
        uv[np.asarray(b.T).ravel()] = np.asarray(b.UV, float).reshape(-1, 2) if len(b.UV) != len(b.P) else np.asarray(b.UV, float)[np.asarray(b.T).ravel()]
        h, w = b.tex.shape[:2]
        rgb = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
        q, t = b.welded()
        P, q = np.asarray(b.P, float), np.asarray(q, float)
        if name == 'mouth':  # (it was made looking along +x)
            P, q = (np.stack([-v[:, 2], v[:, 1], v[:, 0]], 1) for v in (P, q))
        _PIECES[name] = (P, mesh_ops.normals(P, np.asarray(b.T, int)), rgb, q, t)
    return _PIECES[name]


def kept(name, key, make):
    """What `make` gives ({name: array}), kept beside the body under what it was made from."""
    os.makedirs(WORK, exist_ok=True)
    path = os.path.join(WORK, f'{name}_{hashlib.sha1(repr((SHAPE, key)).encode()).hexdigest()[:10]}.npz')
    if path not in _KEPT:
        if not os.path.exists(path):
            np.savez(path, **make())
        d = np.load(path)
        _KEPT[path] = {k: d[k] for k in d.files}
    return _KEPT[path]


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
    """A field with what is narrower than twice `r` filled: the shell grown by `r`, then drawn back by as much."""
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    grown = distance_transform_edt(np.pad(f < r, 3)) * s
    back = (r - grown)[3:-3, 3:-3, 3:-3]
    return gaussian_filter(np.minimum(np.where(f < r, back, r), np.maximum(f, -r)).astype(np.float32), 0.7)


def _mouth(g, f):
    """The back of it, that is sunk in him, cut away; and its throat has an end, deep and dark."""
    back = np.maximum((np.linalg.norm((g[:, :2] - [0.0, 0.50]) / [0.34, 0.38], axis=1) - 1.0) * 0.34, np.abs(g[:, 2] + 0.16) - 0.09)
    return np.maximum(np.minimum(f, back), -0.24 - g[:, 2])


CUTS = {
    'mass': lambda g, f: np.maximum(f, 0.012 - g[:, 1]), 'dome': lambda g, f: np.maximum(f, 0.05 - g[:, 1]), 'mouth': _mouth,
    'rope': lambda g, f: np.maximum(np.maximum(f, g[:, 1] - ROPE_TOP), ROPE_FOOT - g[:, 1]),
}


def _larger(kind, P):
    """What is drawn larger while a piece is brought down, so that it keeps more of the triangles."""
    if kind == 'mouth':
        return [(np.array([0.0, 0.52, 0.30]), 1.45, smooth(0.05, 0.22, P[:, 2]) * smooth(0.42, 0.28, np.abs(P[:, 0])))]
    return ()


def mesh(kind, level=0):
    """One of a kind at a level of detail, in its own frame: points, triangles."""
    def make():
        import gug_reduce
        import mesh_ops
        P, T = whole(kind)
        many = max(6000, 5 * SHARE[kind][0])
        if len(T) > many:
            P, T = mesh_ops.decimate(P, T, many)
        p, t = gug_reduce.collapsed(P, T, SHARE[kind][level], _larger(kind, P))
        return {'P': p, 'T': t}
    d = kept(f'{kind}{level}', (VOXEL[kind], CLOSED[kind], SHARE[kind], 1), make)
    return d['P'], np.asarray(d['T'], int)


def whole(name):
    """A piece cut, dense."""
    def make():
        P, T = _field(name, CUTS[name])
        return {'P': P, 'T': T}
    d = kept('cut_' + name, (VOXEL[name], CLOSED[name]), make)
    return d['P'], np.asarray(d['T'], int)


def tops(scale, count, apart, rim=0):
    """Where the lobes of the sprawl are, as generated: (count, 3), highest first, none nearer another than `apart`; then `rim` round its edge."""
    def make():
        P = whole('mass')[0]
        P = P[P[:, 1] > 0.08]
        r = np.hypot(P[:, 0], P[:, 2])
        at = np.linspace(-1.9, 1.9, 77)
        high = np.zeros((77, 77))
        i, j = (np.clip(((P[:, k] + 1.9) / 0.05).round().astype(int), 0, 76) for k in (0, 2))
        np.maximum.at(high, (i, j), P[:, 1])
        from scipy.ndimage import gaussian_filter
        high = gaussian_filter(high, scale / 0.05)
        out, left = [], high.copy()
        X, Z = np.meshgrid(at, at, indexing='ij')
        left[np.hypot(X, Z) > 1.55] = 0.0
        for _ in range(count):
            a, b = np.unravel_index(left.argmax(), left.shape)
            out.append((at[a], high[a, b], at[b]))
            left[np.hypot(X - at[a], Z - at[b]) < apart] = 0.0
        for k in range(rim):
            a = 2 * np.pi * (k + 0.5) / rim
            near = np.abs(np.angle(np.exp(1j * (np.arctan2(P[:, 0], P[:, 2]) - a)))) < 0.12
            e = np.percentile(r[near], 96)
            out.append((np.sin(a) * (e - 0.14), 0.16, np.cos(a) * (e - 0.14)))
        return {'at': np.array(out)}
    return kept('tops', (scale, count, apart, rim, VOXEL['mass'], CLOSED['mass']), make)['at']
