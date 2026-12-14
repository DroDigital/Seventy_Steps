"""
The Whisperer in Akeley's Chair, its second body (the sheet: docs/creature_models/whisperer.md, decided 6 and 11): what a failing mind
sees under the gown. The thing is Tripo AI's, made from the sheet's second prompt (2026-12-14, `s12-whisperer-b1-2026-12-14`, the first
generation kept: a crouched crustacean bulk of pink knotted rings and short antennae, bat wings, limbs splayed under it), brought to
build/whisperer_thing/body.npz unrigged (`--ahead x`). What it shares with the first body is the first body's own, grafted here: the chair,
the gown from the seat down (its lap, its skirt, its sleeves from the elbow), the face, the hands and the bandaged feet, each where the
first holds it (whisperer_body.py). Taken away: the hood and scarf, the gown's breast and shoulders, the upper sleeves (what the thing
fills). The thing's splayed limbs are cut away at the seat (folded out of sight under the gown) and its bulk fitted into the place
of the man's trunk and head, narrowed and flattened to the chair's depth, its front pressed back behind the face where the face is
clamped on; its wings folded close up its back (their span drawn in to a fifth), the `spread` morph opening them again as it rises at
its fall. Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import tripo

import whisperer_body as first

THING_HIGH = 0.828  # the thing as made, in its own units (its download's height to its width, 1.0 across the wings)
CUT = 0.22  # its splayed limbs below this (its own units) cut away: folded out of sight under the gown
SIDE_CUT = 0.36  # and beside its bulk below this: the limbs' stubs and the wings' lowest tips, which would reach the lap and the chair's arms
SEAT = 0.5  # where its cut stands in the chair: in the gown on the seat
TALL = 1.4  # its height grown by this (its top at the hood's 1.35 m)
WIDE, DEEP, BACK = 0.85, 0.75, -0.045  # its bulk narrowed, flattened to the chair's depth, its middle here
FOLD, ROOT = 0.2, 0.2  # a wing's span drawn in to this, from its root at |x| this (its own units)
WING_BACK = -0.04  # and set this far further back
TOP_DEEP, TOP_FRONT = 0.75, 0.0  # its top's depth at its crown, drawn in toward its front (z)
FACE = (0.1, 1.04, 1.3, -0.01)  # the face's half breadth, its foot and top: the thing's front pressed behind this z there
DROPPED = ('head', 'neck', 'chest', 'belly', 'upperArmL', 'upperArmR', 'scarfL0', 'scarfL1', 'scarfR0', 'scarfR1')
_MADE = []


class Graft:
    """The two bodies as one mesh: points, triangles, each triangle's texture place, and which body's texture it reads."""

    def __init__(self, P, T, UV, src, tex, wing, thing):
        self.P, self.T, self.UV, self.src, self.tex = P, T, UV, src, tex
        self.wing, self.thing = wing, thing  # (per point: its wing's side, +1 left, -1 right, 0 none; whether it is the thing's)
        self._tree = None

    def welded(self):
        key = np.round(self.P / 1e-5).astype(np.int64)
        _, first_, inverse = np.unique(key, axis=0, return_index=True, return_inverse=True)
        tris = inverse.reshape(-1)[self.T]
        keep = (tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])
        return self.P[first_], tris[keep]

    def colour(self, points):
        """The texture's colour at the place on the grafted body nearest each point (its body's own texture): (..., 3), 0..1."""
        if self._tree is None:
            self._tris = self.P[self.T]
            self._tree = cKDTree(self._tris.mean(1))
        flat = np.asarray(points, float).reshape(-1, 3)
        out = np.zeros_like(flat)
        for lo in range(0, len(flat), 200000):
            q = flat[lo:lo + 200000]
            near = self._tree.query(q, k=6)[1]
            best, uv, which = np.full(len(q), np.inf), np.zeros((len(q), 2)), np.zeros(len(q), int)
            for j in range(near.shape[1]):
                t = near[:, j]
                bary = tripo._closest(q, self._tris[t])
                d = np.linalg.norm(np.einsum('nk,nkd->nd', bary, self._tris[t]) - q, axis=1)
                better = d < best
                best[better] = d[better]
                uv[better] = np.einsum('nk,nkd->nd', bary, self.UV[t])[better]
                which[better] = self.src[t][better]
            for s, tex in enumerate(self.tex):
                m = which == s
                if not m.any():
                    continue
                h, w = tex.shape[:2]
                x, y = uv[m, 0] * w - 0.5, (1.0 - uv[m, 1]) * h - 0.5
                x0, y0 = np.clip(np.floor(x).astype(int), 0, w - 2), np.clip(np.floor(y).astype(int), 0, h - 2)
                fx, fy = np.clip(x - x0, 0, 1)[:, None], np.clip(y - y0, 0, 1)[:, None]
                t8 = tex.astype(float) / 255
                out[lo:lo + 200000][m] = (t8[y0, x0] * (1 - fx) * (1 - fy) + t8[y0, x0 + 1] * fx * (1 - fy) + t8[y0 + 1, x0] * (1 - fx) * fy
                                          + t8[y0 + 1, x0 + 1] * fx * fy)
        return out.reshape(np.asarray(points).shape)


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def placed(P):
    """The thing's points (its own units) where they stand in the chair, and each one's wing (+1, -1, 0)."""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    wing = np.where((np.abs(x) > ROOT) & (y > CUT + 0.03), np.sign(x), 0.0)
    ax = np.abs(x)
    out = np.empty_like(P)
    out[:, 0] = np.where(wing != 0, np.sign(x) * (ROOT + (ax - ROOT) * FOLD), x) * WIDE
    out[:, 1] = SEAT + (y - CUT) * TALL
    out[:, 2] = (z + 0.09) * DEEP + BACK + np.where(wing != 0, WING_BACK, 0.0)
    taper = 1.0 - (1.0 - TOP_DEEP) * _smooth(1.0, 1.3, out[:, 1])  # (shallower toward its top: its back off the chair's as it is
    out[:, 2] = np.where(wing == 0, TOP_FRONT + (out[:, 2] - TOP_FRONT) * taper, out[:, 2])  # thrown back; its front kept)
    half, foot, top, behind = FACE
    k = _smooth(half + 0.04, half, np.abs(out[:, 0])) * _smooth(foot - 0.04, foot, out[:, 1]) * _smooth(top + 0.04, top, out[:, 1])
    out[:, 2] = np.where(out[:, 2] > behind, out[:, 2] + (behind - out[:, 2]) * k, out[:, 2])  # (pressed back behind the face)
    return out, wing


def unfolded(p, wing):
    """Where each wing point was before its span was drawn in (the `spread` morph's goal), as placed: (N, 3)."""
    out = p.copy()
    ax = np.abs(p[:, 0]) / WIDE
    out[:, 0] = np.where(wing != 0, np.sign(p[:, 0]) * (ROOT + (ax - ROOT) / FOLD) * WIDE, p[:, 0])
    out[:, 2] = np.where(wing != 0, p[:, 2] - WING_BACK, p[:, 2])
    return out


def made(sk=None):
    """The grafted body (built once). `sk`: the second body's skeleton, whose names the first body's points are weighted over to tell
    which of them stay."""
    if _MADE:
        return _MADE[0]
    a = first.made()
    names = list(sk.names)
    wa = first.weights(names, sk)
    owner = np.array(names)[wa.argmax(1)]
    drop = np.isin(owner, DROPPED)
    keep_a = ~drop
    ta = a.T[keep_a[a.T].all(1)]
    b = tripo.Body('whisperer_thing', THING_HIGH)
    keep_b = (b.P[:, 1] >= CUT) & ((b.P[:, 1] >= SIDE_CUT) | (np.abs(b.P[:, 0]) <= ROOT))
    tb = b.T[keep_b[b.T].all(1)]
    pb, wing = placed(b.P)
    ia, ib = np.cumsum(keep_a) - 1, np.cumsum(keep_b) - 1
    na = int(keep_a.sum())
    P = np.concatenate([a.P[keep_a], pb[keep_b]])
    T = np.concatenate([ia[ta], na + ib[tb]])
    uva, uvb = a.UV.reshape(len(a.T), 3, 2), b.UV.reshape(len(b.T), 3, 2)
    UV = np.concatenate([uva[keep_a[a.T].all(1)], uvb[keep_b[b.T].all(1)]])
    src = np.concatenate([np.zeros(len(ta), int), np.ones(len(tb), int)])
    g = Graft(P, T, UV, src, [a.tex, b.tex], np.concatenate([np.zeros(na), wing[keep_b]]),
              np.concatenate([np.zeros(na, bool), np.ones(int(keep_b.sum()), bool)]))
    g.first_w = wa[keep_a]
    _MADE.append(g)
    return g


def weights(names, sk):
    """Each point's weights over `names` (N, B): the first body's points as the first body weighs them; the thing's bulk on the trunk's
    bones (the gown's breast's, which in this body hold the thing: belly, chest, neck, head, eased into each other up it); each wing
    wholly its own bone."""
    g = made(sk)
    w = np.zeros((len(g.P), len(names)))
    na = len(g.first_w)
    w[:na] = g.first_w
    col = {n: k for k, n in enumerate(names)}
    p = g.P[na:]
    wing = g.wing[na:]
    y = p[:, 1]
    up = [('belly', -1.0), ('chest', 0.8), ('neck', 0.99), ('head', 1.08)]
    share = []
    for k, (n, at) in enumerate(up):
        lo = _smooth(at - 0.04, at + 0.04, y) if k else np.ones(len(y))
        hi = _smooth(up[k + 1][1] - 0.04, up[k + 1][1] + 0.04, y) if k + 1 < len(up) else np.zeros(len(y))
        share.append(lo * (1 - hi))
    share = np.stack(share, 1)
    share /= share.sum(1, keepdims=True)
    rows = np.arange(na, len(g.P))
    for k, (n, _) in enumerate(up):
        w[rows, col[n]] = np.where(wing == 0, share[:, k], 0.0)
    w[rows[wing > 0], col['wingL']] = 1.0
    w[rows[wing < 0], col['wingR']] = 1.0
    return w
