"""
What is joined to Mother Hydra's torso before its collapse, and which of them a point lies on (docs/creature_models/mother_hydra.md,
Rework, parts p2 and p3): each of the eight great tendrils she stands on, dressed in the tentacle Tripo AI made alone (a scaled teal
tube with pale suckers beneath, brought `--ahead=-y` to build/mother_hydra_tendril), and each of the four necks, dressed in the
toothed eel's neck Tripo made alone (brought `--ahead=-y` to build/mother_hydra_neck). Each tube is straightened on its own line and
laid along its chain's rest line (tools/creatures/tube_dress.py; the chains are mother_hydra_stalks.py): a tendril thick at its root
(the tube's thicker end: it has no mouth to tell its ends by), its suckers turned to the floor, its root sunk in the foot of her trunk;
a neck sized whole to its chain's length, so its head keeps its shape, its thin tail cut away and its root sunk in her back. A point's
weight is shared between the two bones about it; a neck's head rides its last bone alone. A point of any level of detail is told to the
piece most of its connected part lies nearest (`groups`), as Wilbur Whateley's are. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import mother_hydra_stalks as stalks

TENDRIL = ('mother_hydra_tendril', 1.0)  # the work folder, its size as brought
NECK = ('mother_hydra_neck', 0.157)
LIGHT = {'tendril': 2400, 'neck': 9000}  # each source lightened to about this many triangles before it is laid on a chain
CUT = {'tendril': 0.08, 'neck': 0.5}  # the share of its length cut from its root's end (a neck's thin tail, and half the eel: what is left is laid whole on the chain, so its head is large)
HEAD = 0.3  # the share of the eel's kept length that is its head (its jaws' corners to its snout): what is laid past a neck's last joint
JOIN = (0.07, 0.03)  # of a neck's length, before and after its head's bone begins: where the head Tripo made is fitted to the neck as laid
GROW = 1.45  # the head's size over the eel's own (an eel's head is no wider than its body: hers must read from across the temple)
SLIM = (0.85, 0.45)  # a neck's girth as a share of the eel's own, and where along it the neck starts to swell to its grown head
SINK = {'tendril': 0.45, 'neck': 0.4}  # metres of each chain's root laid behind its root joint, into her
BODY = -1  # (`which`: the torso Tripo made)
_CACHE = {}


def _mod():
    import mother_hydra
    return mother_hydra


def tube(kind):
    if kind not in _CACHE:
        from tube_dress import Tube
        if kind == 'tendril':
            _CACHE[kind] = Tube(*TENDRIL, light=LIGHT[kind], cut=CUT[kind], thick_root=True)
        else:
            _CACHE[kind] = Tube(*NECK, light=LIGHT[kind], cut=CUT[kind])
    return _CACHE[kind]


def kind_of(name):
    return 'tendril' if name.startswith('stalk') else 'neck'


def _weights(sk, name, t):
    """Each point's weights (N, bones) from its place along the chain: the bone it lies on, shared with the next one toward each end
    of it (half and half at the joint); the root's sunk part on the first bone and what the chain hangs from alike; a neck's head on
    its last bone alone."""
    names = stalks.bones(name)
    j = stalks.joints(name)
    cum = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
    cum /= cum[-1]
    n = len(names)
    idx = [sk.names.index(b) for b in names]
    up = sk.names.index(stalks.parent(name))
    W = np.zeros((len(t), len(sk.names)))
    i = np.clip(np.searchsorted(cum, t, side='right') - 1, 0, n - 1)
    s = np.clip((t - cum[i]) / (cum[i + 1] - cum[i]), 0.0, 1.0)
    before, after = np.clip(0.5 - s, 0.0, 0.5), np.clip(s - 0.5, 0.0, 0.5)
    if kind_of(name) == 'neck':  # (the head rigid: nothing of it on the bone before, and little of the neck's end on it)
        before[i == n - 1] = np.clip(0.12 - s[i == n - 1], 0.0, 0.12)
        after[i == n - 2] = np.clip(s[i == n - 2] - 0.88, 0.0, 0.12)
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


def _belly_down(tb, j, dressed, span):
    """How far a dressed tube's pale side (a tendril's suckers, a neck's belly) faces the floor over `span` of its length."""
    pts, _, t, src = dressed
    at = (t >= span[0]) & (t <= span[1])
    cum = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
    mid = np.stack([np.interp(t[at] * cum[-1], cum, j[:, i]) for i in range(3)], 1)
    off = pts[at] - mid
    pale = tb.colour(src[at]).mean(1)
    return float(((pale - pale.mean()) * -off[:, 1] / np.maximum(np.linalg.norm(off, axis=1), 1e-9)).sum())


def _whole_head(at, pts, plain, t, src):
    """A dressed neck's points with its head put back in the shape Tripo made it: laid along a curved line a head is bent and its
    jaws drawn out (the author, 2026-12-20: "this looks weirdly stretched"), so the points past `at` of its length are the source's
    own, turned, sized and placed as one (the best fit to the neck laid at the eel's own girth, `plain`, just where the head
    begins), grown by `GROW` about that place and eased in over the join."""
    band = (t > at - JOIN[0]) & (t < at + JOIN[1])
    a, b = src[band], plain[band]
    ca, cb = a.mean(0), b.mean(0)
    u, s, vt = np.linalg.svd((b - cb).T @ (a - ca))
    turn = u @ vt  # (a mirrored neck's is a mirror: whichever fits)
    size = GROW * s.sum() / ((a - ca) ** 2).sum()
    whole = cb + size * (src - ca) @ turn.T
    w = np.clip((t - (at - JOIN[1])) / (2.0 * JOIN[1]), 0.0, 1.0)
    w = (w * w * (3.0 - 2.0 * w))[:, None]
    return pts * (1.0 - w) + whole * w, float(s.sum() / ((a - ca) ** 2).sum())


def _neck(tb, name, k):
    """A neck laid on its chain: the eel sized whole so its head begins where the chain's last bone does (the line it is laid along
    runs on past the chain's end: a head laid along a line is longer than the head itself), its girth swelling to the grown head's.
    Returns the laying for a turn about its line, the same at the eel's own girth, and each point's place along the chain from the
    tube's."""
    j = stalks.joints(name)
    cum = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
    whole = cum[-2] / (1.0 - HEAD)  # the laid line's length: the head's share of it past the last joint
    last = (j[-1] - j[-2]) / (cum[-1] - cum[-2])
    line = np.concatenate([j[:-1], [j[-2] + last * (whole - cum[-2])]])
    size = (whole + SINK['neck']) / tb.length  # (sized whole, along it as across it)
    at = 1.0 - HEAD

    def girth(u, fit):
        swell = np.clip((u - SLIM[1]) / (at - SLIM[1]), 0.0, 1.0)
        swell = swell * swell * (3.0 - 2.0 * swell)
        return size * tb.own_girth(u) * (SLIM[0] + (GROW * fit - SLIM[0]) * swell)

    def lay(turn, fit=1.0):
        return tb.dress(line, lambda u: girth(u, fit), sink=SINK['neck'], twist=turn, flip=stalks.MAW_SIDE[k] < 0, mouth=1.0 / (GROW * fit))  # (the tube's own end as at its own girth: each point the same way along it as in `plain`)

    def plain(turn):
        return tb.dress(line, lambda u: size * tb.own_girth(u), sink=SINK['neck'], twist=turn, flip=stalks.MAW_SIDE[k] < 0)[0]
    return lay, plain, at, whole / cum[-1]


def _dress(sk, name):
    """A chain dressed in its tube, the tube turned about its line (a search by 15 degrees) so its pale side faces the floor: a
    tendril's suckers where it lies planted, a neck's belly along its reared length (so its head is the right way up)."""
    kind = kind_of(name)
    tb = tube(kind)
    k = int(name[5:] if kind == 'tendril' else name[3:])
    j = stalks.joints(name)
    if kind == 'tendril':
        lay = lambda turn: tb.dress(j, lambda u: stalks.radius(name, u), sink=SINK[kind], twist=turn, flip=k % 2 == 1)  # noqa: E731
        span, along = (0.55, 0.95), 1.0
    else:
        lay, plain, at, along = _neck(tb, name, k)
        span = (0.5, 0.7)
    turn = max(np.arange(0.0, 360.0, 15.0), key=lambda a: _belly_down(tb, j, lay(a), span))
    pts, tris, t, src = lay(turn)
    if kind == 'neck':
        flat = plain(turn)
        fit = _whole_head(at, pts, flat, t, src)[1] * tb.length / (np.linalg.norm(np.diff(j, axis=0), axis=1).sum() * along + SINK[kind])
        pts = _whole_head(at, lay(turn, fit)[0], flat, t, src)[0]  # (the neck swollen to the head as fitted, not as laid)
    t = np.minimum(t * along, 1.0)  # (its place along the chain)
    return {'name': name, 'points': pts, 'tris': tris, 'src': src, 'W': _weights(sk, name, t), 't': t, 'kind': kind, 'turn': float(turn)}


def pieces(sk):
    """Every piece (made once): the eight tendrils, then the four necks."""
    if 'pieces' not in _CACHE:
        _CACHE['pieces'] = [_dress(sk, n) for n in stalks.EVERY]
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
        import mother_hydra_body as torso
        body = torso.closed()[0][::2]
        groups, pts = [np.full(len(body), BODY)], [body]
        for i, p in enumerate(pieces(sk)):
            pts.append(p['points'])
            groups.append(np.full(len(p['points']), i))
        _CACHE['tree'] = (cKDTree(np.concatenate(pts)), np.concatenate(groups))
    return _CACHE['tree']


def which(sk, points):
    """The piece each point lies nearest: its index in `pieces`, or `BODY`."""
    tree, groups = _tree(sk)
    return groups[tree.query(np.asarray(points, float).reshape(-1, 3))[1]]


def groups(sk, points, faces=None):
    """The piece each point of a mesh lies on (`faces`, any number of corners): each connected part (its points joined where they are
    one point: a seam's corners) told to the piece most of its points lie nearest. Without faces, each point's nearest (`which`)."""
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


def source(sk, points, group):
    """Points on the pieces (`group`: each an index in `pieces`), at rest, taken to their places on their piece's Tripo source (for its
    texture), and their place along it (`t`: 0 its root, 1 its end): each read off the nearest of its piece's triangles."""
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
            t[at[better]] = np.einsum('nk,nk->n', bary[better], np.asarray(p['t'])[corners])
    return src, t


def colour(sk, src, group):
    """The colour of each source point, read off its piece's own Tripo texture (0..1)."""
    out = np.zeros((len(src), 3))
    for kind in ('tendril', 'neck'):
        at = np.array([pieces(sk)[g]['kind'] == kind for g in group], bool) if len(group) else np.zeros(0, bool)
        if at.any():
            out[at] = tube(kind).colour(src[at])
    return out
