"""
The Thing in Curwen's Pits: the third of its limbs, "never finished" (the sheet: docs/creature_models/curwen_pit_thing.md). It is made of nothing but the
thing's own generated body (the author, 2026-12-21: a creature's extra parts are the generator's, never modelled in code): its right leg once more, smaller,
grown out of its right flank below the shoulder it has not got: a knee whose raw flesh has the beginnings of an eye and of lips, and under it a shank and a
foot that stopped growing. The leg's root is drawn together and sunk into the flank. Until 2026-12-29 it was a lump of rings built here in code.
"""

from __future__ import annotations

import copy

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import mesh_ops

import curwen_pit_thing_body as made_by

_AT = np.array([-0.108, 0.431, 0.048])  # where it grows out of the flank, as made (on the body's surface)
_OUT = np.array([-0.8, -0.18, 0.57]) / np.linalg.norm([-0.8, -0.18, 0.57])  # and the way it goes out, as made
ROOT, END = (made_by.place(_AT + _OUT * d)[0] for d in (-0.035, 0.115))  # its bone: the root sunk into the flank, and its end
THICK = 0.13, 0.12  # how thick it is at them (m)
TRIS = 640

HIP, KNEE = np.array([-0.172, 0.232, -0.02]), np.array([-0.186, 0.212, 0.147])  # the right thigh's line to the front of the knee (as made)
HOCK, ANKLE = np.array([-0.172, 0.185, 0.075]), np.array([-0.155, 0.045, 0.028])  # and the shank's
CUT, FACING = np.array([-0.172, 0.2, 0.03]), np.array([0.55, 0.0, 1.0]) / np.linalg.norm([0.55, 0.0, 1.0])  # what is taken lies ahead of this plane
THIGH, SHANK = 0.088, 0.066  # how far from those lines the leg goes
FOOT = (-0.26, -0.07), (0.0, 0.075), (-0.06, 0.30)  # the foot's place: x, y, z
SMALLER = 0.62  # the limb against the leg it is a copy of
DWARFED = 0.5  # and its shank and foot against its knee
BELOW = np.array([-0.168, 0.155, 0.075])  # where they begin to be smaller
RIM = 0.035  # from the edge of what is taken so far in, its skin is drawn into the flank:
SUNK, NARROW = 0.16, 0.35  # so deep (m), and so much nearer the limb's middle
IN = 0.07  # the knee's front lies that much nearer the flank than END
_LIMB = []


def _smooth(v):
    t = np.clip(v, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _of_the_leg(p):
    """Which points (as made) are the right leg's."""
    along = (KNEE - HIP) / np.linalg.norm(KNEE - HIP)
    off = p - HIP
    thigh = (np.linalg.norm(off - (off @ along)[:, None] * along, axis=1) < THIGH) & ((p - CUT) @ FACING > 0.0)
    d = ANKLE - HOCK
    t = np.clip(((p - HOCK) @ d) / (d @ d), 0.0, 1.0)
    shank = np.linalg.norm(p - HOCK - t[:, None] * d, axis=1) < SHANK
    foot = np.all([(p[:, k] > lo) & (p[:, k] < hi) for k, (lo, hi) in enumerate(FOOT)], axis=0)
    return thigh | shank | foot


def _of_one_piece(b, inside):
    """The triangles of the body all of whose points are `inside` and which hang together with the knee, and the points where they were cut from the rest."""
    keep = inside[b.T].all(1)
    one = np.unique(np.round(b.raw, 6), axis=0, return_inverse=True)[1].ravel()  # (a texture seam doubles points)
    t = one[b.T[keep]]
    links = coo_matrix((np.ones(2 * len(t)), (t[:, :2].T.ravel(), t[:, 1:].T.ravel())), shape=(one.max() + 1,) * 2)
    piece = connected_components(links, directed=False)[1]
    of = np.flatnonzero(inside)
    ours = piece[t[:, 0]] == piece[one[of[np.argmin(np.linalg.norm(b.raw[of] - KNEE, axis=1))]]]
    keep[keep] = ours
    sides = np.sort(np.concatenate([t[ours][:, [0, 1]], t[ours][:, [1, 2]], t[ours][:, [2, 0]]]), axis=1)
    sides, times = np.unique(sides, axis=0, return_counts=True)
    return keep, b.raw[np.isin(one, sides[times == 1])]


def limb():
    """The limb as fine as it was generated, in its place on the body, with its own places in the body's picture (a tripo.Body, built once)."""
    if _LIMB:
        return _LIMB[0]
    b = made_by.made()
    keep, edge = _of_one_piece(b, _of_the_leg(b.raw))
    used, tris = np.unique(b.T[keep], return_inverse=True)
    p = b.raw[used]
    drawn = np.clip(1.0 - cKDTree(edge).query(p, workers=-1)[0] / RIM, 0.0, 1.0) ** 2
    p = BELOW + (p - BELOW) * (1.0 - (1.0 - DWARFED) * _smooth((0.168 - p[:, 1]) / 0.05))[:, None]
    ahead = (KNEE - HIP) / np.linalg.norm(KNEE - HIP)  # the leg's own ways: ahead, up, across
    up = np.array([0.0, 1.0, 0.0]) - ahead * ahead[1]
    up /= np.linalg.norm(up)
    out = (END - ROOT) / np.linalg.norm(END - ROOT)  # and the limb's, as it stands on the flank
    above = np.array([0.0, 1.0, 0.0]) - out * out[1]
    above /= np.linalg.norm(above)
    q = (p - KNEE) @ np.stack([ahead, up, np.cross(up, ahead)], 1) @ np.stack([out, above, np.cross(above, out)]) * made_by.K * SMALLER
    middle = (q @ out)[:, None] * out
    new = copy.copy(b)
    new.P = END - out * IN + middle + (q - middle) * (1.0 - NARROW * drawn)[:, None] - out * (SUNK * drawn)[:, None]
    new.T, new.UV = tris.reshape(-1, 3), b.UV[keep]
    new._tree = new._tris = new.raw = None
    _LIMB.append(new)
    return new


def mesh():
    """The limb as it is worn: the fine one with fewer triangles, on its own bone, its root going over into the trunk's."""
    p, tris = mesh_ops.decimate(*limb().welded(), TRIS)
    out = (END - ROOT) / np.linalg.norm(END - ROOT)
    own = _smooth(((p - ROOT) @ out + 0.02) / 0.11)
    blend = [(('stump', float(w)), ('hulk', float(1.0 - w))) for w in own]
    return {'points': p, 'tris': tris, 'bones': ['stump' if w > 0.5 else 'hulk' for w in own], 'blend': blend}
