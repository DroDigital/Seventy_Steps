"""
The Great One's crown and halo ("crowned and haloed beings", "The Dream-Quest of Unknown Kadath"; docs/creature_models/great_ones.md,
Phase 16d), each generated with Tripo AI by itself: a band of old gold with uneven spires like the crags of its mountain, and a thin
plain ring, dull gold and unlit, that stands behind the head. Each hangs on a bone of its own (great_ones.py): the crown rises off the
hair when the god grows stern, the halo comes after the head's turns a little late.

    part(name)               the crown or the halo in the world: points, triangles
    BONES                    the bone each hangs on
    extras(sk)               both as the builder joins what hangs on one bone (build.py)
"""

from __future__ import annotations

import os

import numpy as np

import great_ones_body as made
import tripo

BONES = ('crown', 'halo')
TRIS = 520  # the crown's
VOXEL = 0.006  # and how finely it is first remade as one closed shell (its height as made is 1): Tripo's own folds back into its cracks
TURNS = 36  # and the halo's sides

BAND = (0.172, 0.50, 0.84)  # the crown's band is this much of its height as made; what one unit of it is in metres, and of the spires over it
ROUND = (0.500, 0.560)  # and across and along the head
SITS = np.array([0.0, 4.062, 0.040])  # where the band's lower edge's middle sits, over the brow's hairline
TILT = -9.0  # degrees back
RING = (1.06, np.array([0.0, 4.150, -0.335]), -5.0)  # the halo: its breadth, its middle, how far it leans back
_KEPT = {}


def _turned(p, degrees):
    a = np.radians(degrees)
    return np.stack([p[:, 0], p[:, 1] * np.cos(a) - p[:, 2] * np.sin(a), p[:, 1] * np.sin(a) + p[:, 2] * np.cos(a)], -1)


def placed(name, P):
    """Points of a part as Tripo made it, in the world."""
    P = np.asarray(P, float)
    if name == 'halo':
        wide, middle, lean = RING
        lo, hi = source('halo').P.min(0), source('halo').P.max(0)
        return _turned((P - (lo + hi) / 2) * wide / (hi[1] - lo[1]), lean) + middle
    part, band, spires = BAND
    y = np.minimum(P[:, 1], part) * band + np.maximum(P[:, 1] - part, 0.0) * spires
    return _turned(np.stack([P[:, 0] * ROUND[0], y, P[:, 2] * ROUND[1]], -1), TILT) + SITS


def source(name):
    if name not in _KEPT:
        _KEPT[name] = tripo.Body('great_ones_' + name, 1.0)
    return _KEPT[name]


def part(name):
    """The crown at its share of the triangles (kept), or the halo laid as evenly as its outline is on Tripo's: points, triangles."""
    import mesh_ops
    import tripo_field
    if name == 'halo':
        P = source('halo').P
        middle = (P.min(0) + P.max(0)) / 2
        r, deep = np.hypot(P[:, 0] - middle[0], P[:, 1] - middle[1]), (P[:, 2].max() - P[:, 2].min()) / 2
        a = 2.0 * np.pi * np.arange(TURNS) / TURNS
        rim = [np.stack([middle[0] + q * np.sin(a), middle[1] + q * np.cos(a), np.full(TURNS, middle[2] + z)], -1)
               for q, z in ((r.min(), -deep), (r.max(), -deep), (r.max(), deep), (r.min(), deep))]
        i = np.arange(TURNS)
        j = (i + 1) % TURNS
        tris = []
        for k in range(4):
            here, there = k * TURNS, (k + 1) % 4 * TURNS
            tris += [np.stack([here + i, there + i, here + j], 1), np.stack([here + j, there + i, there + j], 1)]
        return placed(name, np.concatenate(rim)), np.concatenate(tris)
    path = os.path.join(made.BUILD, 'great_ones', f'low_{name}_{TRIS}_{VOXEL}.npz')
    if not os.path.exists(path):
        P, T = source(name).welded()
        P, T = mesh_ops.decimate(P, T, 60000)
        P, T, _ = tripo_field.closed(P, T, VOXEL)
        out = mesh_ops.decimate(P, T, TRIS)
        np.savez(path, P=out[0], T=out[1])
    d = np.load(path)
    return placed(name, d['P']), d['T']


def extras(sk):
    out = []
    for name in BONES:
        P, T = part(name)
        out.append({'points': P, 'tris': T, 'bones': [name] * len(P), 'blend': 0.0})
    return out
