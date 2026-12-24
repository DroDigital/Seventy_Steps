"""
A skin's weights eased along the body's own surface (Phase 21b): region_skin.py gives each region its bones, and where two regions meet a point on
one side of the line is a paw's and its neighbour the chest's, so a limb lifted high drags a sheet of skin after it. Here each point's weights are
mixed again and again with those of the points it is joined to, so that the change from one bone to the next is spread over a few centimetres of
skin wherever they meet, and over none of the air between two limbs that only stand close. A module says how much each point takes part (`share`:
0 keeps a collar whole on its bone).
"""

from __future__ import annotations

import numpy as np


def joined(count, faces):
    """Each point's neighbours along the surface, as a matrix that gives their mean (triangles or quads)."""
    from scipy.sparse import coo_matrix, diags
    n = faces.shape[1]
    e = np.concatenate([faces[:, [k, (k + 1) % n]] for k in range(n)])
    e = np.concatenate([e, e[:, ::-1]])
    a = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(count, count)).tocsr()
    a.data[:] = 1.0
    return diags(1.0 / np.maximum(np.asarray(a.sum(1)).ravel(), 1.0)) @ a


def softened(w, faces, rounds, share=1.0):
    """Weights (N, B) mixed with their neighbours' `rounds` times, each point by its `share` (one number, or (N,))."""
    mean = joined(len(w), np.asarray(faces, int))
    s = np.broadcast_to(np.asarray(share, float), (len(w),))[:, None]
    out = np.asarray(w, float)
    for _ in range(rounds):
        out = out + s * (mean @ out - out)
    return out / np.maximum(out.sum(1, keepdims=True), 1e-9)
