"""
Mother Hydra's upper body (docs/creature_models/mother_hydra.md, Rework, part p1): the sea matron Tripo AI made alone from the sheet's
prompt, from the crest of fin spines on her fish's head down to the hem of her skirt of red fins. tripo_body.py brought it unrigged to
build/mother_hydra_torso/body.npz (`--ahead=x`); here it is grown so that the crest stands 10.5 m up and the hem hangs 3 m over the floor
(what she stands on is built in code: mother_hydra_stalks.py), and her arms are grown again by `ARM_GROW` about the shoulders, whole
(the hands and their claws with them): as Tripo made them they fell short of where the game wounds with her clasp and her sweeps
(docs/CREATURE_MODELS.md §8: a body that cannot reach is refitted, never the blow). Before the collapse it is made again on voxels, so
the crest's and the hair's strands are one closed skin (`closed`). The mouth is the torso's own, open on its needle teeth: the jaw holds
what lies under the line of the lips. Her left is +x, she faces +z; metres.
"""

from __future__ import annotations

import os

import numpy as np

import tripo

PART = 'mother_hydra_torso'
SOURCE = 1.0  # the torso as brought: its own height
GROW, AT = 7.5, (0.0, 3.0, -0.34)  # grown and set over the stalks: the hem 3 m up, the crest's top 10.5 m, the trunk about the middle
ARM_GROW = 1.3  # each arm grown again about its shoulder
# the left arm's line as brought (the source's own measure): shoulder, elbow, wrist, knuckles, the claws' tips
ARM = ((0.16, 0.615, -0.02), (0.255, 0.46, -0.005), (0.375, 0.345, 0.075), (0.42, 0.26, 0.09), (0.445, 0.15, 0.10))
NEAR = (0.08, 0.10)  # a point this near the arm's line is the arm's (wholly, not at all)
OUT = (0.135, 0.155)  # and this far from the middle (the hair hangs nearer in)
VOXEL = 0.022  # (metres) the voxel she is made again on before the collapse
LIP = {'at': (0.15, 8.49), 'fall': 0.0}  # the line of the lips seen from the side: (z, y) at the hinge, and its fall a metre forward
MOUTH = {'half': 0.5, 'back': 0.1, 'under': 7.6}  # the jaw's reach across, how far behind the hinge it begins, and its underside
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_MADE, _CLOSED = [], []


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _line(p, pts):
    """How far each point lies from the polyline `pts`, and how far along it (in its own length) the nearest place is."""
    best, along = np.full(len(p), np.inf), np.zeros(len(p))
    at = 0.0
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = np.asarray(a, float), np.asarray(b, float)
        d = b - a
        size = float(np.linalg.norm(d))
        t = np.clip(((p - a) @ d) / (size * size), 0.0, 1.0)
        dist = np.linalg.norm(p - (a + t[:, None] * d), axis=1)
        m = dist < best
        best[m], along[m] = dist[m], at + t[m] * size
        at += size
    return best, along


def arm_share(p):
    """How much of each point (the source's measure) is an arm's, grown with it: none at the shoulder, all of it a quarter down the
    upper arm; and which side's (+1 her left)."""
    p = np.asarray(p, float)
    side = np.where(p[:, 0] >= 0.0, 1.0, -1.0)
    q = p * np.stack([side, np.ones(len(p)), np.ones(len(p))], 1)
    near, along = _line(q, ARM)
    upper = float(np.linalg.norm(np.subtract(ARM[1], ARM[0])))
    return _smooth(NEAR[1], NEAR[0], near) * _smooth(*OUT, q[:, 0]) * _smooth(0.0, 0.3 * upper, along), side


def grown(p):
    """The source's points with her arms grown about their shoulders."""
    p = np.asarray(p, float)
    w, side = arm_share(p)
    s = np.asarray(ARM[0]) * np.stack([side, np.ones(len(p)), np.ones(len(p))], 1)
    return s + (p - s) * (1.0 + (ARM_GROW - 1.0) * w)[:, None]


def placed(p):
    """Points of the source as she has them: the arms grown, the whole grown and set in place."""
    return grown(p) * GROW + np.asarray(AT)


def joint(p, side=1.0):
    """A place on the left arm's line (the source's measure), as she has it; `side` -1 her right's."""
    a = np.asarray(ARM[0], float)
    q = (a + (np.asarray(p, float) - a) * ARM_GROW) * GROW + np.asarray(AT)
    return q * [side, 1.0, 1.0]


def made():
    """The torso as brought, its points set in place (its texture read for the page; read once)."""
    if not _MADE:
        b = tripo.Body(PART, SOURCE)
        b.P = placed(b.P)
        b.k = GROW
        b._tree = None
        _MADE.append(b)
    return _MADE[0]


def closed():
    """The torso made again on voxels, its one great piece (points, triangles; cached under build/mother_hydra/)."""
    if _CLOSED:
        return _CLOSED[0]
    path = os.path.join(HERE, 'build', 'mother_hydra', f'torso_closed_{GROW}_{ARM_GROW}_{VOXEL}.npz')
    if os.path.exists(path):
        d = np.load(path)
        _CLOSED.append((d['P'], d['T']))
        return _CLOSED[0]
    from mesh_close import largest_closed
    P, T = largest_closed(*made().welded(), VOXEL)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    np.savez_compressed(path, P=P, T=T)
    _CLOSED.append((P, T))
    return _CLOSED[0]


def lip(z):
    z0, y0 = LIP['at']
    return y0 - LIP['fall'] * (np.asarray(z, float) - z0)


def jaw_share(p):
    """How much of each point the jaw holds: under the line of the lips, forward of the hinge, within the mouth's reach across and above
    the chin's underside; the teeth of the upper jaw hang past the line and stay the head's (they lie before and above the lower lip)."""
    p = np.asarray(p, float)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    z0 = LIP['at'][0]
    return (_smooth(lip(z) + 0.03, lip(z) - 0.05, y) * _smooth(z0 - MOUTH['back'], z0 + 0.15, z) * _smooth(MOUTH['half'] + 0.1, MOUTH['half'] - 0.05, np.abs(x))
            * _smooth(MOUTH['under'], MOUTH['under'] + 0.2, y))
