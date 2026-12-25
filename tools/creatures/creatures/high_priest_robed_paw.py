"""
The paw the robed High Priest lets be seen (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): "the figured silk slipped a
trifle from one of the greyish-white paws, and Carter knew what the noisome high-priest was". It is the left forepaw of Tripo AI's
slipped body (`build/high_priest_eldritch/body.npz`), which the second body carries (high_priest_eldritch.py), cut off a little above
the wrist, closed there, and softened till its toes are one pad. It lies in the first body where the change of phase leaves it
(high_priest_change.py BARE, at PAW_SIZE of its full size), on two bones of its own, and is seen only when the silk slips from it.
"""

from __future__ import annotations

import hashlib
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_change as change  # noqa: E402
import high_priest_props as props  # noqa: E402
import tripo  # noqa: E402
from region_skin import segment  # noqa: E402

SOURCE = ('high_priest_eldritch', 2.28)  # the slipped body, and the height PAW_FROM is measured at
ABOVE = 0.42  # how much of the forearm goes with it, in paw's lengths above the wrist
WIDE = 0.30  # metres about the paw's own line
INNER = 0.212  # and no farther than this to its inner side, where a fold of the silk lies against it
VOXEL = 0.009
FILL = 0.05  # metres: the gaps between its toes are filled up to twice this wide
THIN = 0.022  # and what stands off it thinner than twice this is left out
SOFT = 30  # rounds of smoothing
_kept = {}


def _frame():
    """The paw's middle on the slipped body and its axes there (columns: across, back, along)."""
    wrist, tip, back = (np.asarray(v, float) for v in change.PAW_FROM)
    return (wrist + tip) / 2, props.basis(tip - wrist, back), np.linalg.norm(tip - wrist)


def _source():
    if 'body' not in _kept:
        _kept['body'] = tripo.Body(*SOURCE)
    return _kept['body']


def made(tris=420):
    """The bare paw in a frame of its own: its middle at nought, +z from wrist to tip, +y its back, full size: points, triangles."""
    import mesh_ops
    from high_priest_robed_silk import clipped
    mid, turn, long = _frame()
    text = f'4:{change.PAW_FROM}:{ABOVE}:{WIDE}:{INNER}:{VOXEL}:{FILL}:{THIN}:{SOFT}:{tris}'
    path = os.path.join(HERE, '..', 'build', 'high_priest', f'bare_{hashlib.sha1(text.encode()).hexdigest()[:10]}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['T']
    p, t = _source().welded()
    q = (p - mid) @ turn
    d = segment(q, (0, 0, -long * (0.5 + ABOVE)), (0, 0, long * 0.75))
    q, t = clipped(q, t, np.minimum(np.minimum(WIDE - d, q[:, 0] + INNER), q[:, 2] + long * (0.5 + ABOVE)))[:2]
    q, t = _nearest_part(q, t)
    q, t = _closed(*_capped(q, t))
    q = _softened(q, t)
    q, t = mesh_ops.decimate(q, t, tris)
    np.savez(path, P=q, T=t)
    return q, t


def _closed(q, t):
    """The paw's toes made one pad: grown by FILL and drawn in again, which leaves no gap narrower than twice that; then drawn in and
    grown by THIN, which leaves no shred thinner."""
    import sdf
    import tripo_field
    for grow in (FILL, -FILL - THIN, THIN):
        shell, _, normal = tripo_field.closed(q, t, VOXEL)
        lo = shell.min(0) - FILL - 3 * VOXEL
        shape = tuple(np.ceil((shell.max(0) + FILL + 3 * VOXEL - lo) / VOXEL).astype(int) + 1)
        f = tripo_field.signed(shell, normal, tripo_field.grid(lo, shape, VOXEL)) - grow
        q, t = tripo_field.largest(*sdf.surface_nets(np.asarray(f, np.float32).reshape(shape), lo, VOXEL))
        t = np.concatenate([t[:, [0, 1, 2]], t[:, [0, 2, 3]]])
    return q, t


def _nearest_part(q, t):
    """The connected part the paw's middle lies in."""
    from high_priest_robed_silk import _parts
    label = _parts(q, t)
    count = np.bincount(label[t[:, 0]])
    keep = label[t[:, 0]] == count.argmax()
    used, local = np.unique(t[keep], return_inverse=True)
    return q[used], local.reshape(-1, 3)


def _capped(q, t):
    """The open wrist closed: each open edge joined to its ring's middle."""
    from high_priest_robed_silk import rim
    ends, edges = rim(q, t)
    if not len(ends):
        return q, t
    mid = q[ends].mean(0)
    fan = np.stack([edges[:, 1], edges[:, 0], np.full(len(edges), len(q))], 1)
    return np.concatenate([q, mid[None]]), np.concatenate([t, fan])


def _softened(q, t):
    """The marks of the grid, and what is left of its knuckles, smoothed away."""
    from scipy.sparse import coo_matrix, diags
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    a = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(q), len(q))).tocsr()
    a.data[:] = 1.0
    step = diags(1.0 / np.asarray(a.sum(1)).ravel()) @ a
    out = np.array(q)
    for _ in range(SOFT):
        out += 0.6 * (step @ out - out)
        out += -0.62 * (step @ out - out) * 0.75
    return out


def colour(points):
    """Its own colour at points of its frame, (N, 3), 0..1."""
    mid, turn, _ = _frame()
    return _source().colour(np.asarray(points, float) @ turn.T + mid)


def placed(points):
    """Points of its frame laid where the change of phase has it (BARE), at the size it has by then."""
    at, way = change.BARE
    return props.placed(points, at, way, size=change.PAW_SIZE)


def unplaced(points):
    """The other way about: from his frame to the paw's own."""
    at, way = change.BARE
    return (np.asarray(points, float) - np.asarray(at)) @ props.basis(way) / change.PAW_SIZE


def ends():
    """Where its wrist, its middle and its tip lie as laid: the joints of its two bones, and the point of it."""
    long = _frame()[2]
    return tuple(placed(np.array([[0.0, 0.0, long * k]]))[0] for k in (-0.5 - ABOVE * 0.6, 0.05, 0.5))
