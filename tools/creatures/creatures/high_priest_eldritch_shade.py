"""
The shade the slid robe leaves on the hide of the High Priest's second body, taken out of its page again (docs/creature_models/high_priest.md;
Phase 16c, 2026-12-22). The build bakes into every point how much of the sky stands open over it as the body is made, upright in its robe;
but the hill leans out over its paws and slides up out of the silk, and the robe's rim would stay drawn across its rump, a hard edge
between a lit back and a dark band. What the robe stops is left out here: the page is lighter there by as much as the points are darker.
"""

from __future__ import annotations

import os

import numpy as np

import high_priest_eldritch_slid as slid
import mesh_ops

MOST = 2.0  # the page is made no lighter than this
_KEPT = {}


def _open(sk):
    """The points of the made body that are no part of the robe, and how open the sky is over each with the robe away, as the build bakes it."""
    if not _KEPT:
        import bpy  # noqa: F401  (the rays are its mathutils')
        made = np.load(os.path.join(os.path.dirname(mesh_ops.__file__), 'build', 'high_priest_eldritch', 'mesh.npz'))
        p, n, tris = made['pos0'], made['nrm0'], made['tris0']
        own = np.array(sk.names)[made['bi0'][np.arange(len(p)), made['bw0'].argmax(1)]]
        bare = ~np.isin(own, [*slid.NAMES, 'robeIn', 'flute', 'lamp', 'flame'])
        at = np.cumsum(bare) - 1
        tris = at[tris[bare[tris].all(1)]]
        _KEPT['at'], _KEPT['open'] = p[bare], 0.5 + 0.5 * mesh_ops.occlusion(p[bare], n[bare], tris)
    return _KEPT['at'], _KEPT['open']


def without_the_robe(sk, p):
    """How open the sky is over places `p` of the hide with the robe away."""
    from scipy.spatial import cKDTree
    at, open_ = _open(sk)
    d, i = cKDTree(at).query(p, k=4)
    w = 1.0 / np.maximum(d, 1e-4) ** 2
    return (open_[i] * w).sum(1) / w.sum(1)


def lighter(open_, baked):
    """How much lighter the page is laid where the points were baked darker (`baked`) than they stand (`open_`)."""
    return np.clip(open_ / np.maximum(baked, 1e-3), 1.0, MOST)
