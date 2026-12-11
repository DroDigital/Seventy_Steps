"""
The Thousand Young's tentacles grown (thousand_young_body.made; the sheet: docs/creature_models/thousand_young.md, "How it was made").
Tripo AI made them thin, ropes beside the bulk, lost at a distance: each is thickened about its own line and the outer pair, hanging free
over the flanks, drawn out longer (the inner pair's arch is the body's height, and stays). Each grows from where it has well left the back
to whole a fifth of its length further on, and fades to nothing along the skin wherever it meets skin not its own (its root, the curls'
tips over the brow), its displacement relaxed over the skin so the inner side of a bend, where the nearest place on the line jumps, does
not tear. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

MADE = {  # the tentacles' lines as Tripo made them, each from its root in the back to its tip (no two alike): the outer pair arched out
    # over the flanks and hanging, the inner pair rising and hooked forward over the brow
    'tentL': [(0.3, 1.28, 0.16), (0.45, 1.43, 0.16), (0.59, 1.46, 0.16), (0.7, 1.37, 0.14), (0.735, 1.15, 0.09)],
    'tentR': [(-0.3, 1.28, 0.17), (-0.46, 1.43, 0.17), (-0.6, 1.46, 0.17), (-0.71, 1.4, 0.17), (-0.75, 1.29, 0.16)],
    'curlL': [(0.1, 1.3, 0.08), (0.15, 1.5, 0.15), (0.23, 1.63, 0.28), (0.33, 1.61, 0.39), (0.42, 1.52, 0.46)],
    'curlR': [(-0.12, 1.3, 0.03), (-0.14, 1.5, 0.1), (-0.15, 1.63, 0.24), (-0.18, 1.57, 0.39), (-0.2, 1.4, 0.5)],
}
TENTACLES = tuple(MADE)
FAT = {'tentL': 1.3, 'tentR': 1.3, 'curlL': 1.45, 'curlR': 1.45}  # times as thick (the outer pair's length thickens them as well)
LONG = {'tentL': 1.3, 'tentR': 1.3, 'curlL': 1.0, 'curlR': 1.0}  # times as long beyond FROM
FROM = {'tentL': (0.36, 0.56), 'tentR': (0.36, 0.56), 'curlL': (0.26, 0.45), 'curlR': (0.26, 0.45)}  # its length's share (the outer pair
# leave the back slantwise, later)
EASE = 0.05  # metres along the skin over which the growing fades in from skin not a tentacle's
RELAX = 120  # rounds of the displacement relaxed over the skin
SAMPLES = 48  # a line's samples a joint to the next
_CURVES = {}


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _curve(t):
    """The tentacle `t`'s line as a smooth curve through its joints (Catmull-Rom), densely sampled: points, share of its length, tree."""
    if t not in _CURVES:
        from scipy.spatial import cKDTree
        pts = np.asarray(MADE[t], float)
        ends = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
        out = []
        for i in range(len(pts) - 1):
            p0, p1, p2, p3 = ends[i:i + 4]
            for u in np.linspace(0.0, 1.0, SAMPLES, endpoint=False):
                out.append(0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3))
        out.append(pts[-1])
        out = np.array(out)
        run = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))]
        _CURVES[t] = (out, run / run[-1], cKDTree(out))
    return _CURVES[t]


def line(t, p):
    """Each point's distance to the tentacle `t`'s line, its nearest place on it, and how far along it that lies (0 root, 1 tip)."""
    pts, share, tree = _curve(t)
    dist, i = tree.query(np.asarray(p, float))
    return dist, pts[i], share[i]


def _at(t, share):
    pts, along, _ = _curve(t)
    return pts[int(np.clip(np.searchsorted(along, share), 0, len(pts) - 1))]


def grown(t, p):
    """Points of the tentacle `t` as grown: drawn out from FROM (LONG), then thickened about the line (FAT), each by how far along it."""
    p = np.asarray(p, float)
    _, near, along = line(t, p)
    k = _smooth(FROM[t][0], FROM[t][1], along)[:, None]
    base = _at(t, FROM[t][0])
    long, fat = 1.0 + (LONG[t] - 1.0) * k, 1.0 + (FAT[t] - 1.0) * k
    p2, q2 = base + (p - base) * long, base + (near - base) * long
    return q2 + (p2 - q2) * fat


def chain(t):
    """The tentacle `t`'s joints as grown (its line drawn out with it)."""
    return [tuple(float(v) for v in grown(t, np.array([j]))[0]) for j in MADE[t]]


def tentacle_of(p):
    """Which tentacle each point of the body as made is of (the first that claims it keeps it), -1 none: the outer pair out over the
    flanks, the inner pair up from the back and hooked over the brow, each within reach of its own line."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    out = np.full(len(p), -1)
    for k, t in enumerate(TENTACLES):
        ax = x * (1.0 if t.endswith('L') else -1.0)
        dist = line(t, p)[0]
        if t.startswith('tent'):
            mask = (ax > 0.4) & (y > 1.1) & (z > -0.12) & (z < 0.4) & (dist < 0.16)
        else:  # (the right one's hooked end hangs lower, nearly on the brow: that is left as made, the growing fading out above it)
            mask = (ax > -0.02) & (y > 1.44) & (dist < 0.17)
        out[(out < 0) & mask] = k
    return out


def grow(body):
    """The body's points with its tentacles grown (`body.tent`: which tentacle each point is of)."""
    from scipy.sparse import coo_matrix, diags
    from scipy.sparse.csgraph import dijkstra
    key = np.round(body.P / (body.k * 1e-5)).astype(np.int64)  # the welded skin: a texture seam's two points move as one
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    lab, pos = body.tent[first], body.P[first]
    n = len(pos)
    move = np.zeros((n, 3))
    for k, t in enumerate(TENTACLES):
        on = lab == k
        move[on] = grown(t, pos[on]) - pos[on]
    e = inv[np.concatenate([body.T[:, [0, 1]], body.T[:, [1, 2]], body.T[:, [2, 0]]])]
    e = e[e[:, 0] != e[:, 1]]
    edge = lab[e[:, 0]] != lab[e[:, 1]]
    rim = np.zeros(n, bool)
    rim[e[edge].reshape(-1)] = True
    rim &= lab >= 0
    inner = e[~edge & (lab[e[:, 0]] >= 0)]
    graph = coo_matrix((np.linalg.norm(pos[inner[:, 0]] - pos[inner[:, 1]], axis=1) + 1e-9, (inner[:, 0], inner[:, 1])), shape=(n, n)).tocsr()
    far = np.full(n, EASE)
    if rim.any():
        far = np.minimum(dijkstra(graph, directed=False, indices=np.flatnonzero(rim), limit=EASE, min_only=True), EASE)
    move *= (_smooth(0.0, EASE, far) * (lab >= 0))[:, None]
    near = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr()
    near.data[:] = 1.0
    mean = diags(1.0 / np.maximum(np.asarray(near.sum(1)).ravel(), 1.0)) @ near
    free = (lab >= 0)[:, None]
    for _ in range(RELAX):  # relaxed over the skin, held at nothing on the skin not a tentacle's
        move = np.where(free, 0.5 * move + 0.5 * (mean @ move), 0.0)
    return (pos + move)[inv]
