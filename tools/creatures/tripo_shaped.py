"""
A Tripo body made whole and reshaped as a distance field (2026-12-21, Phase 16a), the way tsathoggua_body.py makes its own: the mesh
grown, remeshed closed (tripo_field.closed, kept in its work folder: the slow step), its signed distance laid on a grid, a module's
`edit(f, g)` applied to that field (a tail cut off, eye mounds pared, parts joined), and the surface drawn again (sdf.surface_nets),
the largest shell kept and set on the ground; cached in the work folder by a key of everything that made it. Points and quads.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import tripo_field

HERE = os.path.dirname(os.path.abspath(__file__))


def ellipsoid(q, centre, half):
    """The distance outside an ellipsoid (negative inside), in its smallest half's measure."""
    c, h = np.asarray(centre, float), np.asarray(half, float)
    return (np.linalg.norm((q - c) / h, axis=1) - 1.0) * h.min()


def shaped(work, body, voxel, edit, key, pad=(0.0, 0.0, 0.0), far=None, stand=True):
    """`body` (tripo.Body, grown) closed at `voxel`, its field edited by `edit(f, g)` (f: (N,) signed distances on the grid points g,
    returns the new f), drawn again: (points, quads). `key`: what else made it (bumped when the edit changes); `pad`: room on the grid
    past the body's box for what the edit adds; `far`: how far from the surface its distance is measured (tripo_field.signed), for a
    great body on a fine grid; `stand`: set on the ground (a part that belongs higher on a body is not)."""
    import sdf
    tag = hashlib.sha1(repr((key, voxel, body.P.shape, float(body.k), tuple(pad), *(() if far is None else (far, 'filled')))).encode()).hexdigest()[:12]
    path = os.path.join(HERE, 'build', work, f'shaped_{tag}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['Q']
    near = os.path.join(HERE, 'build', work, f'closed_{body.k:.5f}_{voxel}.npz')
    if os.path.exists(near):
        d = np.load(near)
        Q, N = d['Q'], d['N']
    else:
        Q, _, N = tripo_field.closed(*body.welded(), voxel * 0.5)
        np.savez(near, Q=Q, N=N)
    lo, hi = Q.min(0) - 3 * voxel - np.asarray(pad), Q.max(0) + 3 * voxel + np.asarray(pad)
    n = tuple(np.ceil((hi - lo) / voxel).astype(int) + 1)
    g = tripo_field.grid(lo, n, voxel)
    f = tripo_field.signed(Q, N, g, far)
    if far is not None:
        f = tripo_field.filled(f, n, far)
    f = edit(f, g)
    pts, quads = sdf.surface_nets(np.asarray(f, np.float32).reshape(n), lo, voxel)
    pts, quads = tripo_field.largest(pts, quads)
    if stand:
        pts[:, 1] -= max(0.0, pts[:, 1].min())
    np.savez(path, P=pts, Q=quads)
    return pts, quads
