"""
The High Priest's mask (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22), one piece of silk on both his bodies: the paler veil
Tripo AI laid over the robed body's crown (high_priest_cloth.py `mask`), its band, its one long fall before to a fringed point and the
wide fold thrown over the shoulders behind, on bones of its own. The crown (`mask`) goes with the head under it; the fall before is a
chain of four, the fold behind one of three, a corner to either shoulder; and three bones lie under the silk where a face would be
(`stir1..3`), each pushing it out from within over a hand's breadth: what moves beneath the mask, never seen.

All in the robed body's rest pose, in metres (its left +x, facing +z). The second body lays the same piece on another head: `seat` is the
turn and the move that carry it there, for the bones and the points alike.
"""

from __future__ import annotations

import hashlib
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import high_priest_cloth as cloth  # noqa: E402
import tripo_field  # noqa: E402

BONES = (  # name, what it hangs from, its head, its tail
    ('mask', None, (0.02, 1.90, 0.12), (0.02, 2.15, 0.18)),
    ('maskF1', 'mask', (0.02, 1.97, 0.40), (0.02, 1.74, 0.45)),
    ('maskF2', 'maskF1', (0.02, 1.74, 0.45), (0.02, 1.50, 0.46)),
    ('maskF3', 'maskF2', (0.02, 1.50, 0.46), (0.01, 1.27, 0.47)),
    ('maskF4', 'maskF3', (0.01, 1.27, 0.47), (0.0, 1.00, 0.49)),
    ('maskB1', 'mask', (0.0, 1.84, -0.02), (0.0, 1.72, -0.14)),
    ('maskB2', 'maskB1', (0.0, 1.72, -0.14), (0.0, 1.55, -0.27)),
    ('maskB3', 'maskB2', (0.0, 1.55, -0.27), (0.0, 1.35, -0.38)),
    ('maskL', 'mask', (0.17, 1.84, 0.16), (0.40, 1.66, 0.06)),
    ('maskR', 'mask', (-0.14, 1.84, 0.16), (-0.35, 1.68, 0.06)),
)
STIR = (  # name, what it hangs from, where under the silk it lies, how wide it pushes
    ('stir1', 'mask', (-0.05, 1.87, 0.40), 0.075),
    ('stir2', 'maskF1', (0.075, 1.78, 0.43), 0.07),
    ('stir3', 'maskF1', (0.01, 1.66, 0.45), 0.08),
)
NAMES = tuple(b[0] for b in BONES) + tuple(s[0] for s in STIR)
SOFT = 0.055  # how far from the nearest bone the next still has a hold


def carried(p, seat=None):
    """Points of the robed body's frame where the mask lies on a head: `seat` = (turn (3, 3), move (3,)), about the crown bone's head."""
    p = np.asarray(p, float)
    if seat is None:
        return p
    turn, move = seat
    at = np.asarray(BONES[0][2])
    return (p - at) @ np.asarray(turn).T + at + np.asarray(move)


def bones(seat=None, under='head'):
    """(name, parent, head, tail) of every bone, the crown hung from `under`."""
    out = [(n, under if up is None else up, carried(a, seat), carried(b, seat)) for n, up, a, b in BONES]
    for n, up, at, wide in STIR:
        out.append((n, up, carried(at, seat), carried(np.add(at, (0.0, 0.0, wide)), seat)))
    return out


def shares(points):
    """How much each of NAMES holds of each point of the piece, (N, len(NAMES)), given in the robed body's frame."""
    from region_skin import segment
    p = np.asarray(points, float).reshape(-1, 3)
    d = np.stack([segment(p, a, b) for _, _, a, b in BONES], 1)
    front = (p[:, 2] > 0.30) & (np.abs(p[:, 0] - 0.02) < 0.24)
    d[~front, 1:5] += 1.0  # the fall before holds itself alone,
    d[front, 5:] += 1.0
    d[p[:, 1] > 1.99, 1:] += 1.0  # and what lies on the crown goes with it
    w = np.exp(-((d - d.min(1, keepdims=True)) / SOFT) ** 2)
    w /= w.sum(1, keepdims=True)
    more = np.zeros((len(p), len(STIR)))
    for i, (_, _, at, wide) in enumerate(STIR):
        more[:, i] = 0.85 * np.exp(-(np.linalg.norm(p - at, axis=1) / wide) ** 2) * front
    more *= np.minimum(1.0, 0.9 / np.maximum(more.sum(1, keepdims=True), 1e-9))
    return np.concatenate([w * (1.0 - more.sum(1, keepdims=True)), more], 1)


def made(tris=16000):
    """The piece alone in the robed body's frame, collapsed once to `tris` triangles and kept: points, triangles."""
    import mesh_ops
    p, t, _ = cloth.piece('mask')
    key = hashlib.sha1(f'3:{len(p)}:{float(np.abs(p).sum()):.3f}:{tris}'.encode()).hexdigest()[:10]
    path = os.path.join(HERE, '..', 'build', cloth.BODY, f'mask_{key}.npz')
    if os.path.exists(path):
        d = np.load(path)
        return d['P'], d['T']
    q, i = np.unique(np.round(p / 1e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True)[1:]
    t = i.reshape(-1)[t]
    p, t = p[q], t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
    c = p[t].mean(1)  # (shreds of the cape's band that the cut left hanging behind the fall before)
    shred = (c[:, 1] < 1.62) & (c[:, 2] > -0.05) & (c[:, 2] < 0.345) & (np.abs(c[:, 0] - 0.02) > 0.13)
    p, t = tripo_field.largest(p, t[~shred])
    p, t = mesh_ops.decimate(p, t, tris)
    np.savez(path, P=p, T=t)
    return p, t
