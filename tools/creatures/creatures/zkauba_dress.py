"""
The costume (docs/creature_models/zkauba.md, Phase 19a): "a waxen mask and loose costume enabling him to pass among men as a human being of a
sort". It was generated empty, a loose near-black overcoat over trousers and shoes, and is cut here into what falls apart when he comes out of
it: the coat with its sleeves, closed down the front by its own dark, and the two legs. The mask, the soft hat, the white mittens and the muffler
are pieces of their own. There is nobody to be seen in it: only, between the hat and the muffler, a little of a grey nape, and behind the
holes of the mask two black wet eyes.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import zkauba_pieces as made
from shelled import Shell
from zkauba_pieces import smooth, unit

K = 1.56  # metres to the height of the clothes as they were generated: their collar's top
MID = np.array([-0.002, 0.0, -0.012])  # the middle of him, on the ground, in the clothes as generated
VOXEL = 0.0055
HEM, LEGS = 0.217, 0.395  # the heights, as generated, of the coat's hem and of where the trousers are let go inside it
CUFF = {'L': np.array([0.262, 0.4885, 0.032]), 'R': np.array([-0.262, 0.4885, 0.032])}  # the middle of each sleeve's mouth
SLEEVE = {'L': unit(np.array([0.115, -0.38, 0.03])), 'R': unit(np.array([-0.115, -0.38, 0.03]))}  # and the way the sleeve runs into it
PIT = 0.775  # and of the armpit: under it the sleeves hang apart from the coat
APART = ((0.45, 0.188), (0.50, 0.186), (0.56, 0.176), (0.64, 0.167), (0.72, 0.152), (0.80, 0.134))  # how far out each sleeve begins, by height
RECESS = 2  # cells: how far the dark between the coat's two sides lies in from its front
TRIS = {'coat': 5200, 'leg': 800, 'mask': 1350, 'hat': 900, 'mitten': 560, 'muffler': 860, 'skull': 420, 'eye': 60}
VERSION = 'v4'


def place(q, n=None):
    """Points of the clothes as generated where he wears them."""
    p = (np.asarray(q, float) - MID) * K
    return p if n is None else (p, n)


# -- the coat and the legs, out of one solid -----------------------------------------------------------------------------------------------------


def _slices(inside, ys):
    """What of each level is the coat's own round (its two sides closed over the gap, and all in it), and its walls and all in it apart from them."""
    from scipy.ndimage import binary_closing, binary_erosion, binary_fill_holes, label
    disk = np.array([[i * i + j * j <= 64 for j in range(-8, 9)] for i in range(-8, 9)])
    core, within, arms = np.zeros_like(inside), np.zeros_like(inside), np.zeros_like(inside)
    xs = None
    for k, y in enumerate(ys):
        if not HEM - 0.03 < y < 0.60:
            continue
        cut = np.pad(inside[:, k], 10)
        marks, count = label(cut)
        if xs is None:
            xs = np.arange(cut.shape[0]) - cut.shape[0] / 2
        body = np.zeros_like(cut)
        for c in range(1, count + 1):
            on = marks == c
            middle = abs((xs[:, None] * on).sum() / on.sum()) * VOXEL
            if middle > 0.185:  # (a sleeve)
                arms[:, k] |= binary_fill_holes(binary_closing(on, disk))[10:-10, 10:-10]
            else:
                body |= on
        whole = binary_fill_holes(binary_closing(body, disk))
        core[:, k] = whole[10:-10, 10:-10]
        within[:, k] = binary_erosion(whole, iterations=5)[10:-10, 10:-10]
    return core, within, arms


def _depth(mask):
    from scipy.ndimage import distance_transform_edt
    return (distance_transform_edt(~mask) - distance_transform_edt(mask)) * VOXEL


def _cut():
    """The coat's one outer sheet, and the two legs: dense, in the clothes' own frame."""
    def make():
        import tripo_field
        from scipy.ndimage import binary_erosion, gaussian_filter, label
        P, T = made.piece('clothes')[3:]
        import mesh_ops
        lo, n, at = made.grid(P.min(0) - 0.06, P.max(0) + 0.06, VOXEL)
        f = tripo_field.filled(tripo_field.signed(P, mesh_ops.normals(P, T), at, far=0.04), n, 0.04).reshape(n)
        marks, _ = label(f < 0.0)
        f = np.where((f < 0.0) & (marks != np.bincount(marks[marks > 0]).argmax()), -f, f)  # (specks off the thin cloth, where the side of it was mistaken)
        ys = lo[1] + VOXEL * np.arange(n[1])
        core, within, arms = _slices(f < 0.0, ys)
        fill = _depth(np.stack([binary_erosion(core[:, k], iterations=RECESS) for k in range(n[1])], 1))
        coat = np.minimum(np.minimum(f, fill), np.where(np.abs(at[:, 0].reshape(n)) > 0.15, _depth(arms), 1.0))
        q = at.reshape(*n, 3)
        coat = np.maximum(gaussian_filter(coat, 0.6), HEM - q[..., 1])
        away = np.abs(q[..., 0] - MID[0]) - np.interp(q[..., 1], *np.array(APART).T)
        gap = 0.0085 * smooth(PIT, PIT - 0.03, q[..., 1]) - np.abs(away)
        coat = np.where(q[..., 1] < PIT, np.maximum(coat, gap), coat)
        for s in 'LR':
            past = ((q - CUFF[s]) @ SLEEVE[s])
            coat = np.where(np.linalg.norm(q - CUFF[s], axis=-1) < 0.12, np.maximum(coat, past), coat)
        out = {}
        out['coatP'], out['coatT'] = _open(*made.drawn(coat, lo, n, VOXEL))  # (one shell: the sleeves are joined to it at the shoulders)
        legs = np.where(q[..., 1] > HEM - 0.012, np.maximum(f, _depth(within)), f)
        legs = np.maximum(legs, q[..., 1] - LEGS)
        for s, sign in (('L', 1.0), ('R', -1.0)):
            out['leg' + s + 'P'], out['leg' + s + 'T'] = made.drawn(np.maximum(legs, 0.004 - sign * (q[..., 0] - MID[0])), lo, n, VOXEL)
        return out
    d = made.kept('dress', (VOXEL, HEM, LEGS, RECESS, tuple(map(tuple, CUFF.values())), tuple(map(tuple, SLEEVE.values())), PIT, APART, VERSION), make)
    return {k: (np.asarray(v, int) if k[-1] == 'T' else v) for k, v in d.items()}


def _open(P, T):
    """The coat without the lids the cut left it: open at the hem and at both cuffs."""
    v = P[T]
    n = unit(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]))
    c = v.mean(1)
    lid = (c[:, 1] < HEM + 0.007) & (n[:, 1] < -0.7)
    for s in 'LR':
        lid |= (np.linalg.norm(c - CUFF[s], axis=1) < 0.11) & (np.abs((c - CUFF[s]) @ SLEEVE[s]) < 0.008) & (n @ SLEEVE[s] > 0.7)
    return made.only(P, T, ~lid)


# -- what is worn above it --------------------------------------------------------------------------------------------------------------------------

FACE = np.array([0.0, 1.618, 0.098])  # the middle of the mask, where it is worn
MASK, HAT, MITTEN, MUFFLER, SKULL = 0.238, 0.232, 0.250, 0.640, 0.330  # metres to the height of each as generated
BROW = np.array([0.0, 1.608, 0.012])  # the middle of the hat's brim, at its lowest
EYES = {'L': np.array([0.0365, 1.6345, 0.094]), 'R': np.array([-0.0365, 1.6345, 0.094])}
BALL = 0.019
NECK = np.array([0.0, 1.605, -0.005])  # the top of the muffler's ring
HEAD = np.array([0.0, 1.470, 0.0])  # the joint the head turns on


def mask_place(q):
    return FACE + (np.asarray(q, float) - [0.0, 0.5, 0.10]) * [MASK * 0.96, MASK, MASK]


def hat_place(q):
    q = np.asarray(q, float)
    t = np.radians(-7.0)  # (pulled low: its brim down over the brow)
    p = (q - [0.0, 0.0, 0.0]) * [HAT * 1.02, HAT, HAT * 1.02]
    return BROW + np.stack([p[:, 0], p[:, 1] * np.cos(t) - p[:, 2] * np.sin(t), p[:, 1] * np.sin(t) + p[:, 2] * np.cos(t)], 1)


def muffler_place(q):
    q = np.asarray(q, float)
    return NECK + (q - [0.0, 1.0, 0.0]) * [MUFFLER * 0.80, MUFFLER, MUFFLER * 0.98] + np.outer(0.110 * smooth(0.80, 0.60, q[:, 1]), [0.0, 0.0, 1.0])


def skull_place(q):
    return np.array([0.0, 1.448, -0.012]) + (np.asarray(q, float) - [0.0, 0.36, -0.10]) * SKULL


def _worn():
    """The other pieces brought down, in their own frames as generated."""
    def make():
        import tripo_field
        out = {}
        P, T = made.piece('mask')[3:]
        face = smooth(-0.02, 0.10, P[:, 2]) * smooth(0.12, 0.2, P[:, 1]) * smooth(0.78, 0.68, P[:, 1])
        out['maskP'], out['maskT'] = made.brought(P, T, TRIS['mask'], [(np.array([0.0, 0.45, 0.1]), 1.5, face)])
        for name in ('hat', 'mitten', 'muffler'):
            P, T = made.piece(name)[3:]
            if name == 'mitten':
                P, T, _ = made.closed('mitten', 0.02)
            out[name + 'P'], out[name + 'T'] = made.brought(P, T, TRIS[name])
        P, T = made.piece('head')[3:]
        c = P[T].mean(1)
        p, t = tripo_field.largest(*made.only(P, T, (c[:, 1] > 0.36) & (c[:, 2] < 0.10 + 0.25 * (c[:, 1] - 0.5))))
        out['skullP'], out['skullT'] = made.brought(p, t, TRIS['skull'])
        return out
    d = made.kept('worn', (tuple(TRIS.items()), VERSION), make)
    return {k: (np.asarray(v, int) if k[-1] == 'T' else v) for k, v in d.items()}


def ball(at, r, n=(6, 8)):
    """An eye: points and triangles of a ball, its pole ahead."""
    P = [[0.0, 0.0, 1.0]]
    for i in range(1, n[0]):
        a = np.pi * i / n[0]
        P += [[np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)] for b in 2 * np.pi * np.arange(n[1]) / n[1]]
    P.append([0.0, 0.0, -1.0])
    at_ = lambda i, j: 1 + (i - 1) * n[1] + j % n[1]  # noqa: E731
    T = [(0, at_(1, j), at_(1, j + 1)) for j in range(n[1])] + [(len(P) - 1, at_(n[0] - 1, j + 1), at_(n[0] - 1, j)) for j in range(n[1])]
    for i in range(1, n[0] - 1):
        for j in range(n[1]):
            T += [(at_(i, j), at_(i + 1, j), at_(i + 1, j + 1)), (at_(i, j), at_(i + 1, j + 1), at_(i, j + 1))]
    return at + r * np.array(P), np.array(T)


@lru_cache(maxsize=1)
def pieces():
    """`_pieces`, kept: every piece brought down and laid."""
    def make():
        return {f'{k}.{i}': v for k, (p, t, c) in _pieces().items() for i, v in enumerate((p, t, *c))}
    key = (tuple(TRIS.items()), tuple(FACE), MASK, HAT, MITTEN, MUFFLER, SKULL, tuple(BROW), tuple(EYES['L']), BALL, tuple(NECK), PIT, APART, VERSION, 'laid 1')
    d = made.kept('pieces', key, make)
    return {k: (d[k + '.0'], np.asarray(d[k + '.1'], int), tuple(d[f'{k}.{i}'] for i in range(2, 6))) for k in dict.fromkeys(n.split('.')[0] for n in d)}


def _pieces():
    """{name: (points, triangles, cloud (points, normals, colours, places as generated))}, each where it is worn; the mittens in their own frame."""
    import mesh_ops
    d, w = _cut(), _worn()
    Q, N, C = made.piece('clothes')[:3]
    out = {}
    pick = np.random.default_rng(1).permutation(len(Q))
    high, low = pick[Q[pick, 1] > HEM - 0.01][:90000], pick[Q[pick, 1] < LEGS + 0.02]
    p, t = made.brought(d['coatP'], d['coatT'], TRIS['coat'])
    out['coat'] = (place(p), t, (place(Q[high]), N[high], C[high], Q[high]))
    for s, sign in (('L', 1.0), ('R', -1.0)):
        from scipy.spatial import cKDTree
        own = low[(sign * Q[low, 0] > 0)]
        own = own[cKDTree(d['leg' + s + 'P']).query(Q[own])[0] < 0.009][:30000]
        p, t = made.brought(d['leg' + s + 'P'], d['leg' + s + 'T'], TRIS['leg'])
        out['leg' + s] = (place(p), t, (place(Q[own]), N[own], C[own], Q[own]))
    for name, put in (('mask', mask_place), ('hat', hat_place), ('muffler', muffler_place), ('skull', skull_place), ('mitten', lambda q: np.asarray(q, float))):
        Q, N, C = made.seen('head' if name == 'skull' else name)
        i = np.arange(len(Q))
        n = unit(put(Q[i] + N[i] * 1e-3) - put(Q[i]))
        out[name] = (put(w[name + 'P']), w[name + 'T'], (put(Q[i]), n, C[i], Q[i]))
    for s in 'LR':
        p, t = ball(EYES[s], BALL)
        out['eye' + s] = (p, t, (p, mesh_ops.normals(p, t), np.full((len(p), 3), 0.05), p - EYES[s]))
    return out


def shells():  # (for a look at them)
    return [Shell(k, p + ([0.6, 0.9, 0.0] if k == 'mitten' else 0.0), t, c, {}) for k, (p, t, c) in pieces().items()]
