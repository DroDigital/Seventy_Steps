"""
Shub-Niggurath's page (docs/creature_models/shub_niggurath.md, Phase 20b). What Tripo AI painted on each piece is found again where that piece was
laid, and kept for its lights and darks and the lie of its hair; the colours are the sheet's: the black-brown of wet bark and burnt hair, darker
in every fold and nearly nothing beneath; wet low down and dry above, "for the top of her has never been rained on"; her young show as a dull
stretched skin where the hair is thin; hoofs like old split horn; grey lips about a throat with no colour in it. No eye, and nothing glows.
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import shub_niggurath_pieces as pieces
import shub_niggurath_rig as rig_
import shub_niggurath_whole as whole
import tripo_paint as tp
from shub_niggurath_pieces import smooth


def _hex(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255]) / 255


BARK, BURNT, NIGHT = _hex(0x43352a), _hex(0x5a402b), _hex(0x0e0b0a)  # wet bark, the burnt ends of the hair, and the folds
ASH, WET = _hex(0x4a4642), _hex(0x7d8a92)  # dry, up where it is cloud; and the light on what is wet
SKIN, VEIN = _hex(0x51403a), _hex(0x2a1b1c)  # what is stretched over her young
ROOT, SPLIT = _hex(0x3f3124), _hex(0x17110d)  # the ropes, and between their strands
HORN, CRACK, EDGE = _hex(0x5f5646), _hex(0x1b1612), _hex(0x8b8270)  # a hoof
LIP, GUM, TOOTH, THROAT = _hex(0x77706c), _hex(0x3b2a2a), _hex(0x8d8468), _hex(0x070505)
SOOT, DARKER = _hex(0x1d1b1e), _hex(0x09080a)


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
    """Where each texel was on its piece as generated."""
    q = pieces.whole('rope' if kind == 'root' else kind)[0]
    d, i = cKDTree(place(q)).query(p, k=4)
    w = 1.0 / (d + 0.004)
    return (q[i] * (w / w.sum(1, keepdims=True))[:, :, None]).sum(1)


def _own(raw, kind):
    """The piece's own light and dark there about its middle one (0.3 to 1.5: the glints Tripo AI baked into the hair drawn in, or she is speckled
    all over), and its own colour."""
    P, _, rgb = pieces.piece('rope' if kind == 'root' else kind)[:3]
    d, i = cKDTree(P).query(raw, k=14)
    w = 1.0 / (d + 0.003)
    w /= w.sum(1, keepdims=True)
    lum = tp.luma(rgb)
    return np.clip(((lum[i] * w).sum(1) / max(float(np.median(lum)), 1e-3)) ** 0.6, 0.3, 1.5), (rgb[i] * w[:, :, None]).sum(1)


def _hair(p, n, ao, lum, mist, dry):
    """Matted hair: burnt at the ends of its locks, ash where it is dry, nearly nothing in the folds."""
    col = _over(np.tile(BARK, (len(p), 1)), BURNT, 0.40 * smooth(0.42, 0.68, mist(0.55, 3)) * smooth(0.95, 1.4, lum))
    col = _over(col, ASH, 0.60 * dry * smooth(0.35, 0.65, mist(0.35, 5)))
    strand = mist(5.0, 9, p * [1.0, 0.16, 1.0]) * (up := smooth(0.75, 0.25, np.abs(n[:, 1]))) + 0.5 * (1.0 - up)  # (it all hangs; on a flat top it would be spots)
    col = col * 0.66 * (0.16 + 0.84 * lum ** 1.3)[:, None] * (0.80 + 0.36 * smooth(0.30, 0.70, strand))[:, None]
    col = _over(col, NIGHT, 0.85 * smooth(0.62, 0.25, ao) + 0.45 * smooth(0.75, 0.4, lum))
    shine = smooth(1.15, 1.5, lum) * smooth(0.50, 0.70, strand) * smooth(-0.35, 0.5, n[:, 1])
    return _over(col, WET, 0.22 * shine * (1.0 - dry))


def _mass(p, n, ao, mist, raw):
    lum, _ = _own(raw, 'mass')
    col = _hair(p, n, ao, lum, mist, smooth(8.0, 14.5, p[:, 1]))
    knots = np.array([rig_.mass_place(np.asarray(c, float)) for c, _ in rig_.YOUNG])
    near = np.linalg.norm(p[:, None] - knots[None], axis=2).min(1)
    skin = smooth(2.6, 1.3, near + 1.6 * (mist(0.9, 21) - 0.5)) * smooth(0.85, 1.25, lum + 0.5 * mist(2.0, 23))
    col = _over(col, _over(np.tile(SKIN, (len(p), 1)), VEIN, 0.8 * smooth(0.55, 0.66, 1.0 - np.abs(2.0 * mist(1.4, 25) - 1.0))) * (0.36 + 0.40 * np.minimum(lum, 1.5))[:, None], 0.55 * skin)
    under = smooth(5.2, 2.6, p[:, 1]) * smooth(0.35, -0.45, n[:, 1])  # the dark of her underside
    return _over(col, NIGHT * 0.6, 0.88 * under)


def _leg(p, n, ao, mist, raw):
    lum, _ = _own(raw, 'leg')
    col = _hair(p, n, ao, lum, mist, np.zeros(len(p)))
    shank = smooth(0.50, 0.36, raw[:, 1]) * smooth(0.45, 0.62, mist(1.4, 31))
    col = _over(col, SKIN * 0.6 * np.ones((len(p), 1)) * (0.5 + 0.5 * np.minimum(lum, 1.5))[:, None], 0.45 * shank)
    hoof = smooth(0.128, 0.104, raw[:, 1] + 0.10 * (raw[:, 2] - 0.02) + 0.020 * (mist(3.0, 33) - 0.5))
    grain = smooth(0.40, 0.62, mist(9.0, 35, p * [1.0, 0.10, 1.0]))
    horn = _over(np.tile(HORN, (len(p), 1)), CRACK, 0.75 * grain + 0.5 * smooth(0.03, 0.0, raw[:, 1]))
    rings = 0.5 + 0.5 * np.sin(2 * np.pi * (70.0 * raw[:, 1] + 1.5 * mist(2.0, 37)))
    horn = _over(horn, EDGE, 0.35 * smooth(0.7, 1.0, rings) * (1.0 - grain)) * (0.45 + 0.55 * np.minimum(lum, 1.6))[:, None]
    return _over(col, horn * (0.5 + 0.5 * ao)[:, None], hoof)


def _rope(p, n, ao, mist, raw, kind):
    lum, _ = _own(raw, kind)
    col = _over(np.tile(ROOT, (len(p), 1)), BURNT, 0.3 * smooth(0.45, 0.7, mist(1.6, 41)))
    col = _over(col, BARK * 0.8, smooth(0.22, 0.06, raw[:, 1]))
    col = _over(col * 0.72 * (0.30 + 0.70 * lum ** 1.2)[:, None], SPLIT, 0.7 * smooth(0.8, 0.45, lum) + 0.4 * smooth(0.6, 0.3, ao))
    return _over(col, WET, 0.24 * smooth(1.15, 1.5, lum) * smooth(-0.2, 0.6, n[:, 1]))


def _mouth(p, n, ao, mist, raw):
    lum, own = _own(raw, 'mouth')
    hair = _hair(p, n, ao, lum, mist, 0.3 * np.ones(len(p)))
    pale = smooth(0.24, 0.36, tp.luma(own)) * smooth(0.19, 0.25, raw[:, 2]) * smooth(0.34, 0.42, raw[:, 1]) * smooth(0.80, 0.70, raw[:, 1])
    lips = np.maximum(pale, 0.75 * smooth(0.29, 0.35, raw[:, 2]) * smooth(0.36, 0.44, raw[:, 1]) * smooth(0.76, 0.66, raw[:, 1]))
    flesh = _over(np.tile(LIP, (len(p), 1)), GUM, 0.55 * smooth(0.45, 0.65, mist(3.0, 51))) * (0.35 + 0.65 * np.minimum(lum, 1.4))[:, None]
    col = _over(hair, flesh, lips)
    red = own[:, 0] - own[:, 2]
    tooth = smooth(0.42, 0.56, tp.luma(own)) * smooth(0.02, 0.09, red) * lips
    col = _over(col, TOOTH * np.ones((len(p), 1)) * (0.4 + 0.5 * np.minimum(lum, 1.3))[:, None], 0.75 * tooth)
    return _over(col, THROAT, np.maximum(0.96 * smooth(0.50, 0.24, ao), 0.9 * smooth(0.20, 0.11, tp.luma(own)) * lips))


def _mist(p, per_metre, seed, octaves=3):
    """Smooth noise at points of the body's own space, 0..1 (paint.Kit.noise, for a few points at a time)."""
    from paint import _value_noise
    out, amp, total = np.zeros(len(p)), 1.0, 0.0
    for o in range(octaves):
        out += amp * _value_noise((p * per_metre * 2 ** o)[None], seed + 17 * o)[0]
        total += amp
        amp *= 0.5
    return out / total


def paint(surf, kit, skin, mod, sk):
    page = np.zeros(surf.pos.shape)
    which = _pieces(surf)
    for k, (_, kind, place, _) in enumerate(whole.laid()):
        m = surf.mask & (which == k)
        if not m.any():
            continue
        p, n, ao = surf.pos[m], surf.nrm[m], surf.ao[m]

        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        raw = _raw(p, kind, place)
        if kind == 'mass':
            page[m] = _mass(p, n, ao, mist, raw)
        elif kind == 'horn':
            page[m] = _hair(p, n, ao, _own(raw, 'horn')[0], mist, np.ones(len(p)))
        elif kind == 'leg':
            page[m] = _leg(p, n, ao, mist, raw)
        elif kind == 'mouth':
            page[m] = _mouth(p, n, ao, mist, raw)
        else:
            page[m] = _rope(p, n, ao, mist, raw, kind)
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
