"""
A texture page's texels on a body posed (docs/CREATURE_MODELS.md, "The machinery"): for a creature painted in a pose its rest pose
does not have (a man's arms hang in his frames, held out from his sides at rest), the painted frames are thrown onto the body as
it stands in them (paint.Kit.project's `points` and `texels`).
"""

from __future__ import annotations

import numpy as np

import mesh_ops


def posed(surf, points):
    """Each texel's place and facing on the body posed (`points`: the first level's vertices as the pose has them), by its weights
    in its own triangle at rest. Returns (pos, nrm), each (S, S, 3)."""
    lod = surf.lod
    t = np.where(surf.mask, surf.tri, 0)
    a, b, c = (lod['pos'][lod['tris'][t, k]] for k in range(3))
    e1, e2, d = b - a, c - a, surf.pos - a
    d11, d12, d22 = (e1 * e1).sum(-1), (e1 * e2).sum(-1), (e2 * e2).sum(-1)
    d1, d2 = (d * e1).sum(-1), (d * e2).sum(-1)
    den = np.where(np.abs(d11 * d22 - d12 * d12) > 1e-14, d11 * d22 - d12 * d12, 1.0)
    w1, w2 = (d22 * d1 - d12 * d2) / den, (d11 * d2 - d12 * d1) / den
    w = np.stack([1 - w1 - w2, w1, w2], -1)
    nrm = mesh_ops.normals(points, lod['tris'])
    pos = sum(w[..., k:k + 1] * points[lod['tris'][t, k]] for k in range(3))
    n = sum(w[..., k:k + 1] * nrm[lod['tris'][t, k]] for k in range(3))
    return pos, n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
