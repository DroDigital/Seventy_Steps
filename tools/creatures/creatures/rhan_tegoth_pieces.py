"""
Rhan-Tegoth's trunk, head and gills cut from what Tripo AI made (docs/creature_models/rhan_tegoth.md, Phase 18b): "The
globular torso—the bubble-like suggestion of a head—the three fishy eyes—the foot-long proboscis—the bulging gills".

The torso is the great warty globe of the whole body it made first (build/rhan_tegoth); that body's own small head is left behind, and where it
stood the globe is closed with the relief of its underside turned over. The head was made alone (build/rhan_head): its three eyes are taken out
of their folds and made balls that turn and sink, and the one great fold of gill it has a side is cut off and laid twice more behind it, each
smaller, on the globe. Every piece is closed on a grid first (tripo_field.py) and keeps its place in the piece as generated, which its page is
read by. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(os.path.dirname(HERE), 'build', 'rhan_tegoth')

# the head as generated, one high
BALL = np.array([0.0, 0.575, -0.165])  # the middle of its ball
TILT = 9.0  # degrees it is turned up, so that the proboscis goes out before it as well as down
PROB_ROOT, PROB_END = np.array([0.0, 0.425, 0.215]), np.array([0.0, 0.105, 0.590])
PROB_LINE = [PROB_ROOT + (PROB_END - PROB_ROOT) * t for t in (0.0, 0.2, 0.4, 0.6, 0.8, 1.0)]
EYES = (((-0.001, 0.779, 0.176), 0.1076), ((0.191, 0.560, 0.150), 0.1002), ((-0.192, 0.555, 0.168), 0.0990))  # middle, radius
SOCKET = 1.035  # the hollow behind an eye, of its radius
FOLD_X = 0.345  # how far out the great folds are cut off
FOLD_AT = np.array([0.350, 0.330, -0.120])  # the middle of its cut, and what it swings about
FOLD_TOP = 0.655  # and how high

# the globe as generated, the whole body one high
ORB, ORB_HALF = np.array([0.0, 0.335, -0.058]), np.array([0.352, 0.350, 0.352])
TURNED = (0.500, 0.590)  # over these heights its own relief goes over to its underside's, turned over
VOXEL = 0.011
SHAPE = 'v1'
_PIECES, _KEPT = {}, {}


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def piece(name):
    """A piece as generated, one high: its points, normals and colours, and its welded mesh."""
    if name not in _PIECES:
        import mesh_ops
        b = tripo.Body(name, 1.0)
        uv = np.zeros((len(b.P), 2))
        uv[np.asarray(b.T).ravel()] = np.asarray(b.UV, float).reshape(-1, 2)
        h, w = b.tex.shape[:2]
        rgb = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
        _PIECES[name] = (b.P, mesh_ops.normals(b.P, np.asarray(b.T, int)), rgb, *b.welded())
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


def outward(P, T):
    """A closed shell with its faces turned out."""
    v = np.einsum('nk,nk->n', P[T[:, 0]], np.cross(P[T[:, 1]], P[T[:, 2]])).sum()
    return P, (T if v > 0 else T[:, ::-1])


def _surface(field, lo, n):
    """The largest shell of a field on a grid: points, triangles."""
    import sdf
    import tripo_field
    P, F = tripo_field.largest(*sdf.surface_nets(np.asarray(field, np.float32).reshape(n), lo, VOXEL))
    return outward(P, np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]))


def closed(name):
    """A piece as generated, closed on the grid: points, triangles, normals."""
    def make():
        import tripo_field
        Q, T, N = tripo_field.closed(*piece(name)[3:], VOXEL)
        return {'P': Q, 'T': T, 'N': N}
    d = kept('closed_' + name, VOXEL, make)
    return d['P'], np.asarray(d['T'], int), d['N']


def _grid(Q, room=0.05):
    import tripo_field
    lo, hi = Q.min(0) - room, Q.max(0) + room
    n = tuple(np.ceil((hi - lo) / VOXEL).astype(int) + 1)
    return lo, n, tripo_field.grid(lo, n, VOXEL)


# -- where each stands --------------------------------------------------------------------------------------------------------------------


def _tilted(v):
    a = np.radians(TILT)
    v = np.asarray(v, float)
    return np.stack([v[..., 0], v[..., 1] * np.cos(a) + v[..., 2] * np.sin(a), v[..., 2] * np.cos(a) - v[..., 1] * np.sin(a)], -1)


def head_place(p, n=None):
    """Points of the head as generated where it is thrust from the breast (and the ways they face)."""
    import rhan_tegoth_rig as rig_
    q = rig_.FACE + _tilted(np.asarray(p, float) - BALL) * rig_.HEAD_K
    return q if n is None else (q, _tilted(n))


def globe_place(p, n=None):
    import rhan_tegoth_rig as rig_
    k = rig_.GLOBE / ORB_HALF
    q = rig_.MIDDLE + (np.asarray(p, float) - ORB) * k
    if n is None:
        return q
    m = np.asarray(n, float) / k
    return q, m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)


GILL = {  # the two folds laid behind the head's own, on the left: where the cut's middle stands, the ways its height and its outside point, size
    1: ((0.535, 2.050, 0.555), (-0.55, 0.78, -0.22), (0.78, 0.60, 0.24), 0.96),  # (leant in, so that the cut end is inside him)
    2: ((0.765, 1.965, 0.280), (-0.40, 0.86, -0.30), (0.86, 0.40, 0.28), 0.82),
}


def _gill_turn(i, s):
    """(what a fold is turned by, its columns the fold's own x, y, z; where its cut's middle is; its size, metres to one as generated)."""
    import rhan_tegoth_rig as rig_
    at, up, out, k = GILL[i]
    out, up = np.asarray(out, float), np.asarray(up, float)
    out = out / np.linalg.norm(out)
    up = up - out * float(up @ out)
    up = up / np.linalg.norm(up)
    m = np.array([rig_.sign(s), 1.0, 1.0])
    return np.stack([out, up, np.cross(out, up)], 1), np.asarray(at, float), k * rig_.HEAD_K, m


def gill_place(i, s, p, n=None):
    """Points of the head's left fold as generated where the fold `i` of the side `s` stands (0 is the head's own)."""
    if i == 0:
        m = np.array([1.0 if s == 'L' else -1.0, 1.0, 1.0])
        return head_place(np.asarray(p, float) * m) if n is None else head_place(np.asarray(p, float) * m, np.asarray(n, float) * m)
    turn, at, k, m = _gill_turn(i, s)
    q = (at + k * (np.asarray(p, float) - FOLD_AT) @ turn.T) * m
    return q if n is None else (q, (np.asarray(n, float) @ turn.T) * m)


def gill_line(i, s):
    """What a fold swings about and its far edge."""
    p = gill_place(i, s, np.array([FOLD_AT, FOLD_AT + [0.13, 0.0, -0.02]]))
    return p[0], p[1]


# -- the pieces cut -----------------------------------------------------------------------------------------------------------------------


def globe():
    """The torso's shell in its own frame, dense: points, triangles."""
    def make():
        import tripo_field
        Q, _, N = closed('rhan_tegoth')
        lo, hi = ORB - 1.10 * ORB_HALF, ORB + 1.10 * ORB_HALF
        n = tuple(np.ceil((hi - lo) / VOXEL).astype(int) + 1)
        g = tripo_field.grid(lo, n, VOXEL)
        over = smooth(*TURNED, g[:, 1])
        under = np.stack([g[:, 0], 2.0 * ORB[1] - g[:, 1], g[:, 2]], 1)
        own, turned = tripo_field.signed(Q, N, g), tripo_field.signed(Q, N, under)
        ball = (np.linalg.norm((g - ORB) / ORB_HALF, axis=1) - 1.07) * ORB_HALF.min()  # (what stands off it, the first body's proboscis and ears, goes)
        P, T = _surface(np.maximum(own * (1.0 - over) + turned * over, ball), lo, n)
        return {'P': P, 'T': T}
    d = kept('globe', (ORB.tolist(), ORB_HALF.tolist(), TURNED, VOXEL), make)
    return d['P'], np.asarray(d['T'], int)


def head():
    """The head's shell in its own frame, its eyes out of their folds: points, triangles."""
    def make():
        import tripo_field
        Q, _, N = closed('rhan_head')
        lo, n, g = _grid(Q)
        f = tripo_field.signed(Q, N, g)
        for at, r in EYES:
            f = np.maximum(f, SOCKET * r - np.linalg.norm(g - np.asarray(at) + [0.0, 0.0, 0.006], axis=1))
        P, T = _surface(f, lo, n)
        return {'P': P, 'T': T}
    d = kept('head', (EYES, SOCKET, VOXEL), make)
    return d['P'], np.asarray(d['T'], int)


def fold():
    """The head's left fold of gill cut off, its cut closed: points, triangles, in the head's frame."""
    def make():
        import tripo_field
        Q, _, N = closed('rhan_head')
        lo, n, g = _grid(Q)
        f = np.maximum(tripo_field.signed(Q, N, g), np.maximum(FOLD_X - g[:, 0], g[:, 1] - FOLD_TOP))
        P, T = _surface(f, lo, n)
        return {'P': P, 'T': T}
    d = kept('fold', (FOLD_X, FOLD_TOP, VOXEL), make)
    return d['P'], np.asarray(d['T'], int)


def eye(i):
    """An eye's ball in the head's frame: a few triangles, set so that its front is all ball."""
    at, r = EYES[i]
    rings, sides = 5, 9
    pts = [[0.0, 0.0, 1.0]]
    for k in range(1, rings):
        a = np.pi * (k / rings) ** 0.92
        pts += [[np.sin(a) * np.cos(2 * np.pi * (j + 0.5 * (k % 2)) / sides), np.sin(a) * np.sin(2 * np.pi * (j + 0.5 * (k % 2)) / sides), np.cos(a)] for j in range(sides)]
    pts.append([0.0, 0.0, -1.0])
    tris = [(0, 1 + j, 1 + (j + 1) % sides) for j in range(sides)]
    for k in range(rings - 2):
        a, b = 1 + k * sides, 1 + (k + 1) * sides
        for j in range(sides):
            j2 = (j + 1) % sides
            tris += [(a + j, b + j, a + j2), (a + j2, b + j, b + j2)] if k % 2 else [(a + j, b + j, b + j2), (a + j, b + j2, a + j2)]
    last = 1 + (rings - 2) * sides
    tris += [(len(pts) - 1, last + (j + 1) % sides, last + j) for j in range(sides)]
    P = np.asarray(at) + r * np.asarray(pts)
    return outward(P - np.asarray(at), np.asarray(tris, int))[0] + np.asarray(at), outward(P - np.asarray(at), np.asarray(tris, int))[1]
