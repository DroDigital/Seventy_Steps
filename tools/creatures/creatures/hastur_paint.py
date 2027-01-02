"""
Hastur's page (docs/creature_models/hastur.md, Phase 18c). The skin Tripo AI painted on each piece is found again where that piece was laid
(hastur_whole.cloud) and kept for its lights and darks; the colours are the tale's and the sheet's: a dull old yellow, brown toward the hem and black at
its edge, with stains of sea green, rose and violet in the folds and on the inner cloth, "the fantastic colours of his tattered mantle"; hands
grey-black; a face white as chalk with nothing in its eyes; the dark in the hood; and a black clasp with the game's own Yellow Sign on it in gold,
three arms curling out of one heart (render/shotShapesWork.ts, `sign`). Only the light at the end of the way down is lit of itself.

Since 2026-12-28 he wears the generator's own pictures (hastur_wear.py), and the stains, the face's sockets and the Sign are drawn on those
(mends/hastur.py). Of this page only the dark in the hood and the light within the mantle are seen; the rest is only what build.py lays on the undressed
model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import hastur_rig as rig_
import hastur_whole as whole
import tripo_paint as tp
from hastur_cut import smooth
from rhan_tegoth_paint import _hex, _mist, _near, _over, _soft

YELLOW, OCHRE, BROWN, BLACK = _hex(0xb29c42), _hex(0x8a702e), _hex(0x4a381c), _hex(0x15100b)  # (a little to the green of what is meant: Yuggoth's own light is rose)
GREEN, ROSE, VIOLET = _hex(0x47766a), _hex(0x8f4a44), _hex(0x5d4a7c)
HAND, NAIL = _hex(0x4b4a4c), _hex(0x141214)
CHALK, HOLLOW, ASH = _hex(0xcfcabb), _hex(0x0d0b0b), _hex(0x807a70)
DARK = _hex(0x050407)
JET, GOLD, PALE = _hex(0x100e10), _hex(0xc09a34), _hex(0xe8d08a)
LIGHT = _hex(0xe8cc7e)
PALLOR = 0.30  # how far the face is seen without a light on it
STAINS = {'s0': (GREEN, 0.55), 's1': (ROSE, 0.55), 's2': (VIOLET, 0.60), 's3': (OCHRE, 0.30), 't0': (VIOLET, 0.50), 't1': (GREEN, 0.50)}
EYES = ((-0.158, 0.545), (0.170, 0.548))  # on the face as it was generated
MOUTH = (0.020, 0.246)


def _lum(cloud, i, w):
    lum = tp.luma(cloud[2])
    return (lum[i] * w).sum(1) / max(float(np.median(lum)), 1e-3)


def _read(p, n, cloud, facing=0.03):
    """The generated piece's own light and dark at each texel, and where on it that is."""
    i, w = _near(p, n, cloud, facing=facing)
    return np.clip(_lum(cloud, i, w), 0.2, 2.2), (cloud[3][i] * w[:, :, None]).sum(1)


def _woven(p, mist):
    """The weave and the wear of the cloth: a light and dark that goes down it."""
    return 0.86 + 0.28 * mist(9.0, 11, p * [1.0, 0.16, 1.0])


def _stained(col, lum, mist, first=((GREEN, 21, 0.46), (ROSE, 23, 0.52), (VIOLET, 25, 0.50))):
    """The colours that are seen from near: in the folds first."""
    fold = 0.35 + 0.65 * smooth(1.05, 0.65, lum)
    for colour, seed, most in first:
        col = _over(col, colour, most * fold * smooth(0.54, 0.72, mist(0.75, seed)))
    return col


def _robe(p, n, ao, mist, cloud):
    lum, _ = _read(p, n, cloud)
    col = _over(np.tile(YELLOW, (len(p), 1)), OCHRE, 0.75 * smooth(0.40, 0.66, mist(1.3, 5)))
    col = _stained(col, lum, mist)
    y = p[:, 1] + 0.9 * (mist(1.1, 7) - 0.5)
    col = _over(col, BROWN, 0.88 * smooth(2.7, 0.35, y))
    edge = p[:, 1] + 0.35 * (mist(3.0, 9) - 0.5)
    col = _over(col, BLACK, 0.92 * smooth(0.55, 0.10, edge))
    hood = smooth(5.55, 5.9, p[:, 1])
    rim = hood * smooth(0.60, 0.90, p[:, 2]) * smooth(0.46, 0.28, np.abs(p[:, 0]) - 0.10 * smooth(6.6, 6.0, p[:, 1])) * smooth(6.95, 6.6, p[:, 1])
    col = _over(col, BROWN * 0.6, 0.45 * rim)
    inside = (hood > 0.5) & (np.einsum('ij,ij->i', n, p - [0.0, 6.15, 0.25]) < -0.05) & (np.hypot(p[:, 0], 0.7 * (p[:, 1] - 6.1)) < 0.44) & (p[:, 2] < 0.85)
    col = np.where(inside[:, None], DARK, col)
    return col * _soft(lum, 0.72, 1.40) * _woven(p, mist)[:, None] * (0.45 + 0.55 * ao)[:, None]


def _band(p, n, mist, cloud, kind, deep=0.0):
    """A tatter by its place in its own band: `deep` how far within the mantle it hangs."""
    lum, at = _read(p, n, cloud, 0.0)
    v, w = np.clip(at[:, 2], 0.0, 1.0), np.abs(at[:, 3])
    col = _over(np.tile(YELLOW, (len(p), 1)), OCHRE, 0.7 * smooth(0.40, 0.64, mist(1.6, 31)))
    stain, most = STAINS.get(kind, (VIOLET, 0.5))
    col = _over(col, stain, most * smooth(0.44, 0.66, mist(0.9, 33, np.column_stack([at[:, 3] * 0.35, v * 6.0, np.zeros(len(v))]))))
    down = v + 0.16 * (mist(2.2, 37) - 0.5)
    col = _over(col, BROWN, 0.90 * smooth(0.30, 0.86, down))
    edge = w + 0.22 * (mist(6.0, 39) - 0.5)
    col = _over(col, BROWN * 0.7, 0.75 * smooth(0.60, 0.92, edge))
    col = _over(col, BLACK, 0.92 * np.maximum(smooth(0.86, 1.0, edge), smooth(0.88, 1.0, down)))
    return col * _soft(lum, 0.70, 1.40) * (1.0 - deep) * _woven(p, mist)[:, None]


def _hand(p, n, ao, mist, cloud):
    lum, raw = _read(p, n, cloud, 0.02)
    col = _over(np.tile(HAND, (len(p), 1)), _hex(0x2a282b), 0.6 * smooth(0.40, 0.66, mist(5.0, 41)))
    tips = np.min([np.linalg.norm(raw[:, :2] - np.asarray(t)[:2], axis=1) for t in rig_.TIP.values()], 0)
    col = _over(col, NAIL, 0.85 * smooth(0.13, 0.03, tips))
    col = _over(col, BLACK, 0.7 * smooth(0.30, 0.10, raw[:, 1]))  # (it is lost in its sleeve)
    return col * _soft(lum, 0.80, 1.7) * (0.5 + 0.5 * ao)[:, None]


def _face(p, n, mist, cloud):
    lum, raw = _read(p, n, cloud, 0.02)
    x, y = raw[:, 0], raw[:, 1]
    col = _over(np.tile(CHALK, (len(p), 1)), ASH, 0.35 * smooth(0.45, 0.70, mist(7.0, 51)))
    for ex, ey in EYES:
        r = np.hypot((x - ex) / 0.098, (y - ey) / 0.062)
        col = _over(col, ASH * 0.55, 0.62 * smooth(1.9, 0.9, r))
        col = _over(col, HOLLOW, 0.97 * smooth(1.05, 0.72, r))
    mx, my = MOUTH
    line = np.abs(y - my - 0.012 * np.cos((x - mx) * 22.0))
    col = _over(col, HOLLOW, 0.75 * smooth(0.016, 0.004, line) * smooth(0.145, 0.105, np.abs(x - mx)))
    crack = 1.0 - np.abs(2.0 * mist(5.0, 57) - 1.0)
    col = _over(col, ASH * 0.5, 0.55 * smooth(0.965, 0.995, crack))
    col = _over(col, DARK, smooth(0.16, 0.02, raw[:, 2] + 0.10 * smooth(0.2, 0.6, y)))  # (its edge goes into the dark)
    return col * _soft(lum, 0.80, 1.25)


def _sign(p, mist):
    q = (p - rig_.SIGN)[:, :2] / 0.21
    r, a = np.hypot(q[:, 0], q[:, 1]), np.arctan2(q[:, 1], q[:, 0])
    col = np.tile(JET, (len(p), 1)) * (0.8 + 0.5 * mist(14.0, 61))[:, None]
    gold = _over(np.tile(GOLD, (len(p), 1)), BROWN, 0.55 * smooth(0.5, 0.75, mist(20.0, 63)))
    k = 1.30  # (the Sign's own size on the disc)
    for arm in range(3):
        turn = 2 * np.pi * arm / 3 + np.pi / 2
        i = np.clip((r * k - 0.2) / 0.22, 0.0, 4.0)
        off = np.abs((a - turn - 0.34 * i + np.pi) % (2 * np.pi) - np.pi) * r
        wide = 0.120 - 0.016 * i
        col = _over(col, gold, smooth(wide + 0.03, wide - 0.02, off) * smooth(1.12, 1.04, r * k) * smooth(0.05, 0.18, r))
        end = np.array([np.cos(turn + 4 * 0.34), np.sin(turn + 4 * 0.34)]) * 1.08 / k
        col = _over(col, PALE, smooth(0.13, 0.08, np.linalg.norm(q - end, axis=1)))
    col = _over(col, PALE, smooth(0.23, 0.17, r))
    return _over(col, gold, smooth(0.91, 0.95, r))


def paint(surf, kit, skin, mod, sk):
    from rhan_tegoth_paint import coo_matrix, connected_components, cKDTree
    page, glow = np.zeros(surf.pos.shape), np.zeros(surf.mask.shape)
    lod = surf.lod
    _, at = np.unique(np.round(lod['pos'], 5), axis=0, return_inverse=True)
    at = at.ravel()
    tris = at[lod['tris']]
    a, b = np.concatenate([tris[:, 0], tris[:, 1]]), np.concatenate([tris[:, 1], tris[:, 2]])
    label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(at.max() + 1, at.max() + 1)), directed=False)[1][at]
    shells = whole.meshes()
    tree, of = cKDTree(np.concatenate([s[1] for s in shells])), np.repeat(np.arange(len(shells)), [len(s[1]) for s in shells])
    votes = np.zeros((label.max() + 1, len(shells)), np.float32)
    np.add.at(votes, (label, of[tree.query(lod['pos'])[1]]), 1.0)
    mine = votes.argmax(1)[label]
    which = np.full(surf.mask.shape, -1)
    which[surf.mask] = mine[lod['tris'][surf.tri[surf.mask], 0]]
    clouds = whole.cloud()
    for k in np.unique(which[surf.mask]):
        m = which == k
        p, n, ao, (name, _, _, kin) = surf.pos[m], surf.nrm[m], surf.ao[m], shells[k]

        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        if name == 'robe':
            page[m] = _robe(p, n, ao, mist, clouds[name])
        elif name == 'dark':
            page[m] = np.tile(DARK, (len(p), 1)) * (0.6 + 0.8 * mist(3.0, 71))[:, None]
        elif name == 'face':
            page[m] = _face(p, n, mist, clouds[name])
            glow[m] = PALLOR * smooth(0.12, 0.45, page[m].mean(1))  # (as his face comes up the light goes out of the place: by the lantern alone, six metres below, it was not seen)
        elif name == 'sign':
            page[m] = _sign(p, mist)
        elif kin == 'hand':
            page[m] = _hand(p, n, ao, mist, clouds[name])
        elif kin == 'sleeve':
            page[m] = _sleeve(p, n, mist, clouds[name])
        elif name == 'light':
            v = _read(p, n, clouds[name], 0.0)[1]
            tall = smooth(0.05, 0.40, v[:, 2]) * (1.0 - 0.80 * smooth(0.45, 1.0, v[:, 2]))  # (it comes up at the breast and dies toward the ground)
            shafts = 0.55 + 0.70 * mist(5.0, 81, p * [1.0, 0.10, 1.0])  # (as it falls between the torn cloth)
            core = np.exp(-(v[:, 3] / 0.70) ** 2) * tall * shafts
            page[m] = _over(np.tile(BROWN * 0.45, (len(p), 1)), LIGHT, smooth(0.06, 0.80, core))
            own = 0.92 * smooth(0.10, 0.85, core)
            glow[m] = np.where(own > 0.04, np.maximum(own, 0.34), 0.0)  # (its faintest edge is still its own colour and not the face's: `FAINT`)
        else:
            deep = {'in0': 0.38, 'in1': 0.62, 'in2': 0.78}.get(kin, 0.0)
            page[m] = _band(p, n, mist, clouds[name], kin, deep)
    return np.clip(page, 0.0, 1.0), glow


def _sleeve(p, n, mist, cloud):
    lum, raw = _read(p, n, cloud)
    down = 1.0 - raw[:, 1]
    col = _over(np.tile(YELLOW, (len(p), 1)), OCHRE, 0.7 * smooth(0.40, 0.66, mist(1.5, 91)))
    col = _stained(col, lum, mist, ((GREEN, 93, 0.45), (VIOLET, 95, 0.50)))
    d = down + 0.18 * (mist(2.0, 97) - 0.5)
    col = _over(col, BROWN, 0.85 * smooth(0.45, 0.95, d))
    col = _over(col, BLACK, 0.90 * smooth(0.90, 1.0, d))
    return col * _soft(lum, 0.70, 1.40) * _woven(p, mist)[:, None]
