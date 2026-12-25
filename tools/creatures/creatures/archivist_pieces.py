"""
What the archivist carries (docs/creature_models/yithian_archivist.md; "The Shadow out of Time"), of pieces Tripo AI made: "satchels or
knapsacks suspended from the top of the conical trunk", a book in its case of "strange, extremely light rustless metal of greyish hue", the
"queer mixture of rods, wheels, and mirrors" whose "central mirror was circular and convex", and the "penlike rod". None was made for him: the
satchel and its strap are cut from Simon Orne's, the case is the box of the Yekubian drawn flat, the mirror and the two wheels are Hastur's
clasp, the rods and the pen the Man-Lizard's tube (each sheet has its prompt).

Here each is cut and brought down, in a frame of its own: a satchel across (x), up from its bottom (y) and out from its back (z), as large as
Orne wore it. archivist_whole.py lays them.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

from pieces import Pieces, brought, drawn, grid, smooth, unit

MADE = Pieces('yithian', 'yithian_archivist')
TRIS = {'bag': 250, 'flap': 130, 'case': 110, 'disc': 230, 'rod': 44}

# -- the satchel, as it hangs on Orne's coat: its own frame there
UP = unit((0.145, 0.989, 0.0))
FRONT = np.array((-0.988, 0.0, 0.154))
FRONT = unit(FRONT - UP * (FRONT @ UP))
FRAME, FOOT = np.stack([np.cross(UP, FRONT), UP, FRONT]), np.array([-0.137, 0.372, 0.0115])
MIDDLE = -0.007  # where across it its middle is
SIZE = np.array([0.128, 0.142, 0.050])  # how wide, how tall and how deep it is, its buckles aside
BACK, TOP = -0.0095, 0.1425
UNDER = np.array([(-0.030, 0.112), (-0.012, 0.121), (0.0, 0.127), (0.012, 0.132), (0.028, 0.128), (0.0335, 0.1205), (0.0362, 0.110), (0.0385, 0.098),
                  (0.0398, 0.088), (0.0402, 0.060)])  # the inner side of its flap (out, up), and how low that comes
LIP = 0.0785
FULL = np.array([(0.0, 0.024), (0.02, 0.031), (0.04, 0.028), (0.07, 0.023), (0.09, 0.021), (0.11, 0.025), (0.124, 0.024)])  # it is packed as far forward as this, by how high
STEP = 0.0013


def worn(q):
    """A place on Orne, told in the satchel's frame."""
    return (np.asarray(q, float) - FOOT) @ FRAME.T


def over(p):
    """How far each place is outside the inner side of the flap (under nought: in the bag)."""
    q = np.asarray(p, float)[:, [2, 1]]
    a, b = UNDER[:-1], UNDER[1:]
    d = b - a
    t = np.clip(((q[:, None] - a) * d).sum(-1) / (d * d).sum(-1), 0.0, 1.0)
    near = np.linalg.norm(q[:, None] - a - d * t[..., None], axis=-1).min(1)
    out = np.where(q[:, 0] < UNDER[5, 0], q[:, 1] > np.interp(q[:, 0], UNDER[:6, 0], UNDER[:6, 1]), q[:, 0] > np.interp(q[:, 1], UNDER[:4:-1, 1], UNDER[:4:-1, 0]))
    return np.where(out, near, -near)


@lru_cache(maxsize=1)
def _worn():
    """Orne's satchel as generated, and what is close about it: its points, normals and colours in its own frame, and its welded mesh."""
    P, N, C, WP, WT = MADE.piece('orne')
    lo, hi = np.array([-0.095, -0.03, -0.045]), np.array([0.085, 0.20, 0.080])
    p = worn(P)
    k = ((p > lo) & (p < hi)).all(1)
    w = worn(WP)
    near = ((w > lo) & (w < hi)).all(1)
    T = WT[near[WT].any(1)]
    used, T = np.unique(T, return_inverse=True)
    return p[k], N[k] @ FRAME.T, C[k], w[used], T.reshape(-1, 3)


def _whole(field, n, reach):
    """A solid on the grid with its cracks (as wide as twice `reach` cells) and its hollows closed, so that it is one ball and comes down as one."""
    from scipy.ndimage import binary_closing, binary_fill_holes, distance_transform_edt, gaussian_filter, label
    pad = reach + 2
    m = np.pad(field.reshape(n) < 0.0, pad)
    ball = np.linalg.norm(np.indices((2 * reach + 1,) * 3) - reach, axis=0) <= reach + 0.3
    m = binary_fill_holes(binary_closing(m, ball))
    parts, k = label(m)
    if k > 1:
        m = parts == 1 + np.argmax(np.bincount(parts.ravel())[1:])
    d = distance_transform_edt(~m) - distance_transform_edt(m)
    cut = (slice(pad, -pad),) * 3
    return (gaussian_filter(d, 0.7)[cut] * STEP).ravel()


def _satchel():
    def make():
        import mesh_ops
        import tripo_field
        *_, P, T = _worn()
        lo, n, points = grid([-0.078, -0.008, BACK - 0.006], [0.064, 0.150, 0.060], STEP)
        solid = tripo_field.filled(tripo_field.signed(P, mesh_ops.normals(P, T), points, far=0.02), n, 0.02)
        solid = np.maximum.reduce([solid, BACK - points[:, 2], points[:, 1] - TOP, -0.001 - points[:, 1]])
        x, y, z = points.T
        packed = np.maximum.reduce([np.abs(x - MIDDLE) - 0.054, 0.004 - y, y - 0.124, BACK - z, z - np.interp(y, *FULL.T)])
        solid = np.minimum(solid, packed)
        s = over(points)
        out = {}
        for name, field, reach in (('bag', np.maximum(solid, s), 5), ('flap', np.maximum.reduce([solid, -s, LIP - points[:, 1]]), 3)):
            p, t = drawn(_whole(field, n, reach), lo, n, STEP)
            p, t = brought(p, t, TRIS[name])
            out['P' + name], out['T' + name] = p - [MIDDLE, 0.0, BACK], t
        return out
    d = MADE.kept('satchel', (TRIS['bag'], TRIS['flap'], UNDER.tolist(), LIP, STEP, BACK, TOP, FULL.tolist(), 'v4'), make)
    return {k: (d['P' + k], np.asarray(d['T' + k], int)) for k in ('bag', 'flap')}


def bag_cloud():
    """The satchel's own points: places, normals and colours, and which of them are the flap's."""
    p, n, c, *_ = _worn()
    leather = c[:, 0] > 1.18 * c[:, 2]  # (not the coat it lies on)
    k = (p[:, 2] > BACK) & (p[:, 1] < TOP + 0.004) & (p[:, 1] > -0.006) & leather
    p, n, c = p[k], n[k], c[k]
    return p - [MIDDLE, 0.0, BACK], n, c, (over(p) > -0.0015) & (p[:, 1] > LIP - 0.002)


def strap():
    """Orne's strap as generated, unrolled: how far along it (0 to 1) and across it (-1 to 1) places of it are, and their colours."""
    def make():
        import tripo
        b = tripo.Body('yithian_orne', 1.0)
        T = np.asarray(b.T, int)
        mid = b.P[T].mean(1)
        k = (mid[:, 1] > 0.585) & (mid[:, 1] < 0.80) & (mid[:, 0] > -0.12) & (mid[:, 0] < 0.08) & (mid[:, 2] > -0.02)
        A, UV = b.P[T[k]], np.asarray(b.UV, float).reshape(-1, 3, 2)[k]
        area = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1)
        rng = np.random.default_rng(3)
        t = rng.choice(len(A), 90000, p=area / area.sum())
        w = rng.dirichlet((1.0, 1.0, 1.0), 90000)
        p, uv = np.einsum('nk,nkd->nd', w, A[t]), np.einsum('nk,nkd->nd', w, UV[t])
        h, v = b.tex.shape[:2]
        c = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * v).astype(int), 0, v - 1), :3] / 255.0
        on = (c[:, 0] > 1.4 * c[:, 2]) & (c[:, 0] > 0.10)
        p, c = p[on], c[on]
        across = p[:, 0] - np.polyval(np.polyfit(p[:, 1], p[:, 0], 2), p[:, 1])
        wide = np.percentile(np.abs(across), 85)
        k = np.abs(across) < 1.15 * wide
        return {'U': (p[k, 1] - 0.585) / 0.215, 'W': np.clip(across[k] / wide, -1.0, 1.0), 'C': c[k]}
    d = MADE.kept('strap', 'v2', make)
    return d['U'], d['W'], d['C']


def _plain(name, piece, voxel, centres=()):
    def make():
        p, t, _ = MADE.closed(piece, voxel)
        p, t = brought(p, t, TRIS[name], centres)
        return {'P': p, 'T': t}
    d = MADE.kept('plain_' + name, (TRIS[name], voxel, 'v2'), make)
    return d['P'], np.asarray(d['T'], int)


@lru_cache(maxsize=1)
def laid():
    """Every piece's mesh, as generated (the satchel in its own frame)."""
    return {**_satchel(), 'case': _plain('case', 'box', 0.012), 'disc': _plain('disc', 'clasp', 0.014), 'rod': _plain('rod', 'tube', 0.0055)}


__all__ = ['MADE', 'SIZE', 'bag_cloud', 'laid', 'smooth', 'strap', 'worn']
