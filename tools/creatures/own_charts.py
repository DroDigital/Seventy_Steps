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


def relaxed(p, t, flat_, rounds=60):
    """The places on the flat `flat_` (N, 2) of a small piece's points, moved till each of its triangles is as near its own shape as the
    others let it be (as rigid as possible: every triangle turned to its best, then all of them fitted at once, over and over)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.linalg import factorized
    p, t, u = np.asarray(p, float), np.asarray(t, int), np.array(flat_, float)
    e1, e2 = p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]
    x = e1 / np.maximum(np.linalg.norm(e1, axis=1, keepdims=True), 1e-9)
    n = np.cross(e1, e2)
    double = np.maximum(np.linalg.norm(n, axis=1), 1e-9)
    y = np.cross(n / double[:, None], x)
    own = np.stack([np.zeros((len(t), 2)), np.stack([(e1 * x).sum(1), (e1 * y).sum(1)], 1), np.stack([(e2 * x).sum(1), (e2 * y).sum(1)], 1)], 1)  # each triangle flat
    f1, f2 = u[t[:, 1]] - u[t[:, 0]], u[t[:, 2]] - u[t[:, 0]]
    turned = (f1[:, 0] * f2[:, 1] - f1[:, 1] * f2[:, 0]).sum() < 0
    if turned:
        own[..., 1] *= -1.0
    rows, cols, vals, pairs = [], [], [], []
    for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):  # (the edge a b, weighted by the angle over it)
        v, w = own[:, a] - own[:, c], own[:, b] - own[:, c]
        k = np.clip((v * w).sum(1) / double, 0.05, 20.0)
        pairs.append((a, b, k))
        for i, j, q in ((a, a, k), (b, b, k), (a, b, -k), (b, a, -k)):
            rows.append(t[:, i]), cols.append(t[:, j]), vals.append(q)
    size = len(p)
    solve = factorized((coo_matrix((np.concatenate(vals), (np.concatenate(rows), np.concatenate(cols))), shape=(size, size)) + coo_matrix((np.full(size, 1e-7), (range(size), range(size))), shape=(size, size))).tocsc())
    for _ in range(rounds):
        s = np.zeros((len(t), 2, 2))
        for a, b, k in pairs:
            s += k[:, None, None] * np.einsum('ti,tj->tij', own[:, a] - own[:, b], u[t[:, a]] - u[t[:, b]])
        turn = np.arctan2(s[:, 0, 1] - s[:, 1, 0], s[:, 0, 0] + s[:, 1, 1])
        r = np.stack([np.stack([np.cos(turn), -np.sin(turn)], 1), np.stack([np.sin(turn), np.cos(turn)], 1)], 1)
        right = 1e-7 * u
        for a, b, k in pairs:
            d = k[:, None] * np.einsum('tij,tj->ti', r, own[:, a] - own[:, b])
            np.add.at(right, t[:, a], d)
            np.add.at(right, t[:, b], -d)
        u = np.stack([solve(right[:, 0]), solve(right[:, 1])], 1)
    return u
