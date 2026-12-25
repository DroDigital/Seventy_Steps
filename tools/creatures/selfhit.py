"""
Nothing passes through its own body (docs/CREATURE_MODELS.md §12; the gate since 2026-12-03). Every frame of every clip is posed as the
game skins it (dual quaternions, MODELS.dual) and every point of the skin is measured against the skin of each part it is not jointed to:
a point deeper than DEPTH inside another part's skin is a fault (but for a touch too brief to see: hitsay.py, which judges and says
it). build.py records the result in the model's meta beside the digest of the bytes it was measured with, and fails;
tests/modelSelfHit.test.ts holds every shipped model to that record; check.py names each clip's worst frame and its parts.

Bones REACH joints apart or nearer (or kin) bend into each other at a joint: a crease is the skinning's, and a point is not measured
against the skin of its own bone's neighbours. Inside is told by the winding number of the skin it is measured against (the solid angle
its faces subtend, Jacobson et al. 2013), the openings left where the neighbours were taken away closed by a fan from each one's middle:
a hole, a seam welded shut or a sheet drawn both ways (the rags) does not mislead it. It is summed quickly in winding.py.

A morph a creature names as putting points away (`HIDES`, lod['hides']: Wilbur Whateley's feelers stowed under his buttoned coat) takes
the points it moves out of the measure on every frame it weighs half or more: what is not drawn passes through nothing.

The chains of one part a creature names soft (`SOFT_PARTS`: Wilbur Whateley's feelers, a beast's tentacles) are measured against each
other as any two parts are, but may press each other as deep as SOFT_DEPTH, as cloth gives (the author, 2026-12-12).

These are a man's metres. A colossus (COLOSSAL and taller) that asks for it (`OWN_MEASURE = True`) is brought down to a man's height before
he is measured: every limit is then as deep in him as it is in a man, and nothing else of the gate changes (2026-12-23, Cthulhu). On a
body of 40 m a finger's breadth is a five-hundredth of a thigh, and two heaps of flesh cannot lie together as near as that. (From 30 m
first; from 18 since 2026-12-24, Shub-Niggurath: ten men high, her hoof is as wide as a man is tall.)
"""

from __future__ import annotations

import copy
import hashlib
import os

import numpy as np

from rig import qmul, qrot
from winding import Knots

VERSION = 1
DEPTH = 0.025  # metres: skin may press into skin this deep (a hand laid on a thigh), no deeper; 1.5 cm until 2026-12-13 (the author: under a pixel at the default 640 x 360, 8 m off)
BURIED = 0.05  # metres under the ground: what passes into what down there nobody can see (a body coming up out of it, folded: 2026-12-23)
CLOTH_DEPTH = 0.04  # metres: a part may press cloth this deep (a thigh striding inside a robe's skirt pushes it out), 2026-12-05
SOFT_DEPTH = 0.04  # metres: the chains of one soft part (a creature's SOFT_PARTS: Wilbur Whateley's feelers) may press each other this deep, 2026-12-12
REACH = 2  # bones this many joints apart or nearer are neighbours at a joint
MARGIN = 0.08  # how far about a point the skin it may be inside is sought: more than DEPTH and the skin's longest edge
OWN = 0.1  # a bone that weighs this much on a point is one of its own
MAN = 1.75  # metres: the height the limits are meant for
COLOSSAL = 18.0  # metres: the least a body has that may be measured by its own
MANY = 1000  # points past which it is worth finding those that answer for others (winding.py spoken_for): the same answers, sooner
PAIRS, SLACK = 200_000, 1e-9  # how the pairs are sought and held (_near): neither changes what is measured


def _apart(sk):
    """How many joints apart each two bones are, kin counted as one."""
    n = len(sk.names)
    adj = [set() for _ in range(n)]
    for i, p in enumerate(sk.parent):
        if p >= 0:
            adj[i].add(p)
            adj[p].add(i)
    for name, kin in sk.kin.items():
        for k in kin:
            a, b = sk.index(name), sk.index(k)
            adj[a].add(b)
            adj[b].add(a)
    far = np.full((n, n), 99, int)
    for s in range(n):
        far[s, s], todo = 0, [s]
        while todo:
            nxt = []
            for a in todo:
                for b in adj[a]:
                    if far[s, b] > far[s, a] + 1:
                        far[s, b] = far[s, a] + 1
                        nxt.append(b)
            todo = nxt
    return far


class Body:
    """The skin welded, each point's own bones, which faces each point is measured against, and the closed skin's edges."""

    def __init__(self, sk, lod, parts):
        key = np.round(np.asarray(lod['pos'], float) / 1e-5).astype(np.int64)
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        inv = inv.reshape(-1)
        self.rest = np.asarray(lod['pos'], float)[first]
        self.head = np.asarray(sk.head, float)  # (each bone's joint: what its swell is about, scales.py)
        self.bi = np.asarray(lod['bi'])[first].astype(int)
        self.bw = np.asarray(lod['bw'], float)[first]
        self.part = np.asarray(lod['part'])[first].astype(int)
        self.morphs = [np.asarray(m, float)[first] for m in lod.get('morphs', [])]  # a soft body's (morphs.py), added before the skinning
        self.hide = [(m, np.linalg.norm(self.morphs[m], axis=1) > 1e-4) for m in lod.get('hides', [])]  # (morph, the points it puts away)
        self.gone = None  # the points put away on the frame measured (`hidden`)
        tris = inv[np.asarray(lod['tris'], int)]
        self.tris = tris[(tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])]
        self.parts = list(parts)
        n = len(self.rest)
        own = np.zeros((n, len(sk.names)), bool)
        for k in range(self.bi.shape[1]):
            m = self.bw[:, k] >= OWN
            own[np.nonzero(m)[0], self.bi[m, k]] = True
        self.bone = self.bi[np.arange(n), self.bw.argmax(1)]  # each point is measured as its heaviest bone's
        own[np.arange(n), self.bone] = True
        face_own = own[self.tris[:, 0]] | own[self.tris[:, 1]] | own[self.tris[:, 2]]
        self.far = ((_apart(sk) <= REACH).astype(np.float32) @ face_own.T.astype(np.float32)) == 0  # (bones, faces): what a bone's points are measured against
        self.knots = Knots(self.tris, self.rest, self.far, {int(b): _rims(self.tris[self.far[b]]) for b in np.unique(self.bone)})


def _rims(tris):
    """The open rims of a skin cut from the whole (where a joint's neighbours were taken away, and the skin's own holes): each a run of
    edges in the faces' own turn, to be closed by a fan from its middle so the winding number about a point near a cut is whole."""
    half = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]])
    seen = {(int(a), int(b)) for a, b in half}
    edges = np.array([(a, b) for a, b in seen if (b, a) not in seen], int).reshape(-1, 2)
    if not len(edges):
        return []
    root = {int(v): int(v) for v in edges.ravel()}

    def find(v):
        while root[v] != v:
            root[v] = root[root[v]]
            v = root[v]
        return v
    for a, b in edges:
        root[find(int(a))] = find(int(b))
    group = np.array([find(int(a)) for a in edges[:, 0]])
    return [edges[group == g] for g in np.unique(group)]


def dual_quats(sk, rot, pos):
    """Each bone's dual quaternion for a frame: its turn and (half) its translation, as the game's skin texels carry them."""
    wq, wp = sk.world({n: rot[j] for j, n in enumerate(sk.names)}, {n: pos[j] for j, n in enumerate(sk.names)})
    q = np.array(wq, float)
    t = np.array(wp, float) - np.array([qrot(q[i], sk.head[i]) for i in range(len(q))])
    d = 0.5 * np.array([qmul(np.append(t[i], 0.0), q[i]) for i in range(len(q))])
    return q, d


def more_of(c):
    """What a baked clip carries past its turns and offsets, as the measure's tuples take it: its morph weights, and its bones' swells
    (scales.py) after them, (F, 0) weights for a body with none; nothing for a clip with neither (its digest as it was)."""
    if c.get('scale') is None:
        return [c['morph']] if 'morph' in c else []
    return [c['morph'] if 'morph' in c else np.zeros((len(c['rot']), 0)), c['scale']]


def skin(body, q, d, morph=None, scale=None):
    """The points as the shader poses them: their morphs added, their bones' swells laid on (scales.py), then their bones' dual
    quaternions blended, each turned to the first's side."""
    qi, di = q[body.bi], d[body.bi]
    sign = np.where(np.einsum('nki,ni->nk', qi, qi[:, 0]) < 0, -1.0, 1.0)
    w = body.bw * sign
    r = np.einsum('nk,nki->ni', w, qi)
    dd = np.einsum('nk,nki->ni', w, di)
    norm = np.linalg.norm(r, axis=1, keepdims=True)
    r, dd = r / norm, dd / norm
    u, s = r[:, :3], r[:, 3:]
    x = body.rest
    for m, w in zip(getattr(body, 'morphs', ()), () if morph is None else morph):  # (a soft body's surface; a form's ribbons have none)
        x = x + w * m
    if scale is not None:
        import scales
        x = scales.pre(x, body.bi, body.bw, body.head, scale)
    turned = x + 2 * np.cross(u, np.cross(u, x) + s * x)
    return turned + 2 * (s * dd[:, :3] - dd[:, 3:] * u + np.cross(u, dd[:, :3]))


def hidden(body, weights):
    """The points put away on a frame (its morphs' `weights`), or None for none."""
    if not body.hide or weights is None:
        return None
    gone = np.zeros(len(body.rest), bool)
    for m, mask in body.hide:
        if float(np.asarray(weights).ravel()[m]) >= 0.5:
            gone |= mask
    return gone if gone.any() else None


def _closest(p, a, b, c):
    """The nearest point of each triangle to each point (Ericson's regions: a corner, an edge, the face)."""
    def dot(u, v):
        return np.einsum('ij,ij->i', u, v)
    ab, ac = b - a, c - a
    d1, d2 = dot(ab, p - a), dot(ac, p - a)
    d3, d4 = dot(ab, p - b), dot(ac, p - b)
    d5, d6 = dot(ab, p - c), dot(ac, p - c)
    vc, vb, va = d1 * d4 - d3 * d2, d5 * d2 - d1 * d6, d3 * d6 - d5 * d4
    with np.errstate(divide='ignore', invalid='ignore'):
        t_ab, t_ac = d1 / (d1 - d3), d2 / (d2 - d6)
        t_bc = (d4 - d3) / ((d4 - d3) + (d5 - d6))
        den = 1.0 / (va + vb + vc)
    code = np.select([(d1 <= 0) & (d2 <= 0), (d3 >= 0) & (d4 <= d3), (vc <= 0) & (d1 >= 0) & (d3 <= 0), (d6 >= 0) & (d5 <= d6),
                      (vb <= 0) & (d2 >= 0) & (d6 <= 0), (va <= 0) & (d4 - d3 >= 0) & (d5 - d6 >= 0)], [1, 2, 4, 3, 5, 6], 0)
    v, w = np.nan_to_num(vb * den)[:, None], np.nan_to_num(vc * den)[:, None]
    q = a + ab * v + ac * w
    for k, at in ((1, a), (2, b), (3, c)):
        q = np.where((code == k)[:, None], at, q)
    for k, s, e, t in ((4, a, b, t_ab), (5, a, c, t_ac), (6, b, c, t_bc)):
        q = np.where((code == k)[:, None], s + (e - s) * np.nan_to_num(t)[:, None], q)
    return q


def _near(body, p, tri):
    """Each point's nearest face of the skin it is measured against, where that is within MARGIN: (points, faces, how far), by point.
    A face nearer a point than MARGIN has its middle within MARGIN and its own reach of it, and one whose nearest corner of all could not
    come nearer than another's middle is not measured. The pairs are measured PAIRS at a time."""
    cen = tri.mean(1)
    rad = np.linalg.norm(tri - cen[:, None], axis=2).max(1)
    at = p
    if body.gone is not None:  # (what is not there is put out of the way of the search, each point by itself)
        at = np.where(body.gone[:, None], 1e4 + 10.0 * np.arange(len(p))[:, None], p)
    vi, fi = body.knots.near(at, body.bone, cen, rad, MARGIN + SLACK)
    mid = np.linalg.norm(p[vi] - cen[fi], axis=1)
    keep = mid <= MARGIN + rad[fi] + SLACK
    if body.gone is not None:  # (what a morph has put away is neither measured nor measured against)
        keep &= ~body.gone[vi] & ~body.gone[body.tris[fi]].any(1)
    vi, fi, mid = vi[keep], fi[keep], mid[keep]
    most = np.full(len(p), np.inf)  # no further than the nearest middle
    np.minimum.at(most, vi, mid)
    keep = mid - rad[fi] <= most[vi] + SLACK
    vi, fi = vi[keep], fi[keep]
    order = np.lexsort((fi, vi))
    vi, fi = vi[order], fi[order]
    starts = np.r_[np.nonzero(np.r_[True, vi[1:] != vi[:-1]])[0], len(vi)] if len(vi) else np.zeros(1, int)  # where each point's faces begin
    out, a = [], 0
    while a < len(starts) - 1:
        b = max(a + 1, int(np.searchsorted(starts, starts[a] + PAIRS, 'right')) - 1)  # whole points, PAIRS pairs or so
        v, f = vi[starts[a]:starts[b]], fi[starts[a]:starts[b]]
        dist = np.linalg.norm(p[v] - _closest(p[v], tri[f, 0], tri[f, 1], tri[f, 2]), axis=1)
        o = np.lexsort((f, dist, v))
        first = o[np.r_[True, v[o][1:] != v[o][:-1]]]  # each point's nearest face (of two as near, the first)
        out.append((v[first], f[first], dist[first]))
        a = b
    vi, fi, dist = (np.concatenate([g[k] for g in out]) for k in (0, 1, 2)) if out else (vi, fi, np.zeros(0))
    return vi[dist <= MARGIN], fi[dist <= MARGIN], dist[dist <= MARGIN]


def depths(body, p):
    """How deep each point lies inside the skin of a part it is not jointed to (0 outside), and that part's index (-1 none)."""
    if not len(body.tris):  # a body with no skin (the bodiless' layers): nothing to pass into
        return np.zeros(len(p)), np.full(len(p), -1)
    tri = p[body.tris]
    out, inside = np.zeros(len(p)), np.full(len(p), -1)
    vi, fi, dist = _near(body, p, tri)
    if not len(vi):
        return out, inside
    asked, says = body.knots.spoken_for(p, vi, body.bone[vi], dist, _closest) if len(vi) > MANY else (slice(None), slice(None))  # (most are answered for by one beside them)
    deep = body.knots.inside(p, body.tris, vi[asked], body.bone[vi[asked]], None if body.gone is None else body.gone[body.tris].any(1))[says]
    out[vi[deep]] = dist[deep]
    inside[vi[deep]] = body.part[body.tris[fi[deep], 0]]
    return out, inside


UNSEEN = 0.12  # a point whose bones are drawn at less than this of their size is not seen, and touches nothing


def unseen(body, scale):
    """The points drawn as next to nothing on a frame (its bones' `scale`s), or None for none (2026-12-24: a body not yet come, or a hand not yet
    out of its sleeve, is a heap of points in one place, each of them near every face; to measure those took a quarter of an hour a clip)."""
    if scale is None:
        return None
    size = np.asarray(scale, float).max(1)[np.asarray(body.bi, int)]
    gone = (size * body.bw).sum(1) < UNSEEN * np.maximum(body.bw.sum(1), 1e-9)
    return gone if gone.any() else None


def frame_pairs(body, p):
    """The parts that pass into each other in one pose: {(part, part) in order of name: the deepest a point of one lies in the other}."""
    d, into = depths(body, p)
    hit = np.nonzero((d > 0) & (np.asarray(p)[:, 1] > -BURIED))[0]
    out = {}
    for i in hit:
        key = tuple(sorted((body.parts[body.part[i]], body.parts[into[i]])))
        out[key] = max(out.get(key, 0.0), float(d[i]))
    return out


def limit(key, cloth=(), soft=()):
    """How deep the two parts of `key` may lie in each other: cloth gives (CLOTH_DEPTH), the chains of one soft part give each other
    (SOFT_DEPTH), skin on skin does not (DEPTH)."""
    if key[0] in cloth or key[1] in cloth:
        return CLOTH_DEPTH
    return SOFT_DEPTH if key[0] == key[1] and key[0] in soft else DEPTH


def clip_pairs(body, sk, clip, cloth=(), soft=()):
    """One clip (name, rot, pos[, morph weights]): {(part, part): [the deepest, its frame, the frames past its limit]}."""
    name, rot, pos, *more = clip
    pairs = {}
    for f in range(len(rot)):
        put_away, small = hidden(body, more[0][f] if more else None), unseen(body, more[1][f] if len(more) > 1 else None)
        body.gone = small if put_away is None else put_away if small is None else put_away | small
        if body.gone is not None and body.gone.all():
            continue
        for key, deep in frame_pairs(body, skin(body, *dual_quats(sk, rot[f], pos[f]), more[0][f] if more else None, more[1][f] if len(more) > 1 else None)).items():
            r = pairs.setdefault(key, [0.0, 0, 0])
            r[2] += deep > limit(key, cloth, soft)
            if deep > r[0]:
                r[0], r[1] = deep, f
    return pairs


def firm(mod, lod):
    """The skin that is measured. A body that is nearly all loose cloth (a creature's `LOOSE_LEFT`: Hastur, a robe with nobody in it)
    leaves its `LOOSE_PARTS` out: what passes into those is never a fault (build.py), nor they into it, and to look for it takes hours. They
    are left out points and all (2026-12-24), so a curtain made again does not have the rest measured again."""
    if not getattr(mod, 'LOOSE_LEFT', False):
        return lod
    loose = [i for i, p in enumerate(mod.PARTS) if p in mod.LOOSE_PARTS]
    part, tris = np.asarray(lod['part']), np.asarray(lod['tris'])
    held = ~np.isin(part, loose)
    to = np.cumsum(held) - 1
    each = {k: np.asarray(v)[held] for k, v in lod.items() if k != 'tris' and isinstance(v, np.ndarray) and len(v) == len(part)}
    return {**lod, **each, 'tris': to[tris[held[tris].all(1)]], 'morphs': [np.asarray(m)[held] for m in lod.get('morphs', [])]}


def measure(sk, lod, parts, clips, log=None, cloth=(), keep=None, jobs=None, soft=()):
    """Every frame of every clip: {clip: {(part, part): [the deepest, its frame, the frames past its limit]}}, the clips shared out
    across the cores (hitpool.py; `jobs` 1: here, one after another), `keep(name, pairs)` told of each clip as it is done."""
    import hitpool
    return hitpool.run(sk, lod, parts, clips, log, cloth, keep, jobs, soft)


def own_measure(mod):
    """How many of a creature's metres go to one of the gate's: 1, but for a colossus that asks for its own."""
    if not getattr(mod, 'OWN_MEASURE', False):
        return 1.0
    assert mod.HEIGHT >= COLOSSAL, f'{mod.ID}: OWN_MEASURE is for a body of {COLOSSAL:.0f} m or more'
    return mod.HEIGHT / MAN


def brought_down(sk, lod, clips, own):
    """The body and its clips, `own` times smaller."""
    small = copy.copy(sk)
    small.head = [np.asarray(h, float) / own for h in sk.head]
    lod = {**lod, 'pos': np.asarray(lod['pos'], float) / own, 'morphs': [np.asarray(m, float) / own for m in lod.get('morphs', [])]}
    return small, lod, [(name, rot, np.asarray(pos, float) / own, *more) for name, rot, pos, *more in clips]


def measure_kept(work, sk, lod, parts, clips, log=None, cloth=(), others=False, soft=(), own=1.0):
    """measure(), kept in the creature's work folder per clip (clipcache.py): under a digest of the body and the measure's numbers, and
    each clip's own frames, so a build that changes only the paint measures nothing again and one that changes one clip measures that one;
    each clip is kept as soon as it is measured, so a build that is stopped takes up where it was. With `others` the clips kept that are
    not among `clips` stay kept (build.py --only: a few clips measured, the rest left for the build). `own`: own_measure's."""
    import clipcache
    if not len(lod['tris']):  # (every part of it loose: there is nothing that could be passed into, Yog-Sothoth's globes)
        return {c[0]: {} for c in clips}
    if own != 1.0:
        sk, lod, clips = brought_down(sk, lod, clips, own)
    h = hashlib.sha256(repr((VERSION, DEPTH, REACH, MARGIN, OWN, list(parts), sk.names, sk.parent, sorted((k, sorted(v)) for k, v in sk.kin.items()))
                            + (((tuple(sorted(cloth)), CLOTH_DEPTH),) if cloth else ())
                            + ((('soft', tuple(sorted(soft)), SOFT_DEPTH),) if soft else ())).encode())  # (a body with no cloth, or nothing soft, keeps the digest it had)
    for a in [np.asarray(sk.head, float)] + [np.ascontiguousarray(lod[k]) for k in ('pos', 'bi', 'bw', 'tris', 'part')] + [np.ascontiguousarray(m) for m in lod.get('morphs', [])]:
        h.update(a.tobytes())
    if lod.get('hides'):  # (a body that hides nothing keeps the digest it had)
        h.update(repr(list(lod['hides'])).encode())
    own = lambda c: c[0].encode() + np.ascontiguousarray(c[1]).tobytes() + np.ascontiguousarray(c[2]).tobytes() + b''.join(np.ascontiguousarray(m).tobytes() for m in c[3:])
    return clipcache.kept(os.path.join(work, 'selfhit.json'), h, clips, lambda c: c[0], own, lambda todo, keep: measure(sk, lod, parts, todo, log, cloth, keep, soft=soft), each=True, others=others)


def inside(sk, lod, parts, rot, pos, morph=None, scale=None, *, body=None):
    """For a picture of one frame: the points (welded, posed) that lie inside another part past DEPTH."""
    if body is None:
        body = Body(sk, lod, parts)
    body.gone = hidden(body, morph)
    p = skin(body, *dual_quats(sk, rot, pos), morph, scale)
    return p[depths(body, p)[0] > DEPTH]
