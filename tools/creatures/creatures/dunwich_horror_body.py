"""
The Dunwich Horror's body as generated, and its skin's weights (the sheet: docs/creature_models/dunwich_horror.md, "How it was made").
Tripo AI made the egg from the sheet's words (2026-12-12, the first of three generations, the sheet has the prompt and the tasks):
"shaped like a hen's egg", grey, "made o' sep'rit wrigglin' ropes pushed clost together", girdled with blue and purple bands, studded with
great bulging eyes, a few short clawed stubs under it, and on its upper slope a reddish half-formed face with red eyes, half grown over
by the ropes. It made that face twice, on either side (the prompt asked the body "symmetric"): the one kept looks ahead, the other is
painted over as ropes (dunwich_horror_paint.py), as the tale has one.

tripo_body.py brought it to build/dunwich_horror/body.npz unrigged; here it is turned so the kept face looks ahead (+z), made again on
voxels so it has no handles (its ropes are fused through each other), its stubs cut away level under the egg and the cut domed over, and
grown so the egg stands 6.65 m from its base at 2.35 m to its crown at 9.0 m (the capsule's: data/bodies.ts). The two dozen legs and
the twelve trunks are made in code (dunwich_horror_limbs.py) and laid in the same mesh, each a piece of its own, so the collapse spends
the budget on all of it at once.

Each point of the egg is weighted to the bones of the egg's height it lies at (the hips at its base, the belly, the waist, the chest, the
crown), the face's points to the face, its brow and its jaw; each point of a leg or a trunk to the bone or the two bones its ring lies on.
"""

from __future__ import annotations

import numpy as np

import tripo

import dunwich_horror_limbs as limbs

ID = 'dunwich_horror'
CUT = 0.125  # where the stubs are cut away, of the download's height
GROW = 7.6  # metres a unit of the download
BASE = 2.35  # where the egg's base rests (m)
DOME = 0.32  # how far its middle hangs below the base (m)
VOXEL = 0.003  # of the download's units: 2.3 cm grown
_BODY = []


def turned(p):
    """The download's points turned so its +x face looks ahead (+z)."""
    p = np.asarray(p, float)
    return np.stack([-p[..., 2], p[..., 1], p[..., 0]], -1)


def grown(p):
    q = turned(p)
    return np.stack([q[..., 0] * GROW, (q[..., 1] - CUT) * GROW + BASE, q[..., 2] * GROW], -1)


def made():
    """The download, turned and grown (its colour found where it lies: tripo.Body.colour), read once."""
    if not _BODY:
        body = tripo.Body(ID, 1.0)
        body.P = grown(body.P)
        _BODY.append(body)
    return _BODY[0]


def _closed(P, T, voxel):
    """Made again on voxels (Blender's remesh), its one great piece kept."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    from mesh_ops import _apply, _drop, _object
    obj = _object(P, T)
    m = obj.modifiers.new('voxels', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', voxel
    _apply(obj, m)
    _apply(obj, obj.modifiers.new('tri', 'TRIANGULATE'))
    P2 = np.array([v.co[:] for v in obj.data.vertices])
    T2 = np.array([p.vertices[:] for p in obj.data.polygons])
    _drop(obj)
    e = np.concatenate([T2[:, [0, 1]], T2[:, [1, 2]]])
    label = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P2), len(P2))), directed=False)[1]
    keep = label[T2[:, 0]] == np.bincount(label[T2[:, 0]]).argmax()
    used, local = np.unique(T2[keep], return_inverse=True)
    return P2[used], local.reshape(-1, 3)


def _cut(P, T, y):
    """The surface cut level at `y`, what lies under it taken away, each open rim closed by a dome of rings to its middle."""
    above = P[:, 1] >= y
    keep_t = above[T].all(1)
    # the triangles that cross: their points under the cut lifted to it (a level rim)
    cross = above[T].any(1) & ~keep_t
    P = P.copy()
    low = np.unique(T[cross][~above[T[cross]]])
    P[low, 1] = y
    T = T[keep_t | cross]
    used, local = np.unique(T, return_inverse=True)
    P, T = P[used], local.reshape(-1, 3)
    # the open rims
    edges = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    key = np.sort(edges, 1)
    uniq, count = np.unique(key, axis=0, return_counts=True)
    single = {tuple(e) for e in uniq[count == 1]}
    nxt = {}
    for a, b in edges:
        if (min(a, b), max(a, b)) in single:
            nxt[b] = a  # (walked against the faces' own way, so the cap faces out)
    pts, tris = list(P), list(T)
    seen = set()
    for start in list(nxt):
        if start in seen:
            continue
        loop, v = [], start
        while v not in seen and v in nxt:
            seen.add(v)
            loop.append(v)
            v = nxt[v]
        if len(loop) < 3:
            continue
        rim = P[loop]
        mid = rim.mean(0)
        size = float(np.sqrt(np.mean(np.sum((rim - mid) ** 2, 1))))
        rings = [loop]
        for f in (0.7, 0.4):
            ring = []
            for q in rim:
                p = mid + (q - mid) * f
                p[1] = y - DOME * min(1.0, size / 1.9) * (1.0 - f * f)
                ring.append(len(pts))
                pts.append(p)
            rings.append(ring)
        tip = mid.copy()
        tip[1] = y - DOME * min(1.0, size / 1.9)
        c = len(pts)
        pts.append(tip)
        for r0, r1 in zip(rings, rings[1:]):
            n = len(r0)
            for a in range(n):
                b = (a + 1) % n
                tris += [(r0[a], r0[b], r1[a]), (r0[b], r1[b], r1[a])]
        last = rings[-1]
        for a in range(len(last)):
            tris.append((last[a], last[(a + 1) % len(last)], c))
    pts, tris = np.array(pts), np.array(tris)
    cap = np.arange(len(tris)) >= len(T)
    n = np.cross(pts[tris[:, 1]] - pts[tris[:, 0]], pts[tris[:, 2]] - pts[tris[:, 0]])
    flip = cap & (n[:, 1] > 0.0)  # (the dome under it faces the ground)
    tris[flip] = tris[flip][:, ::-1]
    return pts, tris


def egg():
    """The egg's mesh, closed on voxels, cut level under it and domed (points, triangles), grown; read once."""
    if not hasattr(egg, 'kept'):
        body = tripo.Body(ID, 1.0)
        P, T = body.welded()
        P2, T2 = _closed(P, T, VOXEL)
        P2 = grown(P2)
        egg.kept = _cut(P2, T2, BASE)
    return egg.kept


def body():
    """The mesh build.py collapses: the egg, and the legs and the trunks laid in it as pieces of their own."""
    P, T = egg()
    pts, tris = [P], [T]
    at = len(P)
    for piece in limbs.pieces():
        pts.append(piece['points'])
        tris.append(piece['tris'] + at)
        at += len(piece['points'])
    return np.concatenate(pts), np.concatenate(tris)


# --- weights ---

CORE = ('hips', 'belly', 'waist', 'chest', 'crown')
FACE_BONES = ('face', 'brow', 'jaw')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def egg_weights(p, names, sk, face):
    """The egg's points over the core's bones by height (each eased into the next), the face's over its own."""
    w = np.zeros((len(p), len(names)))
    ys = [float(sk.head[sk.index(b)][1]) for b in CORE] + [9.2]
    for k, b in enumerate(CORE):
        mid = (ys[k] + ys[k + 1]) / 2
        span = (ys[k + 1] - ys[k]) * 0.75
        w[:, names.index(b)] = np.exp(-((p[:, 1] - mid) / span) ** 2)
    w[p[:, 1] < ys[0] + 0.3, names.index('hips')] += 2.0  # (its base is the hips' alone)
    w /= w.sum(1, keepdims=True)
    share = face.share(p)  # how much of each point is the face's
    jaw = face.jaw(p)
    brow = face.brow(p)
    w *= (1.0 - share)[:, None]
    w[:, names.index('face')] += share * (1.0 - jaw - brow)
    w[:, names.index('jaw')] += share * jaw
    w[:, names.index('brow')] += share * brow
    return w / w.sum(1, keepdims=True)


def limb_weights(names):
    """Every limb piece's points' weights, as their rings lie (one bone, or two shared at a joint), in body()'s order after the egg."""
    out = []
    for piece in limbs.pieces():
        w = np.zeros((len(piece['points']), len(names)))
        for i, owner in enumerate(piece['bones']):
            for bone, share in owner:
                w[i, names.index(bone)] += share
        out.append(w)
    return np.concatenate(out)


class Face:
    """The half face on the egg's upper front slope, as Tripo made it (found on the grown egg, 2026-12-12): its red eyes at about
    0.5 m either side of its middle at 7.8 m, under them a round lipless mouth at 7.4 m and no chin, its brow above 8.05 m; it spans
    about 3 m across ("yards an' yards acrost"). Each point's share of it, and of its jaw and its brow within it."""

    MIDDLE = np.array([0.0, 7.55, 0.0])  # (the egg's axis at the face's height)
    AHEAD = np.array([-0.05, 0.25, 1.0]) / np.linalg.norm([-0.05, 0.25, 1.0])

    def share(self, p):
        d = p - self.MIDDLE
        c = (d @ self.AHEAD) / np.maximum(np.linalg.norm(d, axis=1), 1e-9)
        return _smooth(0.66, 0.8, c) * _smooth(6.75, 7.0, p[:, 1])

    def jaw(self, p):
        """The mouth's lower lip and what hangs under it, down to where the chin is not."""
        return _smooth(7.36, 7.26, p[:, 1]) * _smooth(0.75, 0.55, np.abs(p[:, 0]))

    def brow(self, p):
        return _smooth(7.95, 8.15, p[:, 1])
