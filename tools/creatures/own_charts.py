"""
A page laid out by a creature's own hand (build.py, `WAYS = {'unwrap': 'own'}`; first the star-spawn's, Phase 17a): a hose is one strip,
unrolled as it was laid (`strip`: along it, and round it from the middle of its back, opened down its underside); a part of the body, told
by its module, is laid flat with the least stretch (`flat`). The charts' own unwrap (uv_charts.py) cuts a folded hide into hundreds of
scraps that a small page cannot hold. Everything in metres: the packer sizes it.
"""

from __future__ import annotations

import numpy as np

APART = 100.0  # each chart set this far from the last: no two meet at one place


def tidied(label, t, least=24):
    """No chart under `least` triangles: what is smaller takes the label it touches most."""
    pairs = edges(t)
    for _ in range(6):
        piece = np.full(len(t), -1)
        n = 0
        for lab in np.unique(label):
            of = np.flatnonzero(label == lab)
            for part in joined(t[of]):
                piece[of[part]] = n
                n += 1
        size = np.bincount(piece)
        votes = {}
        for a, b in pairs:
            if piece[a] != piece[b]:
                for x, y in ((a, b), (b, a)):
                    if size[piece[x]] < least and size[piece[y]] > size[piece[x]]:
                        votes.setdefault(piece[x], []).append(label[y])
        if not votes:
            break
        for c, v in votes.items():
            label[piece == c] = np.bincount(v).argmax()
    return label


def edges(t):
    """The pairs of triangles that share an edge."""
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
    of = np.tile(np.arange(len(t)), 3)
    order = np.lexsort((e[:, 1], e[:, 0]))
    e, of = e[order], of[order]
    same = (e[1:] == e[:-1]).all(1)
    return list(zip(of[:-1][same], of[1:][same]))


def joined(t):
    """Triangles in pieces joined edge to edge: [indices]."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    pairs = np.array(edges(t)).reshape(-1, 2)
    label = connected_components(coo_matrix((np.ones(len(pairs)), (pairs[:, 0], pairs[:, 1])), shape=(len(t), len(t))), directed=False)[1]
    return [np.flatnonzero(label == c) for c in range(label.max() + 1)]


def strip(limbs, p, t, k):
    """Limb `k`'s triangles unrolled (one_skin.Limbs)."""
    limb = limbs.all[k]
    used, local = np.unique(t, return_inverse=True)
    a = limbs.on(p[used], k)
    local = local.reshape(-1, 3)
    turn = (a[:, 4] + 0.5) % 1.0 - 0.5  # (0 on the middle of its back, +-0.5 the middle of its underside, where it is opened)
    r = turn[local]
    r = r + np.where(r - r[:, :1] > 0.5, -1.0, 0.0) + np.where(r - r[:, :1] < -0.5, 1.0, 0.0)
    r = r - np.round(r.mean(1, keepdims=True))
    along = a[:, 1] / limb.n * limb.length
    return np.stack([along[local], r * 2 * np.pi * a[:, 3][local]], 2)


def flat(p, t, way, about):
    """A part of the body laid flat with the least stretch (Blender's); where it finds no way to, as it is seen from `way`, what turns
    from the eye drawn out (every part lies about its way from `about`, so none folds over itself)."""
    from mesh_alt import _uv_session
    from uv_charts import _slim
    used, local = np.unique(t, return_inverse=True)
    q, local = p[used], local.reshape(-1, 3)
    uv = _uv_session(q, local, _slim)
    if np.isfinite(uv).all():
        x, y = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
        area = x[:, 0] * y[:, 1] - x[:, 1] * y[:, 0]
        true = np.linalg.norm(np.cross(q[local[:, 1]] - q[local[:, 0]], q[local[:, 2]] - q[local[:, 0]]), axis=1)
        if abs(area.sum()) > 1e-9:
            size = np.sqrt(true.sum() / np.abs(area).sum())
            if (np.sign(area) == np.sign(area.sum())).mean() > 0.9:
                return uv * size
    d = q - about
    r = np.linalg.norm(d, axis=1)
    d /= r[:, None]
    a = np.cross([0.0, 1.0, 0.0] if abs(way[1]) < 0.5 else [0.0, 0.0, 1.0], way)
    out = np.stack([d @ a, d @ np.cross(way, a)], 1)
    far = np.arccos(np.clip(d @ way, -1.0, 1.0))
    out *= (far * r / np.maximum(np.linalg.norm(out, axis=1), 1e-9))[:, None]
    return out[local]
