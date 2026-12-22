"""
What the Yekubian carries (docs/creature_models/yekubian.md, Phase 18a): "bearing a metal box of bizarre proportions and glassy, mirror-like
surfaces". Generated alone with Tripo AI (the sheet's p1, build/yekubian_box): a steel box with one slanted plate at the top of its front.
Here its eight corners are pushed askew, each its own way, so that no two of its edges run alike, and it is laid between the hands of the
second pair of arms, that plate to the front. Its plates share no point with each other, so that each is lit as one flat sheet of metal,
the broken sky it mirrors painted in it (yekubian_paint.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import yekubian_rig as rig_
from yekubian_body import WORK

HALF = np.array([0.396, 0.500, 0.404])  # the piece's half sizes, one high (its middle at half its height)
AT = np.array([0.0, 0.800, 0.585])  # where its middle is held
SIZE = np.array([0.330, 0.300, 0.310])  # its sizes there, before it is pushed askew
ASKEW = {  # each corner's push, a share of the half sizes: (left, up, ahead) of the corner (left, up, ahead)
    (1, 1, 1): (0.10, 0.18, 0.06), (-1, 1, 1): (0.26, -0.10, -0.12), (1, -1, 1): (-0.22, 0.10, 0.14), (-1, -1, 1): (0.04, -0.20, 0.22),
    (1, 1, -1): (-0.12, -0.24, 0.16), (-1, 1, -1): (-0.10, 0.20, -0.08), (1, -1, -1): (0.20, -0.06, -0.18), (-1, -1, -1): (-0.16, 0.12, 0.10),
}
PLATE = np.array([0.019, 0.827, 0.355])  # the bright plate's middle, as generated
TRIS = 28
EDGE = 24.0  # degrees between two triangles over which they are two plates
SHAPE = 'v2'
_KEPT = {}


def lay(p):
    """Points of the box as generated where it is held at rest."""
    u = (np.asarray(p, float) - [0.0, 0.5, 0.0]) / HALF
    push = np.zeros_like(u)
    for corner, off in ASKEW.items():
        c = np.asarray(corner, float)
        push += np.prod(0.5 * (1.0 + np.clip(u, -1.0, 1.0) * c), axis=1)[:, None] * np.asarray(off)
    return AT + (u + push) * 0.5 * SIZE


def face():
    """The middle of its bright plate as it is held, and the way that plate faces."""
    p = lay(PLATE[None])[0]
    a = lay(PLATE[None] + [[0.05, 0.0, 0.0]])[0] - p
    b = lay(PLATE[None] + [[0.0, 0.05 * 0.96, -0.05 * 0.28]])[0] - p
    n = np.cross(a, b)
    return p, n / np.linalg.norm(n)


def dense():
    import tripo
    Q, T = tripo.Body('yekubian_box', 1.0).welded()
    return lay(Q), np.asarray(T, int), Q


def plates(P, T):
    """The box's shell with its points told apart along its edges, so that no two plates share one: points, triangles."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    of, pairs = {}, []
    for t, tri in enumerate(T):
        for k in range(3):
            e = tuple(sorted((int(tri[k]), int(tri[(k + 1) % 3]))))
            if e in of and n[t] @ n[of[e]] > np.cos(np.radians(EDGE)):
                pairs.append((t, of[e]))
            of[e] = t
    a, b = np.array(pairs).T
    plate = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(len(T), len(T))), directed=False)[1]
    keys, inverse = np.unique(np.stack([np.repeat(plate, 3), T.ravel()], 1), axis=0, return_inverse=True)
    return P[keys[:, 1]], inverse.reshape(-1, 3)


def meshes():
    if not _KEPT:
        key = hashlib.sha1(repr((SHAPE, AT.tolist(), SIZE.tolist(), ASKEW, TRIS, EDGE)).encode()).hexdigest()[:10]
        path = os.path.join(WORK, f'box_{key}.npz')
        if not os.path.exists(path):
            import gug_reduce
            P, T, _ = dense()
            P, T = plates(*gug_reduce.collapsed(P, T, TRIS))
            np.savez(path, P=P, T=T)
        d = np.load(path)
        _KEPT.update(P=d['P'], T=np.asarray(d['T'], int))
    return [('box', _KEPT['P'], _KEPT['T'])]


def add(sk):
    """Its bone, on the stretch of the trunk that the arms which hold it leave."""
    sk.bone('box', rig_.carrier(rig_.ARM_S['2']), AT, AT + [0.0, 0.0, 0.12], kin=('handR2', 'handL2', 'digR2', 'digL2', 'thumbR2', 'thumbL2'))
    return sk
