"""
Bokrug's body (docs/creature_models/bokrug.md, Phase 16d): what Tripo AI made, grown, shaped and brought to its share of the triangles,
and laid into one mesh with his fin and his weed.

    body   the great water-lizard, its third take. The sail it came with, a stiff triangle over the shoulders, is cut off along the back
           and the wisp under its chin with it (`_edit`); its muzzle, as narrow from above as a crocodile's, widened and blunted to the
           broad loose mouth of the beings that worshipped him; the blank eyes made to bulge; the tail half as long again, deeper, flatter
    fin    the webbed fin, standing along the back from the skull to the root of the tail (bokrug_fin.py)
    weed   the strands of lake-weed the idol was coated with (bokrug_weed.py)

    made()     Tripo's body with its texture, warped as he is built: where the page finds its colours
    dense()    its surface drawn again, points and quads
    joined()   the three laid into one mesh: points, triangles, and which of PARTS each point is of

Made units: Tripo's own, 1 from his muzzle to the tip of his tail as made, his feet on 0, ahead +z. Built: metres.
"""

from __future__ import annotations

import hashlib
import os

import numpy as np

import region_skin as rs
import tripo
import tripo_shaped
from bokrug_weed import STRANDS

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(os.path.dirname(HERE), 'build')
smooth = rs.smooth

SIZE = 9.6  # metres to a made unit
TALL = 0.5652  # how high he was made, to the old sail's tip
AHEAD = -0.95  # and how far he is moved along his own length, so that his trunk stands over the middle of what the game takes him for
VOXEL = 0.03
SHAPE = 'b4'  # bumped when the warp or the edit changes

HIPS, LONGER = -0.20, 1.5  # behind this the tail is drawn out, to so many times its length
MID_TAIL = 0.165  # the height of its middle
SKULL, GROWN = (0.232, 0.27), 1.22  # the head grown so many times about where it joins the neck (height, along)
EYE = (0.0455, 0.2745, 0.372)  # the blank eyes as made (the left one's middle)
BALL = 0.0150  # and how big they are made to bulge
RIDGE = ((-0.10, -0.06, 0.0, 0.06, 0.12, 0.18, 0.24, 0.28, 0.31, 0.345), (0.272, 0.283, 0.300, 0.312, 0.320, 0.322, 0.322, 0.317, 0.311, 0.307))
# the line of the back under the old sail, by z
_KEPT = {}


def warped(u):
    """Points in the made units carried to where they are built, metres."""
    u = np.asarray(u, float)
    x, y, z = u[:, 0], u[:, 1], u[:, 2]
    wide = 1.0 + 0.62 * smooth(0.29, 0.40, z) + 0.72 * smooth(0.40, 0.50, z)
    ahead = np.maximum(z - 0.36, 0.0)
    head = 1.0 + (GROWN - 1.0) * smooth(0.22, 0.33, z) * smooth(0.07, 0.13, y)  # (not the forefeet under it)
    back = np.maximum(HIPS - z, 0.0)
    t = smooth(-0.20, -0.32, z)
    out = np.stack([
        x * wide * head * (1.0 - 0.12 * t),
        y + (y - SKULL[0]) * (head - 1.0) + (y - MID_TAIL) * ((0.30 * t + 0.55 * smooth(-0.28, -0.42, z)) * smooth(-0.50, -0.43, z) - 0.62 * smooth(-0.455, -0.50, z)),
        z + (z - SKULL[1]) * (head - 1.0) - 0.30 * ahead * ahead / (ahead + 0.02) - (LONGER - 1.0) * back * back / (back + 0.05),
    ], 1)
    return out * SIZE + [0.0, 0.0, AHEAD]


def at(x, y, z):
    """One such point."""
    return tuple(float(v) for v in warped([[x, y, z]])[0])


def made():
    if 'made' not in _KEPT:
        b = tripo.Body('bokrug', 1.0)
        b.P = warped(b.P * TALL)
        b.k = SIZE
        _KEPT['made'] = b
    return _KEPT['made']


def ridge(z):
    """How high the back's middle line stands at z (metres, both)."""
    line = warped(np.stack([np.zeros(len(RIDGE[0])), RIDGE[1], RIDGE[0]], 1))
    return np.interp(z, line[:, 2], line[:, 1])


def _edit(f, g):
    x, y, z = np.abs(g[:, 0]), g[:, 1], g[:, 2]
    a, b = at(0, 0, RIDGE[0][0])[2], at(0, 0, RIDGE[0][-1])[2]
    over = y - (ridge(z) - 0.55 * x * x)  # the back's own round, where the sail stood on it
    side = 0.60 - x
    cut = np.minimum(np.minimum(over, side), np.minimum(z - a, b - z))
    f = np.maximum(f, cut)
    chin = at(0, 0.163, 0.366)
    f = np.maximum(f, np.minimum(chin[1] - y, np.minimum(z - chin[2], 0.5 - x)))  # nothing hangs under the chin
    eye = np.array(at(*EYE))
    ball = np.linalg.norm(np.stack([x, y, z], 1) - eye, axis=1) - BALL * SIZE
    return np.minimum(f, ball)


def dense():
    if 'dense' not in _KEPT:
        _KEPT['dense'] = tripo_shaped.shaped('bokrug', made(), VOXEL, _edit, (SHAPE, SIZE, AHEAD, RIDGE, EYE, BALL, HIPS, LONGER), far=0.25)
    return _KEPT['dense']


PARTS = ('body', 'fin') + tuple(STRANDS)  # the shells of the joined mesh, in the order `joined` lays them
TRIANGLES = 10230  # the body's own share of them (the fin's and the weed's are said where they are made)


def _low():
    """The body at its share of the triangles, more of them kept for the head."""
    import mesh_ops
    P, Q = dense()
    face = smooth(1.9, 2.5, P[:, 2]) * smooth(1.2, 1.5, P[:, 1])
    return mesh_ops.decimate(P, Q, TRIANGLES, smooth=1, spare=0.35 * face, first=1.7)


def joined():
    """The whole of him at rest: points, triangles, and which of PARTS each point is of. Kept."""
    import bokrug_fin
    import bokrug_weed
    if 'joined' not in _KEPT:
        path = os.path.join(BUILD, 'bokrug', 'joined.npz')
        key = repr([(n, hashlib.sha1(open(os.path.join(HERE, n + '.py'), 'rb').read()).hexdigest()) for n in ('bokrug_body', 'bokrug_fin', 'bokrug_weed')])
        d = np.load(path) if os.path.exists(path) else None
        if d is None or str(d['key']) != key:
            made_of = {'body': _low(), 'fin': bokrug_fin.piece(), **bokrug_weed.pieces()}
            at = np.cumsum([0] + [len(made_of[n][0]) for n in PARTS])
            P = np.concatenate([made_of[n][0] for n in PARTS])
            T = np.concatenate([np.asarray(made_of[n][1], int) + at[i] for i, n in enumerate(PARTS)])
            part = np.concatenate([np.full(len(made_of[n][0]), i) for i, n in enumerate(PARTS)])
            np.savez(path, key=key, P=P, T=T, part=part)
            d = {'P': P, 'T': T, 'part': part}
        _KEPT['joined'] = (d['P'], d['T'], d['part'])
    return _KEPT['joined']
