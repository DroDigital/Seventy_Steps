"""
How the star-spawn's skin is laid on its page (build.py, `WAYS = {'unwrap': 'own'}`): few pieces and no sliver, for its page is small
(256 px) and the charts' own unwrap (uv_charts.py) cut its folds into some 270. An arm is one strip, unrolled as it was laid
(star_spawn_flesh.on_arm): along it, and round it from the middle of its back, opened between its two rows of suckers. The body is cut into
seven by the way each part of it lies from its middle and faces, and its two sockets in halves, each laid flat with the least stretch. The pieces made
by hand bring their own.
Everything in metres: the packer sizes it.
"""

from __future__ import annotations

import numpy as np

import star_spawn_arms as arms
import star_spawn_body as made_by
import star_spawn_flesh as flesh

MIDDLE = np.array([0.0, 2.45, -0.25])  # the middle of the body, which its pieces are told from
WAYS = np.array([[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -0.8, 0.6], [0, -0.8, -0.6]], float)
FACES = 0.8  # how much the way a triangle faces counts beside where it lies
SOCKET = 0.04  # metres off an eye's ball: what lies nearer is its socket, a cup, laid in two halves
ROOT = 0.10  # metres nearer an arm than the body from where the skin is the arm's
APART = 100.0  # each chart set this far from the last: no two meet at one place


def unwrap(points, tris):
    """The corners' places (T, 3, 2) of a mesh whose last triangles are the pieces made by hand."""
    pieces = made_by.pieces()
    nb = len(tris) - sum(len(e['tris']) for e in pieces)
    t = tris[:nb]
    used = int(t.max()) + 1
    p = points[:used]
    out = np.zeros((len(tris), 3, 2))
    label = _labels(p, t)
    chart = 0
    for k in range(len(arms.NAMES)):
        of = np.flatnonzero(label == k)
        out[of] = _strip(p, t[of], k)
        for piece in _joined(t[of]):
            out[of[piece]] += [APART * chart, 0.0]
            chart += 1
    for way in range(len(WAYS) + 4):
        of = np.flatnonzero(label == len(arms.NAMES) + way)
        if not len(of):
            continue
        for piece in _joined(t[of]):
            about, toward = MIDDLE, WAYS[way % len(WAYS)]
            if way >= len(WAYS):
                about = flesh.eye('LR'[(way - len(WAYS)) // 2])
                toward = (p[t[of[piece]]] - about).mean((0, 1))
                toward /= np.linalg.norm(toward)
            out[of[piece]] = _flat(p, t[of[piece]], toward, about) + [APART * chart, 0.0]
            chart += 1
    at = nb
    for e in pieces:
        n = len(e['tris'])
        out[at:at + n] = e['uv'] + [APART * chart, 0.0]
        at, chart = at + n, chart + 1
    print(f'  own charts: {chart}', flush=True)
    return out


def _labels(p, t):
    """Each triangle's chart: the arm it lies on, or the way its part of the body lies from the middle; a scrap joins its neighbours."""
    off = flesh.off_body(p)
    out = np.stack([flesh.on_arm(p, k)[:, 2] for k in range(len(arms.NAMES))], 1)
    k = out.argmin(1)
    on = off - out.min(1)
    mid = p[t].mean(1) - MIDDLE
    face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
    face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-12)
    way = ((mid / np.linalg.norm(mid, axis=1, keepdims=True) + FACES * face) @ WAYS.T).argmax(1)
    for i, s in enumerate('LR'):
        cup = np.linalg.norm(p[t] - flesh.eye(s), axis=2).max(1) < flesh.BALL + SOCKET
        way[cup] = len(WAYS) + 2 * i + (p[t].mean(1)[cup, 0] > flesh.eye(s)[0])
    votes = np.array([np.bincount(c, minlength=len(arms.NAMES)).argmax() for c in k[t]])
    label = np.where(on[t].mean(1) > ROOT, votes, len(arms.NAMES) + way)
    return _tidied(label, t)


def _tidied(label, t, least=24):
    """No chart under `least` triangles: what is smaller takes the label it touches most."""
    edges = _edges(t)
    for _ in range(6):
        piece = np.full(len(t), -1)
        n = 0
        for lab in np.unique(label):
            of = np.flatnonzero(label == lab)
            for part in _joined(t[of]):
                piece[of[part]] = n
                n += 1
        size = np.bincount(piece)
        votes = {}
        for a, b in edges:
            if piece[a] != piece[b]:
                for x, y in ((a, b), (b, a)):
                    if size[piece[x]] < least and size[piece[y]] > size[piece[x]]:
                        votes.setdefault(piece[x], []).append(label[y])
        if not votes:
            break
        for c, v in votes.items():
            label[piece == c] = np.bincount(v).argmax()
    return label


def _edges(t):
    """The pairs of triangles that share an edge."""
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
    of = np.tile(np.arange(len(t)), 3)
    order = np.lexsort((e[:, 1], e[:, 0]))
    e, of = e[order], of[order]
    same = (e[1:] == e[:-1]).all(1)
    return list(zip(of[:-1][same], of[1:][same]))


def _joined(t):
    """Triangles in pieces joined edge to edge: [indices]."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    pairs = np.array(_edges(t)).reshape(-1, 2)
    label = connected_components(coo_matrix((np.ones(len(pairs)), (pairs[:, 0], pairs[:, 1])), shape=(len(t), len(t))), directed=False)[1]
    return [np.flatnonzero(label == c) for c in range(label.max() + 1)]


def _strip(p, t, k):
    """An arm's triangles unrolled."""
    kind = arms.kind(arms.NAMES[k])
    used, local = np.unique(t, return_inverse=True)
    a = flesh.on_arm(p[used], k)
    local = local.reshape(-1, 3)
    turn = (a[:, 4] + 0.5) % 1.0 - 0.5  # (0 on the middle of its back, +-0.5 between the suckers, where it is opened)
    r = turn[local]
    r = r + np.where(r - r[:, :1] > 0.5, -1.0, 0.0) + np.where(r - r[:, :1] < -0.5, 1.0, 0.0)
    r = r - np.round(r.mean(1, keepdims=True))
    along = a[:, 1] / kind['n'] * kind['length']
    return np.stack([along[local], r * 2 * np.pi * a[:, 3][local]], 2)


def _flat(p, t, way, about=MIDDLE):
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
    flat = np.stack([d @ a, d @ np.cross(way, a)], 1)
    far = np.arccos(np.clip(d @ way, -1.0, 1.0))
    flat *= (far * r / np.maximum(np.linalg.norm(flat, axis=1), 1e-9))[:, None]
    return flat[local]
