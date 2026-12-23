"""
How Hastur's page is laid out (docs/creature_models/hastur.md, Phase 18c): each piece cut once or twice where nobody looks and laid flat whole, for cloth
lies flat; cut by its creases, as a body is (uv_charts.py), his folds came to a page of slivers. The mantle in six panels from the collar to the
hem, the hood and the collar in halves, a sleeve in its upper side and its under, a hand in its palm and its back, a tatter in one. A panel
whose folds are joined to one another, or that is stretched when it is pressed flat, is parted in two where it is longest until each part lies.
"""

from __future__ import annotations

import numpy as np

import hastur_rig as rig_
import hastur_whole as whole

PANELS, MOST = 6, 2000  # the mantle's panels; more labels than there are
LEAST, PULL = 14, 1.6  # the fewest triangles a piece begins with; how far one may be stretched against another before the piece is parted
CRUMB = 9  # fewer triangles than this are joined on to a neighbour if they can be
WHOLE = {'face': 3.2, 'sign': 3.2, 'hand': 2.4}  # what is looked at whole bears more
STRETCH = {'laid': {k: None for k in range(MOST)}, 'least': 1}  # each is let be as it is laid


def charted(points, tris, part):
    """A label for each triangle: its piece, and which side of that."""
    _, of = whole._told(points, tris)
    shells = whole.meshes()
    v = points[tris]
    c = v.mean(1)
    n = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    out, kept = 20 + 2 * of, {}
    for k, (name, _, _, kin) in enumerate(shells):
        on = of == k
        if kin in WHOLE:
            kept.update({20 + 2 * k: WHOLE[kin], 21 + 2 * k: WHOLE[kin]})
        if name == 'robe':
            turn = np.degrees(np.arctan2(c[:, 0], c[:, 2] - rig_.AXIS)) % 360.0
            left = c[:, 0] > 0.0
            label = np.floor(turn / (360.0 / PANELS)).astype(int) % PANELS
            cape = (c[:, 1] > 4.95) & (c[:, 1] < 5.82) & (np.hypot(c[:, 0], c[:, 2] - 0.25) > 0.60)
            label = np.where(cape, np.where(n[:, 1] > -0.1, 6, 8) + left, label)
            label = np.where((c[:, 1] >= 5.82) | ((c[:, 1] > 5.25) & ~cape), 10 + left, label)
            out[on] = label[on]
        elif kin == 'sleeve':
            root, _, _, way, _ = rig_.arm(name[-1])
            away = c - root
            away -= (away @ way)[:, None] * way
            out[on] += (away[on, 2] > 0.0)
        elif kin == 'hand':
            out[on] += (n[on] @ rig_.arm(name[-1])[4] > 0.0)
        elif name == 'sign':
            out[on] += n[on, 2] < 0.3
    return parted(points, tris, out, kept)


def _sheet(t):
    """Whether a piece is one sheet, with holes in it or not, and no fold of it joined to another. Its points are counted as its triangles share
    them across an edge: two corners that only touch at a point are two."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components

    def loops(pairs, n):
        a, b = np.array(pairs).T
        return connected_components(coo_matrix((np.ones(len(a)), (a, b)), (n, n)))
    seen, same, edges = {}, [(0, 0)], 0
    for f in range(len(t)):
        for c in range(3):
            a, b = 3 * f + c, 3 * f + (c + 1) % 3
            u, v = int(t[f, c]), int(t[f, (c + 1) % 3])
            if (v, u) in seen:
                x, y = seen.pop((v, u))
                same += [(a, y), (b, x)]
            else:
                seen[u, v] = (a, b)
                edges += 1
    points, of = loops(same, 3 * len(t))
    if not seen:
        return False
    rim = [(of[a], of[b]) for a, b in seen.values()]
    ends, r = np.unique(rim, return_inverse=True)
    rims, _ = loops(r.reshape(-1, 2), len(ends))
    return points - edges + len(t) + rims == 2


def _halved(mid, tris):
    """A piece's triangles in two where it is longest; what either side would leave as crumbs goes with the other."""
    import uv_charts as uv
    away = mid - mid.mean(0)
    half = away @ np.linalg.svd(away, full_matrices=False)[2][0] > 0.0
    edges, crumb = uv._edges(tris), max(3, len(tris) // 8)
    for _ in range(3):
        apart = uv._pieces(half.astype(int), edges, len(tris))
        small = np.bincount(apart)[apart] < crumb
        if not small.any():
            break
        half = half ^ small
    return [np.flatnonzero(apart == k) for k in range(int(apart.max()) + 1)]


def _lies(points, tris, most):
    """Whether a piece can be laid flat with no part of it stretched past `most`."""
    import uv_charts as uv
    from mesh_alt import _uv_session
    if len(tris) < 3:
        return True
    used, t = np.unique(tris, return_inverse=True)
    t = t.reshape(-1, 3)
    if not _sheet(t):
        return False
    _, dense, pull = uv._stretch(points[used], t, _uv_session(points[used], t, uv._slim, seams=np.zeros(len(uv._edges(t)), bool)))
    dense = dense / max(np.median(dense), 1e-12)
    return bool(np.percentile(pull, 98) < most and np.percentile(dense, 98) < 1.1 * most and np.percentile(dense, 2) > 0.7 / most)


def parted(points, tris, label, kept):
    """Pieces that each lie flat: one that does not is parted in two, and what is left over in crumbs is joined on wherever it still lies.
    `kept` ({label: how far it may be stretched}): what is looked at whole."""
    import uv_charts as uv
    edges = uv._edges(tris)
    chart = uv._absorb(uv._pieces(label, edges, len(tris)), edges, LEAST)
    mid = points[tris].mean(1)
    left, done, more = [np.flatnonzero(chart == c) for c in range(int(chart.max()) + 1)], np.zeros(len(tris), int), 0
    while left:
        on = left.pop()
        if _lies(points, tris[on], kept.get(int(np.bincount(label[on]).argmax()), PULL)):
            done[on], more = more, more + 1
            continue
        parts = _halved(mid[on], tris[on])
        left += [on[k] for k in parts] if len(parts) > 1 else [on[k:k + 1] for k in range(len(on))]
    beside = [ts for ts in edges.values() if len(ts) == 2]
    for _ in range(2):
        size = np.bincount(done, minlength=more)
        for c in sorted(np.flatnonzero((size > 0) & (size < CRUMB)), key=lambda c: size[c]):
            next_to = {}
            for a, b in beside:
                if (done[a] == c) != (done[b] == c):
                    o = int(done[b] if done[a] == c else done[a])
                    next_to[o] = next_to.get(o, 0) + 1
            for o in sorted(next_to, key=lambda o: -next_to[o]):
                on = np.flatnonzero((done == c) | (done == o))
                if _lies(points, tris[on], kept.get(int(np.bincount(label[on]).argmax()), PULL)):
                    done[on] = o
                    break
    return np.unique(done, return_inverse=True)[1]
