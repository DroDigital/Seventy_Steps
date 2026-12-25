"""
'Umr at-Tawil put together (docs/creature_models/umr_at_tawil.md, Phase 19c) of the pieces Tripo AI made: one cloth, of which only the
outside is kept, its hem rolled under, for there is nobody in it; a long fold of the same, laid twice; and a sphere of
dark metal. `pressed` is a face, read off a veiled head made for it, as far as it stands out: it is never seen but through the cloth.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import hastur_cut as cut
import umr_rig as rig
from pieces import Pieces, brought, only, smooth
from shelled import Shell

MADE = Pieces('umr', 'umr_at_tawil')
TRIS = {'shroud': 10300, 'fold': 2650, 'sphere': 1240}
RIM = 0.012  # how much of the hem's inside is kept, rolled under (of his height)
NAIL = 0.972  # above this, as generated, is the nail the fold hung from
FACE = (0.62, 2.665, 0.328, 0.82)  # how high the veiled head is laid; how high its nose comes, and how far before his middle; and how deep it is cut
KEEPS = 0.6  # how far the cloth is drawn over it when its triangles are chosen: some for the folds that hang there, some for the face


def _outside():
    """The outside of the cloth, a single sheet. It came solid, with a low hollow under it, whose roof meets the cloth only round the hem: by how much
    farther each place is from the top of it than from that roof, going over the surface, what is under the hem is told and left out, but for RIM."""
    def make():
        import bpy  # noqa: F401  (mathutils comes with it)
        from mathutils.bvhtree import BVHTree
        from scipy.sparse import coo_matrix
        from scipy.sparse.csgraph import dijkstra
        P, T = MADE.piece('body_a4')[3:]
        T = T[cut.shells(P, T) == 0]
        P, T = only(P, T, np.ones(len(T), bool))
        roof = BVHTree.FromPolygons(P.tolist(), T.tolist(), all_triangles=True).ray_cast((0.0, -0.20, 0.0), (0.0, 1.0, 0.0), 2.0)[0]
        ends = [int(P[:, 1].argmax()), int(np.linalg.norm(P - np.array(roof[:]), axis=1).argmin())]
        e = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0)
        d = dijkstra(coo_matrix((np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1), (e[:, 0], e[:, 1])), shape=(len(P), len(P))), directed=False, indices=ends)
        hem = np.median((d[0] - d[1])[P[:, 1] < 0.03])
        P, T = only(P, T, ((d[0] - d[1])[T] < hem + 2 * RIM).all(1))
        P, T = only(P, T, cut.shells(P, T) == 0)
        return {'P': P, 'T': T, 'roof': np.array(roof[:]), 'hem': hem}
    d = MADE.kept('outside', (RIM, MADE._size('body_a4'), 'v4'), make)
    return d['P'], np.asarray(d['T'], int)


@lru_cache(maxsize=1)
def hung():
    """How far out the cloth hangs at each joint of the skirts' chains, and at their ends: (chains, links + 1)."""
    P = rig.shroud_place(_outside()[0])
    a, r = np.arctan2(P[:, 0], P[:, 2]), np.hypot(P[:, 0], P[:, 2])
    out = np.zeros((rig.CHAINS, rig.LINKS + 1))
    for i, t in enumerate(rig.ANGLES):
        near = np.abs((a - t + np.pi) % (2 * np.pi) - np.pi) < np.radians(19)
        for j in range(rig.LINKS + 1):
            on = near & (np.abs(P[:, 1] - max(rig.TOP - rig.LINK * j, rig.FOOT + 0.16)) < 0.10)
            out[i, j] = np.median(r[on]) if on.any() else np.nan
    out = np.where(np.isnan(out), np.nanmean(out, 0), out)
    return 0.5 * out + 0.25 * (np.roll(out, 1, 0) + np.roll(out, -1, 0))


def _low(p):
    """How much of a point is the skirts'."""
    return smooth(rig.TOP + 0.14, rig.TOP - 0.12, p[:, 1])


def shroud_shares(p):
    """What carries each point of the cloth: the spine by its height, the skirts by where it is round him, and what pushes it from inside."""
    y, low = p[:, 1], _low(p)
    at = np.array([*rig.SPINE[2:], 2.92])
    mid = 0.5 * (at[1:] + at[:-1])  # (the middle of each bone; the skirts' own hang from the first of these)
    up = np.interp(y, mid, np.arange(len(mid), dtype=float))
    out = {rig.SPINES[k + 2]: (1.0 - low) * np.clip(1.0 - np.abs(up - k), 0.0, 1.0) for k in range(len(mid))}
    round_ = (np.degrees(np.arctan2(p[:, 0], p[:, 2])) / 30.0 - 0.5) % rig.CHAINS
    i, t = np.floor(round_).astype(int), smooth(0.0, 1.0, round_ - np.floor(round_))
    down = np.clip((rig.TOP - y) / rig.LINK - 0.5, 0.0, rig.LINKS - 1.0)
    for c in range(rig.CHAINS):
        beside = np.where(i % rig.CHAINS == c, 1.0 - t, 0.0) + np.where((i + 1) % rig.CHAINS == c, t, 0.0)
        for j, n in enumerate(rig.skirt(c)):
            out[n] = low * beside * np.clip(1.0 - np.abs(down - j), 0.0, 1.0)
    for n, (at, r, _) in rig.SHAPES.items():
        w = 0.86 * np.exp(-((np.linalg.norm(p - np.array(at), axis=1) / r) ** 2) * 1.1)
        w[w < 0.04] = 0.0
        for b in out:
            out[b] = out[b] * (1.0 - w) if not b.startswith('sh') else out[b]
        out[n] = w
    return out


def fold_shares(p, s):
    f, root = rig.fold_frame(s), rig.fold_root(s)
    t = np.clip((p - root) @ f[:, 1] / rig.FOLD * rig.FOLDS - 0.5, 0.0, rig.FOLDS - 1.0)
    return {n: np.clip(1.0 - np.abs(t - k), 0.0, 1.0) for k, n in enumerate(rig.fold(s))}


def sphere_place(q, n=None):
    out = (np.asarray(q, float) - [0.0, 0.5, 0.0]) * (rig.ROUND / 0.502) + rig.SPHERE
    return out if n is None else (out, np.asarray(n, float))


def _laid():
    def make():
        out = {}
        P, T = _outside()
        P = rig.shroud_place(P)
        import mesh_ops
        P, T = mesh_ops.decimate(P, T, 60000)
        head = smooth(2.46, 2.62, P[:, 1])
        N = np.zeros_like(P)
        for j in range(3):
            np.add.at(N, T[:, j], np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]))
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
        import gug_reduce
        out['shroudP'], out['shroudT'] = gug_reduce.collapsed(P, T, TRIS['shroud'], [(np.array([0.0, 2.75, 0.0]), 1.6, head)], seen=P + KEEPS * pressed(P, N))
        P, T = MADE.closed('fold_p1', 0.0050)[:2]
        P, T = only(P, T, (P[T][:, :, 1] < NAIL).all(1))
        out['foldP'], out['foldT'] = brought(rig.fold_place(P, 'L'), T, TRIS['fold'])
        P, T = MADE.closed('sphere_p1', 0.02)[:2]
        out['sphereP'], out['sphereT'] = brought(sphere_place(P), T, TRIS['sphere'])
        return out
    d = MADE.kept('laid', (TRIS, NAIL, RIM, rig.WIDE, rig.DEEP, rig.OUT.tolist(), rig.LAID.tolist(), rig.FOLD, rig.MOUTH, rig.SPHERE.tolist(), len(_outside()[1]), FACE, KEEPS, 'v4'), make)
    return {n: (d[n + 'P'], np.asarray(d[n + 'T'], int)) for n in ('shroud', 'fold', 'sphere')}


def _over(p, s):
    """The left fold's points as the other side's: turned over the middle."""
    return p if s == 'L' else np.asarray(p) * [-1.0, 1.0, 1.0]


def _faced(P, T):
    """Its triangles facing out."""
    v = np.einsum('nk,nk->n', P[T[:, 0]] - P.mean(0), np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])).sum()
    return T if v > 0 else T[:, ::-1]


@lru_cache(maxsize=1)
def shells():
    laid, out = _laid(), []
    Q, N, C = MADE.seen('body_a4', 90000)
    raw, rawN = rig.shroud_place(Q, N)
    away = np.einsum('nk,nk->n', rawN, raw * [1.0, 0.0, 1.0] - [0.0, 0.0, 0.0]) > -0.02
    P, T = laid['shroud']
    out.append(Shell('shroud', P, _faced(P, T), (raw[away], rawN[away], C[away], Q[away]), shroud_shares(raw[away]), far=(0.47, 0.20)))
    Q, N, C = MADE.seen('fold_p1')
    on = Q[:, 1] < NAIL
    Q, N, C = Q[on], N[on], C[on]
    p, n = rig.fold_place(Q, 'L', N)
    P, T = laid['fold']
    T = _faced(P, T)
    for s in rig.SIDES:
        there = _over(p, s)
        out.append(Shell('fold' + s, _over(P, s), T if s == 'L' else T[:, ::-1], (there, _over(n, s), C, Q), fold_shares(there, s), kin='fold', far=(0.48, 0.21)))
    Q, N, C = MADE.seen('sphere_p1')
    p, n = sphere_place(Q, N)
    P, T = laid['sphere']
    out.append(Shell('sphere', P, _faced(P, T), (p, n, C, Q), {'sphere': 1.0}, far=(0.5, 0.26)))
    return out


# -- the face under it -----------------------------------------------------------------------------------------------------------------------------


@lru_cache(maxsize=1)
def _relief():
    """How far out the veiled head stands before the plane of its cheeks, over its own front: (xs, ys, metres)."""
    from scipy.ndimage import gaussian_filter
    P = MADE.piece('face_p1')[0]
    P = P[P[:, 2] > 0.02]
    n = 72
    xs, ys = np.linspace(-0.27, 0.27, n), np.linspace(0.20, 0.98, n)
    i = np.clip(np.round((P[:, 0] - xs[0]) / (xs[1] - xs[0])).astype(int), 0, n - 1)
    j = np.clip(np.round((P[:, 1] - ys[0]) / (ys[1] - ys[0])).astype(int), 0, n - 1)
    z = np.full((n, n), -1.0)
    np.maximum.at(z, (j, i), P[:, 2])
    z = np.where(z < 0, 0.05, z)
    return xs, ys, gaussian_filter(z, 1.7)  # (drawn cloth: it goes over a hollow, not down into it)


def _taut():
    """The cloth before the head with its folds drawn out of it: (xs, ys, how far out it hangs, metres)."""
    from scipy.ndimage import gaussian_filter
    P = rig.shroud_place(_outside()[0])
    n = 72
    xs, ys = np.linspace(-0.36, 0.36, n), np.linspace(2.2, 3.1, n)
    i = np.clip(np.round((P[:, 0] - xs[0]) / (xs[1] - xs[0])).astype(int), 0, n - 1)
    j = np.clip(np.round((P[:, 1] - ys[0]) / (ys[1] - ys[0])).astype(int), 0, n - 1)
    z, front = np.full((n, n), -1.0), P[:, 2] > -0.05
    np.maximum.at(z, (j[front], i[front]), P[front, 2])
    seen = (z > -1.0).astype(float)
    wide = (2.0, 4.5)  # (points of the grid, up and across: the folds run down)
    return xs, ys, gaussian_filter(np.where(seen > 0, z, 0.0), wide) / np.maximum(gaussian_filter(seen, wide), 1e-3)


def _on(xs, ys, z, past=None):
    """A thing drawn on a grid, read at (up, across); `past` its edge, or its least."""
    from scipy.interpolate import RegularGridInterpolator
    return RegularGridInterpolator((ys, xs), z, bounds_error=False, fill_value=float(z.min()) if past is None else past)


def _before(p):
    """Which of the cloth hangs before the face, 0 to 1; how far out it hangs with its folds drawn out of it; and where on the relief each point is."""
    hangs = _on(*_taut())(p[:, [1, 0]]) - 0.012
    front = smooth(-0.13, -0.06, p[:, 2] - hangs)  # (by how deep it lies, not by where it faces: a fold's sides go with its ridge)
    on = front * smooth(0.235, 0.110, np.abs(p[:, 0])) * smooth(2.30, 2.46, p[:, 1]) * smooth(3.00, 2.90, p[:, 1])
    return on, hangs, np.stack([(p[:, 1] - FACE[1]) / FACE[0] + 0.52, p[:, 0] / (0.92 * FACE[0])], 1)


def face_light(p):
    """For the page the gaze turns the cloth to (umr_at_tawil_paint.py): which of it is drawn over the face, 0 to 1, and how much light lies on it,
    1 where the face does nothing: a little less in its hollows and under its brow. Only the face's own: at its edge the cloth goes on as one,
    with no hood about it and no throat under it, for there is no opening in him."""
    from scipy.ndimage import gaussian_filter
    on, _, at = _before(p)
    xs, ys, z = _relief()
    hollow = (gaussian_filter(z, 6.0) - z) / 0.030
    under = np.gradient(z, ys, axis=0) / 0.9  # (its slope: what faces down is dark, what faces up is light)
    X, Y = np.meshgrid(xs, ys)
    within = smooth(1.0, 0.62, np.hypot(X / 0.185, (Y - 0.605) / 0.275))
    light = 1.0 - (0.34 * np.clip(hollow, -0.35, 1.2) + 0.21 * np.clip(under, -0.7, 1.0)) * within
    return on, np.clip(_on(xs, ys, light, past=1.0)(at), 0.45, 1.25)


def pressed(p, n):
    """The cloth of the head drawn close over a face, and smooth: where each point of it goes. It is drawn taut, so the folds that hung there are
    pulled out of it but for a little; and it lies on the face where the face stands out of it, and hangs free where it does not."""
    on, hangs, at = _before(p)
    xs, ys, z = _relief()
    want = FACE[2] + (_on(xs, ys, z)(at) - z.max()) * FACE[3]
    soft = 0.010
    lies = soft * np.logaddexp(want / soft, hangs / soft)
    lies += 0.12 * (p[:, 2] - hangs)
    return on[:, None] * np.stack([np.zeros(len(p)), np.zeros(len(p)), lies - p[:, 2]], 1)
