"""
What rework 1 (2026-12-19) adds to Wilbur Whateley's body before its collapse, and which of them a point lies on: his saurian legs
(wilbur_whateley_beast) and his feelers and trunk dressed in the Tripo tentacle (wilbur_whateley_tentacles). Each piece keeps its own
weights: a leg's the trousers' or the boot's nearest it, a feeler's between the two bones about it. A point of any level of detail is
told to the piece its nearest point of them all lies on (`which`: `BODY` the body Tripo made, `EYES` a hip eye, `OTHER` the under-skin
or the book); a point of a mesh, to the piece most of its connected part lies nearest (`groups`: the collapse moves points, and the fur
lies a centimetre within the coat's skirts, a tentacle's root through the buttoned coat), so the skin, the morphs and the paint each
read the right one. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import drape

import wilbur_whateley_beast as beast
import wilbur_whateley_coat as coat
import wilbur_whateley_feelers as feelers
import wilbur_whateley_tentacles as tentacles

LEGS = ('legL', 'legR')
BODY = -1  # (`which`: the body Tripo made)
EYES = -2  # (a hip eye's point)
OTHER = -3  # (the under-skin's or the book's)
_CACHE = {}


def _mod():
    import wilbur_whateley
    return wilbur_whateley


def _leg_points(sk, s):
    """The body's points of a side's trousers (not the coat's skirts), its boot, and the coat and its under-skin about the leg as his
    second phase has them (the skirts' flaps thrown back: the `burst` morph)."""
    mod = _mod()
    body = mod.made()
    w = sk.dense()
    names = np.array(sk.names)
    dom = names[w.argmax(1)]
    cloth = w[:, [sk.names.index(n) for n in drape.BONES]].sum(1) > 0.05
    x = 1.0 if s == 'L' else -1.0
    mine = body.P[:, 0] * x > 0.0
    legs = np.isin(dom, ['thigh' + s, 'shin' + s]) & ~cloth & mine
    boots = np.isin(dom, ['foot' + s, 'toe' + s]) & mine
    leg_bones = [b + side for b in beast.LEG_BONES for side in 'LR']
    near = ~np.isin(dom, leg_bones) & (body.P[:, 0] * x > -0.05) & (body.P[:, 1] < 1.8)
    cp = body.P[near][::3]
    oi, ow, _ = sk.top(sk.body_weights(cp))
    burst = coat.burst(cp, None, names[oi], ow)
    skirts = np.concatenate([cp + burst, coat.underskin()['points']])
    flip = np.array([x, 1.0, 1.0])
    return body.P[legs][::5] * flip, body.P[boots][::5] * flip, skirts * flip, legs | boots


def _leg(sk, s):
    """A side's saurian leg: points, triangles, source points, and its weights (the trousers' and the boot's nearest it)."""
    from scipy.spatial import cKDTree
    mod = _mod()
    trousers, _, skirts, under = _leg_points(sk, s)
    pts, tris, src = beast.fit(mod.J, trousers, skirts)
    if s == 'R':
        pts, tris = beast.mirror(pts, tris)
    body = mod.made()
    idx = np.nonzero(under)[0]
    w = sk.dense()[idx]
    keep = np.zeros(len(sk.names), bool)
    for b in beast.LEG_BONES:
        keep[sk.names.index(b + s)] = True
    keep[sk.names.index('hips')] = True
    w = w * keep
    near = cKDTree(body.P[idx]).query(pts, k=6)[1]
    W = w[near].mean(1)
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    return {'name': 'leg' + s, 'points': pts, 'tris': tris, 'src': src, 'W': W}


def _tentacle(sk, name):
    pts, tris, t, src, blend = tentacles.dress(name)
    W = np.zeros((len(pts), len(sk.names)))
    for i, pairs in enumerate(blend):
        for b, share in pairs:
            W[i, sk.names.index(b)] += share
    return {'name': name, 'points': pts, 'tris': tris, 'src': src, 'W': W, 't': t}


def pieces(sk):
    """Every piece (made once): the two legs, then each chain."""
    if 'pieces' not in _CACHE:
        _CACHE['pieces'] = [_leg(sk, 'L'), _leg(sk, 'R'), *[_tentacle(sk, n) for n in feelers.EVERY]]
    return _CACHE['pieces']


def mesh(sk, at):
    """The pieces' points and triangles, joined after `at` points of the body."""
    ps, ts = [], []
    for p in pieces(sk):
        ts.append(p['tris'] + at)
        ps.append(p['points'])
        at += len(p['points'])
    return np.concatenate(ps), np.concatenate(ts)


def _tree(sk):
    if 'tree' not in _CACHE:
        from scipy.spatial import cKDTree
        import wilbur_whateley_book as book
        mod = _mod()
        groups = [np.full(len(mod.made().P), BODY)]
        pts = [mod.made().P]
        for i, p in enumerate(pieces(sk)):
            pts.append(p['points'])
            groups.append(np.full(len(p['points']), i))
        for s in 'LR':
            e = beast.hip_eye(s)['points']
            pts.append(e)
            groups.append(np.full(len(e), EYES))
        for e in (coat.underskin()['points'], book.piece()['points']):
            pts.append(e)
            groups.append(np.full(len(e), OTHER))
        _CACHE['tree'] = (cKDTree(np.concatenate(pts)), np.concatenate(groups))
    return _CACHE['tree']


def which(sk, points):
    """The piece each point lies nearest: its index in `pieces`, `BODY`, `EYES` or `OTHER`."""
    tree, groups = _tree(sk)
    return groups[tree.query(np.asarray(points, float).reshape(-1, 3))[1]]


def groups(sk, points, faces=None):
    """The piece each point of a mesh lies on (`faces`, any number of corners): each connected part (its points joined where they
    are one point: a seam's corners) told to the piece most of its points lie nearest. Without faces, each point's nearest (`which`)."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    points = np.asarray(points, float).reshape(-1, 3)
    near = which(sk, points)
    if faces is None or len(faces) == 0:
        return near
    _, one = np.unique(points, axis=0, return_inverse=True)
    one = one.ravel()
    f = one[np.asarray(faces, int)]
    a = f.ravel()
    b = np.roll(f, -1, axis=1).ravel()
    n = int(one.max()) + 1
    _, part = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)), directed=False)
    part = part[one]
    codes, kind = np.unique(near, return_inverse=True)
    kind = kind.ravel()
    votes = np.zeros((int(part.max()) + 1, len(codes)))
    np.add.at(votes, (part, kind), 1.0)
    out = codes[votes.argmax(1)][part]
    lone = np.ones(len(points), bool)
    lone[np.unique(np.asarray(faces, int))] = False
    out[lone] = near[lone]  # (a point on no face: its own nearest)
    return out


def weights(sk, points, group):
    """The weights (N, bones) of points on the pieces `group` (each an index in `pieces`): the mean of their piece's three nearest."""
    from scipy.spatial import cKDTree
    out = np.zeros((len(points), len(sk.names)))
    for g in np.unique(group):
        at = group == g
        p = pieces(sk)[g]
        out[at] = p['W'][cKDTree(p['points']).query(points[at], k=3)[1]].mean(1)
    return out


def names(sk, group):
    """Each group's piece name ('body' the body Tripo made, 'eye' a hip eye, 'other' the under-skin or the book)."""
    table = np.array([p['name'] for p in pieces(sk)] + ['other', 'eye', 'body'])
    group = np.asarray(group)
    return table[np.where(group < 0, len(table) + group, group)]


def source(sk, points, group):
    """Points on the pieces (`group`: each an index in `pieces`), at rest, taken to their places on their piece's Tripo source (for its
    texture), and their place along it (`t`: a tentacle's, 0 its root and 1 its mouth; 0 on a leg): each read off the nearest of its
    piece's triangles where the point lies on it."""
    from scipy.spatial import cKDTree
    from tripo import _closest
    points = np.asarray(points, float).reshape(-1, 3)
    src, t = np.zeros_like(points), np.zeros(len(points))
    for g in np.unique(group):
        at = np.nonzero(group == g)[0]
        p = pieces(sk)[g]
        tri = p['points'][p['tris']]
        near = cKDTree(tri.mean(1)).query(points[at], k=6)[1]
        best = np.full(len(at), np.inf)
        for j in range(near.shape[1]):
            k = near[:, j]
            bary = _closest(points[at], tri[k])
            d = np.linalg.norm(np.einsum('nk,nkd->nd', bary, tri[k]) - points[at], axis=1)
            better = d < best
            best[better] = d[better]
            corners = p['tris'][k[better]]
            src[at[better]] = np.einsum('nk,nkd->nd', bary[better], p['src'][corners])
            if 't' in p:
                t[at[better]] = np.einsum('nk,nk->n', bary[better], np.asarray(p['t'])[corners])
    return src, t
