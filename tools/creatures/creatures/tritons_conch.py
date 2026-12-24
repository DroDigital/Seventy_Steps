"""
The triton's conch (docs/creature_models/tritons.md, Phase 21a): "the conches of the tritons gave weird blasts" (The Strange High House in
the Mist). A trumpet of a shell a little longer than a forearm, generated with Tripo AI (build/tritons_conch, brought `--ahead x`: its point up,
its mouth ahead) and laid here in the right hand as it is at rest, rigid on a bone of its own: across the palm, its point past the thumb, so
that a hand brought to the face has the point at the lips, and its mouth away from the palm. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo

LONG = 0.46
TRIS = 440
HOLD = np.array([-0.005, 0.325, -0.010])  # the place on the shell (its point up) that lies against the palm's middle: high on the spire, for his arms are short
PALM = np.array([-0.698, 1.640, 0.004])  # where that place is at rest, under the right palm
POINT, MOUTH, LIP = (-0.001, 0.458, -0.019), (0.052, 0.120, 0.050), (0.105, 0.135, 0.040)  # on the shell: its point, its mouth's middle, its outer lip
BELLY, FOOT, CORE = (-0.02, 0.150, -0.085), (0.0, 0.012, -0.01), (0.0, 0.150, 0.0)

_BODY, _LAID = [], []


def laid_at(p):
    """Places on the shell as made, as it lies in the hand at rest: its point ahead (past the thumb), its mouth down (away from the palm)."""
    q = np.asarray(p, float) - HOLD
    return np.stack([q[..., 0], -q[..., 2], q[..., 1]], -1) + PALM


def from_laid(p):
    """The other way: a place in the hand, on the shell as made."""
    q = np.asarray(p, float) - PALM
    return np.stack([q[..., 0], q[..., 2], -q[..., 1]], -1) + HOLD


def made():
    if not _BODY:
        _BODY.append(tripo.Body('tritons_conch', LONG))
    return _BODY[0]


def laid():
    """Its points and triangles, in the hand at rest."""
    if not _LAID:
        import mesh_ops
        P, T = mesh_ops.decimate(*made().welded(), TRIS)
        _LAID.append((laid_at(P), np.asarray(T, int)))
    return _LAID[0]


def at(place):
    return tuple(float(round(v, 5)) for v in laid_at(np.asarray(place, float)))
