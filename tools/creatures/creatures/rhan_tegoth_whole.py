"""
Rhan-Tegoth's pieces joined (docs/creature_models/rhan_tegoth.md, Phase 18b): the globe of his torso with the head sunk in it and the gills
beside it, three eyes in their folds, six limbs, eight locks, the hide he feeds on and the fur, every piece a shell of its own and already
brought down to its share of the triangles, handed to build.py whole. Beside them the same pieces at a working density: with the bones each
point rides, for the skin's weights; and with the colour each was generated with, for the page.

What is laid more than once (a limb, a lock, a fold of gill, a filament) is one piece on the page too: `twins` says which triangle each
is a copy of, so that a page of 1024 has room for the hide of his face. For the farther levels of detail `lighter` thins the fur, a strand at a
time and each left thicker, and brings only the rest of him down. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import rhan_tegoth_fur as fur
import rhan_tegoth_limbs as limbs
import rhan_tegoth_pieces as pieces
import rhan_tegoth_rig as rig_
from rhan_tegoth_pieces import smooth

GLOBE_TRIS, HEAD_TRIS, FOLD_TRIS = 1900, 1750, 130
FACE_WIDE, PROB_WIDE = 1.55, 1.7  # how much larger the face about the eyes, and the proboscis, are drawn while the head is brought down
KEPT = {'globe': 24000, 'head': 30000, 'fold': 3000, 'shaft': 5000, 'claw': 5000, 'lock': 2500, 'hide': 5000}
FAR_FUR = {1: (0.52, 1.35), 2: (0.24, 1.9)}  # the farther levels: what share of the fur each keeps, and how much thicker
SHAPE = 'v1'


# -- what carries each piece --------------------------------------------------------------------------------------------------------------


def globe_shares(p):
    """What carries the hide of the torso, by where it stands: the haunches low behind, the breast high before, the middle between."""
    u = (np.asarray(p, float) - rig_.MIDDLE) / rig_.GLOBE
    breast = smooth(0.05, 0.85, 0.72 * u[:, 1] + 0.70 * u[:, 2])
    low = smooth(0.05, 0.90, -0.78 * u[:, 1] - 0.62 * u[:, 2])
    return {'root': 1.0 - breast - low, 'breast': breast, 'low': low}


def prob_at(p):
    """How far down the proboscis points of the head as generated are (under 0: not on it yet), and how far off its middle."""
    a, b = pieces.PROB_ROOT, pieces.PROB_END
    d = b - a
    v = np.asarray(p, float) - a
    t = v @ d / (d @ d)
    return t, np.linalg.norm(v - t[:, None] * d, axis=1)


def head_shares(p):
    """What carries the head as generated: the skull, the proboscis's five joints, the great fold of each side."""
    p = np.asarray(p, float)
    t, off = prob_at(p)
    on = smooth(0.175, 0.125, off) * smooth(-0.08, 0.10, t)
    x = np.clip(t, 0.0, 1.0) * rig_.PROB
    out, left = {}, on.copy()
    for i in range(rig_.PROB):
        over = smooth(i + 1 - 0.40, i + 1 + 0.40, x) if i < rig_.PROB - 1 else np.zeros(len(x))
        out[f'prob{i}'] = left * (1.0 - over)
        left = left * over
    for s in 'LR':
        side = p[:, 0] * (1.0 if s == 'L' else -1.0)
        out['gill0' + s] = smooth(pieces.FOLD_X - 0.01, pieces.FOLD_X + 0.10, side) * smooth(pieces.FOLD_TOP + 0.04, pieces.FOLD_TOP - 0.06, p[:, 1])
    out['head'] = np.clip(1.0 - sum(out.values()), 0.0, 1.0)
    return out


def fold_shares(i, s, p):
    """A fold laid on the breast: held where it is cut, swinging at its edge."""
    out = smooth(pieces.FOLD_X + 0.005, pieces.FOLD_X + 0.10, np.asarray(p, float)[:, 0])
    return {f'gill{i}{s}': out, 'breast': 1.0 - out}


# -- the shells ----------------------------------------------------------------------------------------------------------------------------


def _low():
    """The globe, the head and a fold brought down, in their own frames."""
    def make():
        import gug_reduce
        import mesh_ops
        out = {}
        P, T = mesh_ops.decimate(*pieces.globe(), 30000)
        out['globeP'], out['globeT'] = gug_reduce.collapsed(P, T, GLOBE_TRIS)
        P, T = mesh_ops.decimate(*pieces.head(), 60000)
        t, off = prob_at(P)
        prob = smooth(0.17, 0.12, off) * smooth(0.02, 0.20, t)
        near = np.min([np.linalg.norm(P - np.asarray(at), axis=1) / r for at, r in pieces.EYES], 0)
        larger = [(pieces.PROB_ROOT, PROB_WIDE, prob), (np.array([0.0, 0.62, 0.05]), FACE_WIDE, smooth(2.1, 1.35, near) * (1.0 - prob))]
        out['headP'], out['headT'] = gug_reduce.collapsed(P, T, HEAD_TRIS, larger)
        P, T = mesh_ops.decimate(*pieces.fold(), 12000)
        out['foldP'], out['foldT'] = gug_reduce.collapsed(P, T, FOLD_TRIS)
        return out
    key = (GLOBE_TRIS, HEAD_TRIS, FOLD_TRIS, FACE_WIDE, PROB_WIDE, pieces.EYES, pieces.SOCKET, pieces.FOLD_X, pieces.FOLD_TOP, SHAPE)
    d = pieces.kept('low', key, make)
    return {k: (np.asarray(v, int) if k[-1] == 'T' else v) for k, v in d.items()}


@lru_cache(maxsize=1)
def meshes():
    """Every shell where it stands: [(name, points, triangles, what it is a copy of)]; the fur last."""
    d = _low()
    out = [('globe', pieces.globe_place(d['globeP']), d['globeT'], 'globe'), ('head', pieces.head_place(d['headP']), d['headT'], 'head')]
    for i, n in enumerate(rig_.EYES):
        p, t = pieces.eye(i)
        out.append((n, pieces.head_place(p), t, 'eye'))
    for i in (1, 2):
        for s in 'LR':
            out.append((f'fold{i}{s}', pieces.gill_place(i, s, d['foldP']), d['foldT'] if s == 'L' else d['foldT'][:, ::-1], 'fold'))
    return out + limbs.meshes() + fur.meshes()


def _joined(shells):
    n = np.cumsum([0] + [len(p) for _, p, _, _ in shells])
    return np.concatenate([p for _, p, _, _ in shells]), np.concatenate([np.asarray(t, int) + k for (_, _, t, _), k in zip(shells, n)]), n


@lru_cache(maxsize=1)
def body():
    """The mesh build.py takes: the shells joined, their points set so that its smoothing gives them back as they are."""
    import hypnos_body
    P, T, _ = _joined(meshes())
    return hypnos_body.sharpened(P, T), T


def _told(points, tris):
    """Each point of a mesh as the shells have it: (its number among all their points), and each triangle's shell."""
    from scipy.spatial import cKDTree
    P, _, n = _joined(meshes())
    at = cKDTree(P).query(points)[1]
    of = np.searchsorted(n, at, side='right') - 1
    votes = of[tris]
    return at, np.where(votes[:, 1] == votes[:, 2], votes[:, 1], votes[:, 0])


def twins(points, tris):
    """For each triangle, the one whose place on the page it takes (itself, if it has its own), and which of its corners each corner is."""
    shells = meshes()
    _, _, n = _joined(shells)
    at, of = _told(points, tris)
    first, copy = {}, np.zeros(len(shells), int)
    for k, (_, _, _, kin) in enumerate(shells):
        copy[k] = first.setdefault(kin, k)
    local = at[tris] - n[of][:, None]  # (each corner by its number in its own shell)
    seen = {(int(of[t]), tuple(sorted(local[t]))): t for t in range(len(tris)) if copy[of[t]] == of[t]}
    which, corner = np.arange(len(tris)), np.tile(np.arange(3), (len(tris), 1))
    for t in range(len(tris)):
        if copy[of[t]] == of[t]:
            continue
        m = seen[int(copy[of[t]]), tuple(sorted(local[t]))]
        which[t] = m
        corner[t] = [int(np.flatnonzero(local[m] == c)[0]) for c in local[t]]
    return which, corner


def lighter(level, points, tris, corner_uv, target):
    """A farther level of detail: the fur thinned and thickened, all the rest of him collapsed to what is left of the triangles."""
    import mesh_ops
    share, wide = FAR_FUR[level]
    shells = meshes()
    _, of = _told(points, tris)
    is_fur = np.array([s[0].startswith('fur') for s in shells])[of]
    kept = fur.meshes(share, wide, straight=True)
    P, T, _ = _joined(kept)
    page = {}
    for t in np.flatnonzero(is_fur):  # (a strand's corners by their ring, from its root, and the way round: the straight ones' page)
        page.setdefault(shells[of[t]][3], []).append(t)
    uv = []
    for name, p, t, kin in kept:
        uv.append(mesh_ops.uvs_by_chart(*_one(kin, shells, corner_uv, points, tris, of), *_as_first(kin, shells, t)))
    keep = np.flatnonzero(~is_fur)
    used, local = np.unique(tris[keep], return_inverse=True)
    q, s, quv = mesh_ops.lighter(points[used], local.reshape(-1, 3), corner_uv[keep], target - len(T), False, False)
    return np.concatenate([q, P]), np.concatenate([s, T + len(q)]), np.concatenate([quv, np.concatenate(uv)])


_ONE = {}


def _one(kin, shells, corner_uv, points, tris, of):
    """The first shell of a kind as the page has it: its points, triangles and their corners' places."""
    if kin not in _ONE:
        k = next(i for i, s in enumerate(shells) if s[3] == kin)
        on = np.flatnonzero(of == k)
        used, local = np.unique(tris[on], return_inverse=True)
        _ONE[kin] = (points[used], local.reshape(-1, 3), corner_uv[on])
    return _ONE[kin]


def _as_first(kin, shells, t):
    k = next(i for i, s in enumerate(shells) if s[3] == kin)
    return shells[k][1], np.asarray(t, int)


# -- what the skin and the page are read from ----------------------------------------------------------------------------------------------


def _pick(n, most, seed=5):
    return np.arange(n) if n <= most else np.sort(np.random.default_rng(seed).choice(n, most, replace=False))


def _table(names, shares, n):
    out = np.zeros((n, len(names)), np.float32)
    for bone, share in shares.items():
        out[:, names.index(bone)] += share
    return out


@lru_cache(maxsize=1)
def cloud():
    """The generated points of every shell but the fur where they stand: {shell: (points, normals, colours, places as generated, shares)}."""
    out = {}
    P, N, C = pieces.piece('rhan_tegoth')[:3]
    u = (P - pieces.ORB) / pieces.ORB_HALF
    r = np.linalg.norm(u, axis=1)
    under = (r > 0.86) & (r < 1.10) & (P[:, 1] < pieces.TURNED[1])
    over = (r > 0.86) & (r < 1.10) & (P[:, 1] < 2.0 * pieces.ORB[1] - pieces.TURNED[0])  # (its underside again, turned over, where its head stood)
    turned, tn = P[over] * [1.0, -1.0, 1.0] + [0.0, 2.0 * pieces.ORB[1], 0.0], N[over] * [1.0, -1.0, 1.0]
    raw, n = np.concatenate([P[under], turned]), np.concatenate([N[under], tn])
    p, n = pieces.globe_place(raw, n)
    out['globe'] = (p, n, np.concatenate([C[under], C[over]]), raw, globe_shares(p))
    P, N, C = pieces.piece('rhan_head')[:3]
    p, n = pieces.head_place(P, N)
    out['head'] = (p, n, C, P, head_shares(P))
    for i, name in enumerate(rig_.EYES):
        at, r = pieces.EYES[i]
        ball = np.linalg.norm(P - np.asarray(at), axis=1) < 1.05 * r
        q, _ = pieces.eye(i)
        raw = np.concatenate([P[ball], q])
        m = (raw - np.asarray(at)) / r
        p, n = pieces.head_place(raw, m)
        out[name] = (p, n, np.concatenate([C[ball], np.full((len(q), 3), 0.5)]), raw, {name: np.ones(len(raw))})
    on = (P[:, 0] > pieces.FOLD_X) & (P[:, 1] < pieces.FOLD_TOP)
    for i in (1, 2):
        for s in 'LR':
            p, n = pieces.gill_place(i, s, P[on], N[on])
            out[f'fold{i}{s}'] = (p, n, C[on], P[on], fold_shares(i, s, P[on]))
    out.update(limbs.clouds())
    return out


@lru_cache(maxsize=1)
def dense(names):
    """Points of every shell with what carries them: (points, weights, which shell each is of, the shells' names)."""
    pts, w, which = [], [], []
    shells = meshes()
    called = [s[0] for s in shells]
    for name, (p, _, _, _, shares) in cloud().items():
        i = _pick(len(p), KEPT.get(name.rstrip('0123456789LRfmh') or name, 3000))
        pts.append(p[i])
        w.append(_table(names, {b: np.asarray(v)[i] for b, v in shares.items()}, len(i)))
        which.append(np.full(len(i), called.index(name)))
    strands = {f'fur{row[3]}': row for row in fur.strands()}
    laid = {name: p for name, p, _, _ in shells if name in strands}
    at = fur.places(laid)
    for name, p in laid.items():
        _, _, _, _, on, _ = strands[name]
        root = np.tile(strands[name][0][0], (len(p), 1))
        t = smooth(0.15, 1.0, at[name])
        if on == 'head':
            shares = {'head': 1.0 - t, 'furH': t}
        else:
            own = globe_shares(root)
            shares = {b: v * (1.0 - t) for b, v in own.items()}
            shares.update({f: own[b] * t for f, b in (('furT', 'breast'), ('furM', 'root'), ('furB', 'low'))})
        pts.append(p)
        w.append(_table(names, shares, len(p)))
        which.append(np.full(len(p), called.index(name)))
    return np.concatenate(pts), np.concatenate(w), np.concatenate(which), called
