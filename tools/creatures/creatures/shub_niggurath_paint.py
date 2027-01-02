"""
Shub-Niggurath's page (docs/creature_models/shub_niggurath.md, Phase 20b): the colours Tripo AI made each piece with, found again where that piece was laid
(shells.py `coloured`; the author's rule, docs/DECISIONS.md 2026-12-24), the light it painted in taken out and the five brought to one look: black hair,
brown where it is burnt, hoofs of old horn, grey lips. Laid over that, only what the tale asks: she is nearly nothing in every fold and beneath, and the
throats have no colour in them. No eye, and nothing glows. Her vapour's page is made here.

Since 2026-12-28 she wears the generator's own pictures (shub_niggurath_wear.py, mends/shub_niggurath.py), the dark in her folds and throats as it came. Of
these only her vapour's page is seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import mesh_ops
import shub_niggurath_pieces as pieces
import shub_niggurath_rig as rig_
import shub_niggurath_whole as whole
from shub_niggurath_pieces import smooth
from shells import STAYS, coloured


def _hex(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255]) / 255


NIGHT, THROAT = _hex(0x0e0b0a), _hex(0x070505)
SOOT, DARKER = _hex(0x1d1b1e), _hex(0x09080a)
BURNT = (0.190, 0.158, 0.132)  # black hair, brown where it is burnt
OWN = {  # how light the middle of each piece is, how far about a point (piece heights) its broad light is judged, and how strong a colour is let stand
    'mass': dict(middle=0.160, reach=0.22, most=0.09, cast=BURNT), 'leg': dict(middle=0.155, reach=0.16, most=0.09, cast=BURNT), 'rope': dict(middle=0.145, reach=0.12, most=0.08, cast=BURNT),
    'root': dict(middle=0.145, reach=0.12, most=0.08, cast=BURNT), 'horn': dict(middle=0.170, reach=0.30, most=0.09), 'mouth': dict(middle=0.175, reach=0.22, most=0.09, cast=(0.182, 0.160, 0.142))}


def _over(col, to, share):
    return col + (to - col) * np.clip(share, 0.0, 1.0)[:, None]


def _pieces(surf):
    """The number of the shell each texel is of: the mesh's connected shells (its points welded), each the piece its points lie by."""
    lod = surf.lod
    _, at = np.unique(np.round(lod['pos'], 5), axis=0, return_inverse=True)
    at = at.ravel()
    tris = at[lod['tris']]
    a, b = np.concatenate([tris[:, 0], tris[:, 1]]), np.concatenate([tris[:, 1], tris[:, 2]])
    label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(at.max() + 1, at.max() + 1)), directed=False)[1][at]
    of = whole.told(lod['pos'])[0]
    votes = np.zeros((label.max() + 1, of.max() + 1), np.float32)
    np.add.at(votes, (label, of), 1.0)
    mine = votes.argmax(1)[label]
    names = np.full(surf.mask.shape, -1)
    names[surf.mask] = mine[lod['tris'][surf.tri[surf.mask], 0]]
    return names


def _raw(p, kind, place):
    """Where each texel was on its piece as generated, and which way it faced there."""
    q, t = pieces.whole('rope' if kind == 'root' else kind)[:2]
    d, i = cKDTree(place(q)).query(p, k=4)
    w = 1.0 / (d + 0.004)
    w = (w / w.sum(1, keepdims=True))[:, :, None]
    n = mesh_ops.normals(np.asarray(q, float), np.asarray(t, int))
    return (q[i] * w).sum(1), (n[i] * w).sum(1)


def _folds(col, ao, share):
    return _over(col, NIGHT, share * smooth(0.62, 0.25, ao))


def _mass(p, n, ao, raw, col):
    under = smooth(5.2, 2.6, p[:, 1]) * smooth(0.35, -0.45, n[:, 1])  # the dark of her underside
    return _over(_folds(col, ao, 0.8), NIGHT * 0.6, 0.88 * under)


def _mouth(p, n, ao, raw, col):
    within = smooth(0.19, 0.25, raw[:, 2]) * smooth(0.34, 0.42, raw[:, 1]) * smooth(0.80, 0.70, raw[:, 1])  # (between the lips and behind them)
    return _over(_folds(col, ao, 0.6), THROAT, 0.96 * smooth(0.50, 0.24, ao) * within)


def paint(surf, kit, skin, mod, sk):
    page = np.zeros(surf.pos.shape)
    which = _pieces(surf)
    for k, (_, kind, place, _) in enumerate(whole.laid()):
        m = surf.mask & (which == k)
        if not m.any():
            continue
        p, n, ao = surf.pos[m], surf.nrm[m], surf.ao[m]
        raw, faced = _raw(p, kind, place)
        col, _ = coloured(pieces.piece('rope' if kind == 'root' else kind)[:3], raw, faced, **STAYS, **OWN[kind])
        if kind == 'mass':
            page[m] = _mass(p, n, ao, raw, col)
        elif kind == 'mouth':
            page[m] = _mouth(p, n, ao, raw, col)
        else:
            page[m] = _folds(col, ao, 0.7)
    return np.clip(page, 0.0, 1.0), np.zeros(surf.mask.shape)


def veils(ribs, page, seed=20):
    """The vapour's page: (S, S, 3) colour, (S, S) how far lit of itself (nowhere), and which texels any ribbon covers."""
    rgb, glow, mask = np.zeros((page, page, 3)), np.zeros((page, page)), np.zeros((page, page), bool)
    rng = np.random.default_rng(seed)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0, x1, y1 = (int(round(v * page + s)) for v, s in ((u0, -0.5), (v0, -0.5), (u1, 0.5), (v1, 0.5)))
        w, h = x1 - x0, y1 - y0
        X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        billow = np.zeros((h, w))
        for k in range(1, 5):
            a, b, c = rng.uniform(2.0, 4.0) * k, rng.uniform(1.5, 3.0) * k, rng.uniform(0, 6.3)
            billow += np.sin(a * X * 3.1 + 1.7 * np.sin(b * Y * 2.3 + c) + c) * np.cos(b * Y * 3.1 + c) / k
        t = np.clip(0.5 + 0.30 * billow, 0.0, 1.0)[..., None]
        rgb[y0:y1, x0:x1] = np.clip(DARKER + (SOOT - DARKER) * t + rng.normal(0, 0.012, (h, w))[..., None], 0, 1)
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
