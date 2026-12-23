"""
Hastur's pieces joined (docs/creature_models/hastur.md, Phase 18c): the mantle, its tatters, the sleeves, the hands, the dark in the hood and the face in
that, the clasp, and what is within; every piece a shell of its own, handed to build.py whole. Beside each shell its points at a working density with
the bones that carry them, for the skin's weights, and the colours they were generated with, for the page. What is laid more than once (a
tatter, a sleeve, a hand) is one piece on the page too: `twins`. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import hastur_cloth as cloth
import hastur_cut as cut
import hastur_rig as rig_
import hastur_robe as robe
import hastur_strips as strips
from hastur_cut import smooth, unit

ROBE_TRIS, HAND_TRIS, SLEEVE_TRIS, FACE_TRIS, DARK_TRIS, SIGN_TRIS = 7000, 1250, 520, 1500, 260, 150
FAR = {1: {'s': 15, 't': 6, 'in': 7, 'light': 5}, 2: {'s': 8, 't': 3, 'in': 4, 'light': 3}}  # the farther levels' rows down each tatter
FAR_TRIS = {1: {'dark': 200, 'face': 560, 'sign': 60, 'hand': 380, 'sleeve': 300}, 2: {'dark': 110, 'face': 240, 'sign': 30, 'hand': 100, 'sleeve': 110}}  # (the robe has the rest)
KEPT = 26000  # the most points of a shell the weights are read from
SLEEVE_LONG, MOUTH = 3.52, (0.235, 0.52)  # metres from the shoulder to the lip; how far out the sleeve stands at its head and at its mouth
FACE_K, FACE_Z = np.array([0.86, 1.04, 0.60]), -0.06  # the face's size; what of it lies behind this, one high, is left off
SHAPE = 'v5'


# -- the mantle ------------------------------------------------------------------------------------------------------------------------------


def _column_shares(p, seam):
    """What carries the mantle's cloth under the collar: the two columns it is between (one alone at the seam), and the bone beside it on each."""
    joints, _ = rig_.rest_joints('c')
    ys, mid = rig_._crest()[:2]
    a = np.arctan2(p[:, 0], p[:, 2] - np.interp(p[:, 1], ys, mid))
    a = np.where(seam > 0, np.maximum(a, 1e-3), np.where(seam < 0, np.minimum(a, -1e-3), a))
    a = np.degrees(a) % 360.0
    k = (a - 15.0) / 30.0
    i = np.floor(k).astype(int)
    t = smooth(0.0, 1.0, k - i)
    first, second = i % 12, (i + 1) % 12
    cut_ = (i < 0) | (i >= 11)  # (over the seam: on one side of it or the other)
    split = cut_ & (p[:, 1] < robe.CLASP * robe.K + 0.05)
    first = np.where(split, np.where(a < 180.0, 0, 11), first)
    second = np.where(split, first, second)
    lengths = rig_.COLUMN_BONES
    l = np.concatenate([[0.0], np.cumsum(lengths)])
    out = {}
    for which, share in ((first, 1.0 - t), (second, t)):
        J = joints[which]
        best, s = np.full(len(p), np.inf), np.zeros(len(p))
        for b in range(4):
            u, v = J[:, b], J[:, b + 1]
            d = v - u
            x = np.clip(np.einsum('ij,ij->i', p - u, d) / np.einsum('ij,ij->i', d, d), 0.0, 1.0)
            off = np.linalg.norm(p - u - x[:, None] * d, axis=1)
            near = off < best
            best, s = np.where(near, off, best), np.where(near, l[b] + x * lengths[b], s)
        for i in range(12):
            on = which == i
            if on.any():
                for n, w in strips.shares('c', i, s, lengths).items():
                    out[n] = out.get(n, 0.0) + np.where(on, w * share, 0.0)
    return out


def hood_shares(p):
    """What carries the hood's cloth, by where it is: the hood, and its peak, brow, nape and cheeks for what they give."""
    out = {}
    for n, at in rig_.HOODS.items():
        size = {'peak': 0.62, 'brow': 0.55, 'nape': 0.60}.get(n, 0.55)
        out[n] = 0.85 * smooth(size, 0.08, np.linalg.norm(p - np.asarray(at), axis=1))
    total = np.maximum(sum(out.values()) / 0.85, 1.0)
    out = {n: v / total for n, v in out.items()}
    out['hood'] = 1.0 - sum(out.values())
    return out


def robe_shares(p, seam):
    """What carries the mantle: the hood over the neck, his chest the collar and shoulders, and the columns all the rest."""
    round_ = np.hypot(p[:, 0], p[:, 2] - 0.25)
    hood = smooth(5.62, 5.98, p[:, 1]) * np.maximum(smooth(0.80, 0.64, round_), smooth(5.90, 6.02, p[:, 1]))
    chest = smooth(4.70, 5.32, p[:, 1]) * (1.0 - hood)
    left = np.clip(1.0 - hood - chest, 0.0, 1.0)
    out = {n: v * hood for n, v in hood_shares(p).items()}
    out['chest'] = chest
    for n, v in _column_shares(p, seam).items():
        out[n] = v * left
    return out


@lru_cache(maxsize=1)
def mantle():
    """The mantle's cloth brought down, and each point's side of the seam (`sides`)."""
    def make():
        import gug_reduce
        P, T = robe.sheet()
        hood = smooth(5.7, 6.0, P[:, 1])
        p, t = gug_reduce.collapsed(P, T, ROBE_TRIS, [(rig_.HOOD + [0.0, 0.6, 0.3], 1.30, hood)])
        return {'P': p, 'T': t}
    d = cut.kept('robe_low', (ROBE_TRIS, robe.K, robe.WIDE, robe.DEEP, robe.CLASP, robe.LAP, robe.UNDER, robe.OFF, robe.RIM, SHAPE), make)
    T = np.asarray(d['T'], int)
    return d['P'], T, sides(d['P'], T)


def sides(points, tris):
    """Which side of the front's cut each point of the mantle is on, at any level of detail (+1 his left's and its lap, -1 his right's, 0 neither):
    the one whose cloth it is the nearer to along the cloth, without going over the clasp. Below that the two are lapped and share no point, so
    what lies nearest in space may be the other's."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    e = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]])
    low = points[:, 1] < robe.CLASP * robe.K - 0.02
    front = low & (points[:, 2] > 0.2)
    far = np.linalg.norm(points[e[:, 0]] - points[e[:, 1]], axis=1) + np.where(low[e].all(1), 0.0, 100.0)
    links = coo_matrix((np.maximum(far, 1e-6), (e[:, 0], e[:, 1])), shape=(len(points), len(points))).tocsr()
    away = [dijkstra(links, directed=False, indices=np.flatnonzero(front & (s * points[:, 0] > 0.45)), min_only=True) for s in (1.0, -1.0)]
    return np.where(front, np.where(away[0] < away[1], 1.0, -1.0), 0.0)


# -- the sleeves, the hands, the face, the dark and the clasp ----------------------------------------------------------------------------------


def sleeve_place(q, s):
    """Points of the sleeve as generated (its mouth down) drawn on to an arm at rest."""
    q = np.asarray(q, float)
    root, _, _, way, _ = rig_.arm(s)
    v = 1.0 - q[:, 1]
    wide = np.interp(v, (0.0, 1.0), (MOUTH[0] / 0.105, MOUTH[1] / 0.150))
    fore = unit(np.array([0.0, 0.0, 1.0]) - way * way[2])
    side = np.cross(way, fore) * (-1.0 if s == 'L' else 1.0)  # (the right is the left's looking-glass self)
    ring = q[:, [0, 2]] - _core(q[:, 1])
    return root - way * 0.12 + way[None] * (v * SLEEVE_LONG)[:, None] + side[None] * (ring[:, 0] * wide)[:, None] + fore[None] * (ring[:, 1] * wide)[:, None]


@lru_cache(maxsize=1)
def _middle():
    P = cut.piece('sleeve')[0]
    ys = np.linspace(0.02, 0.98, 25)
    return ys, np.array([[0.5 * (np.quantile(P[np.abs(P[:, 1] - y) < 0.02, c], 0.02) + np.quantile(P[np.abs(P[:, 1] - y) < 0.02, c], 0.98)) for c in (0, 2)] for y in ys])


def _core(y):
    ys, mid = _middle()
    return np.stack([np.interp(y, ys, mid[:, c]) for c in range(2)], 1)


def sleeve_shares(q, s):
    """What carries a sleeve: the arm to the elbow, the forearm past it, and its hanging mouth its own two bones."""
    down = (1.0 - np.asarray(q, float)[:, 1]) * SLEEVE_LONG - 0.12
    fore = smooth(rig_.ARM - 0.40, rig_.ARM + 0.40, down)
    lip0 = smooth(rig_.ARM + rig_.FORE - 0.62, rig_.ARM + rig_.FORE - 0.05, down)
    lip1 = smooth(rig_.ARM + rig_.FORE - 0.05, rig_.ARM + rig_.FORE + 0.36, down)
    ring = np.asarray(q, float)[:, [0, 2]] - _core(np.asarray(q, float)[:, 1])
    under = smooth(0.35, -0.55, ring[:, 1] / np.maximum(np.linalg.norm(ring, axis=1), 1e-6))  # (the side that is below when the arm is lifted hangs from it)
    lip0, lip1 = lip0 * (0.12 + 0.88 * under), lip1 * under
    return {'arm' + s: 1.0 - fore, 'fore' + s: fore * (1.0 - lip0), 'cuff0' + s: fore * lip0 * (1.0 - lip1), 'cuff1' + s: fore * lip0 * lip1}


def hand_shares(q, s):
    """What carries a hand, in its own frame: the palm, and each finger's two joints."""
    q = np.asarray(q, float)[:, :2]
    which, far, along = np.zeros(len(q), int), np.full(len(q), np.inf), np.zeros(len(q))
    lines = {}
    for k in range(rig_.FINGERS):
        a, b, c = (np.asarray(v, float)[:2] for v in (*rig_.KNUCKLE[k], rig_.TIP[k]))
        lines[k] = (np.linalg.norm(b - a), a, b, c)
        for start, u, v in ((0.0, a, b), (1.0, b, c)):
            d = v - u
            t = np.clip((q - u) @ d / (d @ d), 0.0 if start else -0.6, 1.0)
            off = np.linalg.norm(q - u - np.maximum(t, 0.0)[:, None] * d, axis=1) - 0.6 * np.minimum(t, 0.0) * np.linalg.norm(d)
            near = off < far
            which, far, along = np.where(near, k, which), np.where(near, off, far), np.where(near, start + t, along)
    out = {}
    for k in range(rig_.FINGERS):
        on = which == k
        a = np.where(on, smooth(-0.30, 0.25, along), 0.0)
        b = a * smooth(0.78, 1.22, along)
        out[f'f{k}a{s}'], out[f'f{k}b{s}'] = a - b, b
    out['palm' + s] = 1.0 - sum(out.values())
    return out


def face_place(q, n=None):
    q = np.asarray(q, float)
    p = rig_.FACE + (q - [0.0, 0.5, 0.10]) * FACE_K
    return p if n is None else (p, unit(np.asarray(n, float) / FACE_K))


def dark_place(q):
    """The hood's own lining, brought forward to stand like dark water in the mouth of it."""
    p = robe.place(q)
    out = np.array(p)
    out[:, 0] *= 0.74
    out[:, 1] = 6.12 + (p[:, 1] - 6.12) * np.where(p[:, 1] < 6.12, 1.45, 0.93)  # (it goes down behind the collar's opening)
    out[:, 2] = 0.16 + 0.46 * (p[:, 2] + 0.25)
    return out


def sign_place(q):
    """The clasp, flat on his breast, its face ahead."""
    q = np.asarray(q, float)
    return rig_.SIGN + (q - [0.0, 0.5, 0.0]) * [0.42, 0.42, 0.20]


@lru_cache(maxsize=1)
def _parts():
    """The other pieces brought down, in their own frames as generated."""
    def make():
        import gug_reduce
        import mesh_ops
        out = {}
        P, T = cut.piece('sleeve')[3:]
        P, T, _ = cut.only(P, T, cut.outside(P, T, 0.03))
        T = T[cut.shells(P, T) == 0]
        P, T, _ = cut.only(P, T, np.ones(len(T), bool))
        out['sleeveD'] = P
        P, T = mesh_ops.decimate(P * [2.6, 1.0, 2.6], T, 12000)
        P, T = gug_reduce.collapsed(P, T, SLEEVE_TRIS)
        out['sleeveP'], out['sleeveT'] = P / [2.6, 1.0, 2.6], T
        P, T = cut.piece('hand')[3:]
        T = T[cut.shells(P, T) == 0]
        P, T, _ = cut.only(P, T, P[T][:, :, 1].max(1) > 0.045)
        P, T = mesh_ops.decimate(P, T, 40000)
        out['handP'], out['handT'] = gug_reduce.collapsed(P, T, HAND_TRIS)
        P, T = cut.piece('face')[3:]
        P, T, _ = cut.only(P, T, P[T][:, :, 2].mean(1) > FACE_Z)
        P, T = mesh_ops.decimate(P, T, 40000)
        front = smooth(0.05, 0.30, P[:, 2]) * smooth(0.12, 0.25, P[:, 1]) * smooth(0.80, 0.68, P[:, 1])
        out['faceP'], out['faceT'] = gug_reduce.collapsed(P, T, FACE_TRIS, [(np.array([0.0, 0.45, 0.3]), 1.9, front)])
        P, T = cut.piece('robe')[3:]
        T = T[cut.shells(P, T) == 0]
        keep = ~cut.outside(P, T, robe.THICK) & (P[T][:, :, 1].min(1) > 0.775)
        P, T, _ = cut.only(P, T, keep)
        T = T[cut.shells(P, T) == 0]
        P, T, _ = cut.only(P, T, np.ones(len(T), bool))
        out['darkP'], out['darkT'] = gug_reduce.collapsed(P, T, DARK_TRIS)
        P, T = cut.piece('clasp')[3:]
        T = T[cut.shells(P, T) == 0]
        out['signP'], out['signT'] = gug_reduce.collapsed(P, T, SIGN_TRIS)
        return out
    key = (HAND_TRIS, SLEEVE_TRIS, FACE_TRIS, FACE_Z, DARK_TRIS, SIGN_TRIS, robe.THICK, SHAPE)
    d = cut.kept('parts', key, make)
    return {k: (np.asarray(v, int) if k[-1] == 'T' else v) for k, v in d.items()}


# -- the shells --------------------------------------------------------------------------------------------------------------------------------


def _tatters(rows=None):
    rows = rows or {}
    out = []
    for kind, count in (('s', len(rig_.LONG)), ('t', len(rig_.SHORT))):
        for i in range(count):
            p, t, _, _ = strips.laid(kind, i, rows.get(kind))
            out.append((f'{kind}{i:02d}', p, t, f'{kind}{strips.ORDER[kind][i]}'))
    for k in range(len(strips.CURTAINS)):
        for s in 'LR':
            p, t, _, _ = strips.curtain(k, s, rows.get('in'))
            out.append((f'in{k}{s}', p, t, f'in{k}'))
    p, t, _, _ = strips.light(rows.get('light'))
    return out + [('light', p, t, 'light')]


@lru_cache(maxsize=1)
def meshes():
    """Every shell where it stands: [(name, points, triangles, what it is a copy of)]."""
    d = _parts()
    P, T, _ = mantle()
    out = [('robe', P, T, 'robe'), ('dark', dark_place(d['darkP']), d['darkT'], 'dark'), ('face', face_place(d['faceP']), d['faceT'], 'face'),
           ('sign', sign_place(d['signP']), d['signT'], 'sign')]
    for s in 'RL':  # (the hand was generated as a right one, the sleeve laid as either)
        out.append(('hand' + s, rig_.hand_place(d['handP'], s), d['handT'] if s == 'R' else d['handT'][:, ::-1], 'hand'))
        p = sleeve_place(d['sleeveP'], s)
        out.append(('sleeve' + s, p, _outward(p, d['sleeveT'], s), 'sleeve'))
    return out + _tatters()


def _outward(p, t, s):
    """A sleeve's triangles turned to face away from the arm in it."""
    root, _, _, way, _ = rig_.arm(s)
    v = p[t]
    c = v.mean(1) - root
    away = c - (c @ way)[:, None] * way
    n = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])
    return t[:, ::-1] if np.einsum('ij,ij->i', n, away).sum() < 0 else t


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
    """Each point of a mesh as the shells have it (its number among all their points), and each triangle's shell."""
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
    local = at[tris] - n[of][:, None]
    seen = {(int(of[t]), tuple(sorted(local[t]))): t for t in range(len(tris)) if copy[of[t]] == of[t]}
    which, corner = np.arange(len(tris)), np.tile(np.arange(3), (len(tris), 1))
    for t in range(len(tris)):
        if copy[of[t]] == of[t]:
            continue
        m = seen[int(copy[of[t]]), tuple(sorted(local[t]))]
        which[t] = m
        corner[t] = [int(np.flatnonzero(local[m] == c)[0]) for c in local[t]]
    return which, corner


def _first(kin):
    return next(i for i, s in enumerate(meshes()) if s[3] == kin)


def lighter(level, points, tris, corner_uv, target):
    """A farther level of detail: each tatter laid again in fewer rows, and each other shell of him collapsed by itself. (Together they stalled, and
    what stalls is closed by voxels first, mesh_close.py, which sewed up the front he opens.)"""
    import mesh_close
    import mesh_ops
    shells = meshes()
    _, of = _told(points, tris)
    far = _tatters(FAR[level])
    names = {f[0] for f in far}
    out = []

    def piece(k):
        on = np.flatnonzero(of == k)
        used, local = np.unique(tris[on], return_inverse=True)
        return points[used], local.reshape(-1, 3), corner_uv[on]
    for name, p, t, kin in far:
        first = next(f for f in far if f[3] == kin)
        out.append((p, np.asarray(t, int), mesh_ops.uvs_by_chart(*piece(_first(kin)), first[1], np.asarray(t if name == first[0] else _matched(t, first[2]), int))))
    left = target - sum(len(t) for _, _, t, _ in far)
    rest = [k for k, s in enumerate(shells) if s[0] not in names]
    for k in sorted(rest, key=lambda k: shells[k][0] == 'robe'):  # (the robe last)
        p, t, uv = piece(k)
        q, s = mesh_close._collapsed(mesh_ops, p, t, left if shells[k][0] == 'robe' else FAR_TRIS[level][shells[k][3]])
        left -= len(s)
        out.append((q, s, mesh_ops.uvs_by_chart(p, t, uv, q, s)))
    n = np.cumsum([0] + [len(p) for p, _, _ in out])
    return np.concatenate([p for p, _, _ in out]), np.concatenate([t + k for (_, t, _), k in zip(out, n)]), np.concatenate([uv for _, _, uv in out])


def _matched(t, like):
    """A copy's triangles have the same points as the first's, some of them turned the other way."""
    assert len(t) == len(like)
    return t


# -- what the skin and the page are read from ----------------------------------------------------------------------------------------------------


def _pick(n, most, seed=5):
    return np.arange(n) if n <= most else np.sort(np.random.default_rng(seed).choice(n, most, replace=False))


@lru_cache(maxsize=1)
def cloud():
    """The generated points of every shell where they stand: {shell: (points, normals, colours, places as generated, shares)}."""
    import mesh_ops
    out = {}
    P, T = robe.sheet()
    n = mesh_ops.normals(P, T)
    raw, _, colour = cut.piece('robe')[:3]
    from scipy.spatial import cKDTree
    c = colour[cKDTree(robe.place(raw)).query(P)[1]]
    out['robe'] = (P, n, c, P, robe_shares(P, sides(P, T)))
    Q, N, C = cut.piece('hand')[:3]
    i = _pick(len(Q), 40000)
    for s in 'RL':
        out['hand' + s] = (rig_.hand_place(Q[i], s), _turned(lambda q, s=s: rig_.hand_place(q, s), Q[i], N[i]), C[i], Q[i], hand_shares(Q[i], s))
    Q, N, C = cut.piece('sleeve')[:3]
    i = _pick(len(Q), 40000)
    for s in 'RL':
        out['sleeve' + s] = (sleeve_place(Q[i], s), _turned(lambda q, s=s: sleeve_place(q, s), Q[i], N[i]), C[i], Q[i], sleeve_shares(Q[i], s))
    Q, N, C = cut.piece('face')[:3]
    i = _pick(len(Q), 60000)
    p, m = face_place(Q[i], N[i])
    out['face'] = (p, m, C[i], Q[i], {'face': np.ones(len(i))})
    d = _parts()
    for name, place, bone in (('dark', dark_place, 'dark'), ('sign', sign_place, 'sign')):
        q = d[name + 'P']
        p = place(q)
        out[name] = (p, mesh_ops.normals(p, d[name + 'T']), np.zeros((len(p), 3)), q, dark_shares(p) if name == 'dark' else {bone: np.ones(len(p))})
    for kind, count in (('s', len(rig_.LONG)), ('t', len(rig_.SHORT))):
        for i in range(count):
            out[f'{kind}{i:02d}'] = _banded(*strips.laid(kind, i, strips.ROWS[kind] * 2))
    for k in range(len(strips.CURTAINS)):
        for s in 'LR':
            out[f'in{k}{s}'] = _banded(*strips.curtain(k, s))
    out['light'] = _banded(*strips.light())
    return out


def dark_shares(p):
    """The dark is fast to the hood round its rim, and its middle its own."""
    off = np.hypot((p[:, 0]) / 0.44, (p[:, 1] - rig_.DARK[1]) / 0.62)
    own = smooth(1.02, 0.55, off)
    high = smooth(6.10, 6.45, p[:, 1])  # (and goes down with the hood's brow, when there is no air in it)
    return {'dark': own, 'hood': (1.0 - own) * (1.0 - high), 'brow': (1.0 - own) * high}


def _banded(p, t, raw, shares, parts=5):
    """A band's points close together, each between its triangle's corners, with their places on the panel and in the band."""
    import mesh_ops
    from scipy.spatial import cKDTree
    d = strips.panel()
    k = np.array([(a, b, parts - a - b) for a in range(parts + 1) for b in range(parts + 1 - a)]) / parts
    mix = lambda v: np.einsum('ka,nac->nkc', k, v[t]).reshape(-1, v.shape[1])  # noqa: E731
    n = mix(mesh_ops.normals(p, t))
    at = mix(raw)
    c = d['c'][cKDTree(d['p'][:, :2]).query(at[:, :2])[1]]
    return mix(p), unit(n), c, at, {b: mix(np.asarray(w, float)[:, None])[:, 0] for b, w in shares.items()}


def _turned(place, q, n, step=1e-3):
    """Normals carried by a placing, by where points a little off along them go."""
    side = np.cross(n, np.where(np.abs(n[:, :1]) > 0.7, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]]))
    a, b = unit(side), unit(np.cross(n, side))
    o = place(q)
    m = np.cross(place(q + a * step) - o, place(q + b * step) - o)
    out = place(q + n * step) - o
    return unit(m * np.sign(np.einsum('ij,ij->i', m, out))[:, None])


@lru_cache(maxsize=1)
def dense(names):
    """Points of every shell with what carries them: (points, weights, which shell each is of, the shells' names)."""
    at = {n: k for k, n in enumerate(names)}
    pts, w, which = [], [], []
    shells = meshes()
    called = [s[0] for s in shells]
    clouds = cloud()
    for k, name in enumerate(called):
        p, _, _, _, shares = clouds[name]
        if name == 'robe':  # (its front's two sides lie a hand's breadth over each other: each of its own points has its own side's bones)
            p, _, side = mantle()
            shares = robe_shares(p, side)
        i = _pick(len(p), KEPT)
        table = np.zeros((len(i), len(names)), np.float32)
        for bone, share in shares.items():
            table[:, at[bone]] += np.asarray(share)[i]
        pts.append(p[i])
        w.append(table)
        which.append(np.full(len(i), k))
    return np.concatenate(pts), np.concatenate(w), np.concatenate(which), called
