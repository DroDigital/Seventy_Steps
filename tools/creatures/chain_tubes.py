"""
Parts generated with Tripo AI on their own (a tentacle, an eye stalk, a clawed tendril, a trunk) laid along chains of bones a creature
adds to its skeleton, joined to its body before the collapse (docs/CREATURE_MODELS.md §13, parts on their own; the author, 2026-12-21:
"extra parts should be generated with tripo like always"). The way is Mother Hydra's (mother_hydra_pieces.py), made general for the
Black Ziggurat's twins: each chain is a rest line through its joints, root first, dressed in its kind's tube (tube_dress.py) turned about
its line so the part faces as its chain asks (`face`: the pale side of a sucker row, or an eye, toward a way), its root sunk into the
body. A point's weight is shared between the two bones about it; the sunk root's between the first bone and the bone the chain hangs
from. A point of any level of detail is told to the piece most of its connected part lies nearest (`groups`). Left +x, ahead +z; metres.

A chain is a dict: name, kind (a key of the tubes), parent (the bone it hangs from), joints (bones + 1 rest points), girth (t -> radius,
0 its root joint, 1 its end), sink (metres of tube laid behind the root joint), flip (mirror the tube: no two show the same folds), and
face: (way, span, what) to turn it by, `what` 'pale' (its lighter side), 'dark' (an eye's black) or 'red'; or a fixed turn in degrees.
"""

from __future__ import annotations

import numpy as np

BODY = -1  # (`which`: the body Tripo made)


def bones(chain):
    return [f'{chain["name"]}{i}' for i in range(len(chain['joints']) - 1)]


def add(sk, chains, kin=()):
    """Each chain's bones, the first on its parent, each next on the one before."""
    for c in chains:
        j = np.asarray(c['joints'], float)
        names = bones(c)
        for i, b in enumerate(names):
            sk.bone(b, c['parent'] if i == 0 else names[i - 1], tuple(j[i]), tuple(j[i + 1]), kin=tuple(kin) + tuple(c.get('kin', ())))


def capsules(chains):
    """(bone, a, b, radius) about each chain's bones: its girth at the bone's middle."""
    out = []
    for c in chains:
        j = np.asarray(c['joints'], float)
        cum = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
        cum /= cum[-1]
        for i, b in enumerate(bones(c)):
            out.append((b, j[i], j[i + 1], float(c['girth'](0.5 * (cum[i] + cum[i + 1])))))
    return out


def _weights(sk, c, t):
    """Each point's weights (N, bones) from its place along the chain: the bone it lies on, shared with the next one toward each end
    of it (half and half at the joint); the root's sunk part half on the first bone and half on what the chain hangs from."""
    names = bones(c)
    j = np.asarray(c['joints'], float)
    cum = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
    cum /= cum[-1]
    n = len(names)
    idx = [sk.names.index(b) for b in names]
    up = sk.names.index(c['parent'])
    W = np.zeros((len(t), len(sk.names)))
    i = np.clip(np.searchsorted(cum, t, side='right') - 1, 0, n - 1)
    s = np.clip((t - cum[i]) / (cum[i + 1] - cum[i]), 0.0, 1.0)
    before, after = np.clip(0.5 - s, 0.0, 0.5), np.clip(s - 0.5, 0.0, 0.5)
    after[i == n - 1] = 0.0
    rows = np.arange(len(t))
    for k in range(n):
        at = i == k
        W[rows[at], idx[k]] += 1.0 - before[at] - after[at]
        W[rows[at], idx[k - 1] if k > 0 else up] += before[at]
        W[rows[at], idx[min(k + 1, n - 1)]] += after[at]
    sunk = t <= 0.0
    W[sunk] = 0.0
    W[sunk, idx[0]] = 0.5
    W[sunk, up] = 0.5
    return W


class Dressed:
    """The chains `chains` dressed in the tubes `tubes` ({kind: Tube's arguments: creature (its work folder), height (its size as
    brought), light, cut, flare, thick_root}); `body` gives the body's points (closed, at rest) that `which` tells from the pieces'."""

    def __init__(self, tubes, chains, body):
        self.tubes, self.chains, self.body = tubes, list(chains), body
        self._cache = {}

    def tube(self, kind):
        if ('tube', kind) not in self._cache:
            from tube_dress import Tube
            self._cache[('tube', kind)] = Tube(**self.tubes[kind])
        return self._cache[('tube', kind)]

    def _score(self, tb, c, dressed):
        way, span, what = c['face']
        pts, _, t, src = dressed
        at = (t >= span[0]) & (t <= span[1])
        j = np.asarray(c['joints'], float)
        cum = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
        mid = np.stack([np.interp(np.clip(t[at], 0.0, 1.0) * cum[-1], cum, j[:, i]) for i in range(3)], 1)
        off = pts[at] - mid
        off /= np.maximum(np.linalg.norm(off, axis=1, keepdims=True), 1e-9)
        col = tb.colour(src[at])
        if what == 'pale':
            v = col.mean(1)
        elif what == 'dark':
            v = -col.mean(1)
        else:
            v = col[:, 0] - col[:, 1]
        return float(((v - v.mean()) * (off @ np.asarray(way, float))).sum())

    def _dress(self, sk, c):
        tb = self.tube(c['kind'])
        lay = lambda turn: tb.dress(c['joints'], c['girth'], sink=c.get('sink', 0.0), twist=turn, flip=c.get('flip', False))  # noqa: E731
        face = c.get('face', 0.0)
        if isinstance(face, (int, float)):
            turn = float(face)
        else:
            turn = max(np.arange(0.0, 360.0, 15.0), key=lambda a: self._score(tb, c, lay(a)))
        pts, tris, t, src = lay(turn)
        return {'name': c['name'], 'points': pts, 'tris': tris, 'src': src, 'W': _weights(sk, c, t), 't': t, 'kind': c['kind'],
                'turn': float(turn)}

    def pieces(self, sk):
        if 'pieces' not in self._cache:
            self._cache['pieces'] = [self._dress(sk, c) for c in self.chains]
        return self._cache['pieces']

    def mesh(self, sk, at):
        """The pieces' points and triangles, joined after `at` points of the body."""
        ps, ts = [], []
        for p in self.pieces(sk):
            ts.append(p['tris'] + at)
            ps.append(p['points'])
            at += len(p['points'])
        return np.concatenate(ps), np.concatenate(ts)

    def _tree(self, sk):
        if 'tree' not in self._cache:
            from scipy.spatial import cKDTree
            body = np.asarray(self.body(), float)[::2]
            groups, pts = [np.full(len(body), BODY)], [body]
            for i, p in enumerate(self.pieces(sk)):
                pts.append(p['points'])
                groups.append(np.full(len(p['points']), i))
            self._cache['tree'] = (cKDTree(np.concatenate(pts)), np.concatenate(groups))
        return self._cache['tree']

    def which(self, sk, points):
        """The piece each point lies nearest: its index in `pieces`, or `BODY`."""
        tree, groups = self._tree(sk)
        return groups[tree.query(np.asarray(points, float).reshape(-1, 3))[1]]

    def groups(self, sk, points, faces=None):
        """The piece each point of a mesh lies on: each connected part (its points joined where they are one point: a seam's corners)
        told to the piece most of its points lie nearest. Without faces, each point's nearest (`which`)."""
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import connected_components
        points = np.asarray(points, float).reshape(-1, 3)
        near = self.which(sk, points)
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
        out[lone] = near[lone]
        return out

    def weights(self, sk, points, group):
        """The weights (N, bones) of points on the pieces `group`: the mean of their piece's three nearest."""
        from scipy.spatial import cKDTree
        out = np.zeros((len(points), len(sk.names)))
        for g in np.unique(group):
            at = group == g
            p = self.pieces(sk)[g]
            out[at] = p['W'][cKDTree(p['points']).query(points[at], k=3)[1]].mean(1)
        return out

    def source(self, sk, points, group):
        """Points on the pieces, at rest, taken to their places on their piece's Tripo source (for its texture), and their place along
        it (`t`: 0 its root, 1 its end): each read off the nearest of its piece's triangles."""
        from scipy.spatial import cKDTree
        from tripo import _closest
        points = np.asarray(points, float).reshape(-1, 3)
        src, t = np.zeros_like(points), np.zeros(len(points))
        for g in np.unique(group):
            at = np.nonzero(group == g)[0]
            p = self.pieces(sk)[g]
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
                t[at[better]] = np.einsum('nk,nk->n', bary[better], np.asarray(p['t'])[corners])
        return src, t

    def colour(self, sk, src, group):
        """The colour of each source point, read off its piece's own Tripo texture (0..1)."""
        out = np.zeros((len(src), 3))
        kinds = np.array([self.pieces(sk)[g]['kind'] for g in group]) if len(group) else np.zeros(0, str)
        for kind in self.tubes:
            at = kinds == kind
            if at.any():
                out[at] = self.tube(kind).colour(src[at])
        return out
