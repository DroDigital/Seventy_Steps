"""
Hastur's page (docs/creature_models/hastur.md, Phase 18c). Each piece wears the texture Tripo AI painted on it, as it was made (tripo_colours.own; the
author, 2026-12-24), found again where that piece was laid (hastur_whole.cloud): the robe's "faded dirty old yellow like tarnished gold, brown and black
toward the hem", the strips going brown and near black at their ragged ends, the sleeves, the grey-black hands with their dark nails, the chalk face. The
light painted in is evened and the brightest held. Robe, strips and sleeves were painted three yellows: they are balanced to one cloth between them
(tripo_match.py), of one brightness. Painted still: "thin stains of other colours, sea green, rose, violet", in the folds and on the inner cloth, "the
fantastic colours of his tattered mantle", and the black at the hem's very edge, "as if it had stood in water"; what the face has not, two empty hollows,
a line for a mouth, a crack or two; the dark in the hood; and a black clasp with the game's own Yellow Sign on it in gold, three arms curling out of one
heart (render/shotShapesWork.ts, `sign`). Only the light at the end of the way down is lit of itself, and the face a little.
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import hastur_rig as rig_
import hastur_whole as whole
import tripo_colours as colours
import tripo_match as match
import tripo_page as page_
from hastur_cut import smooth
from rhan_tegoth_paint import _hex, _mist, _over

CLOTH, FLESH, WHITE = 0.33, 0.155, 0.60  # the middle brightness of the mantle, the hands and the face
PANEL = 0.36  # and of the strip as it was generated, its brown end with it
ONE = 0.8  # how far each kind of cloth is balanced to the one between them
BROWN, BLACK = _hex(0x4a381c), _hex(0x15100b)
GREEN, ROSE, VIOLET, OCHRE = _hex(0x47766a), _hex(0x8f4a44), _hex(0x5d4a7c), _hex(0x8a702e)
HOLLOW, ASH = _hex(0x0d0b0b), _hex(0x807a70)
DARK = _hex(0x050407)
JET, GOLD, PALE = _hex(0x100e10), _hex(0xc09a34), _hex(0xe8d08a)
LIGHT = _hex(0xe8cc7e)
PALLOR = 0.30  # how far the face is seen without a light on it
STAINS = {'s0': (GREEN, 0.28), 's1': (ROSE, 0.30), 's2': (VIOLET, 0.28), 's3': (OCHRE, 0.30), 't0': (VIOLET, 0.28), 't1': (GREEN, 0.28)}
EYES = ((-0.158, 0.545), (0.170, 0.548))  # on the face as it was generated
MOUTH = (0.020, 0.246)


def _one_cloth(clouds):
    """The hue between the three kinds of cloth as they were generated."""
    casts = [match.cast(clouds[k][2]) for k in ('robe', 's00', 'sleeveL')]
    return np.mean(casts, axis=0)


def _worn(p, n, cloud, middle, reach=0.5, share=0.5, facing=0.03, top=2.0, cloth=None):
    """The generated colour at each texel, evened and held, balanced to the one `cloth` if given; how light it is against its middle; where on it that is."""
    col, rel, at = colours.own(p, n, cloud, middle, reach=reach, share=share, knee=1.35, top=top, facing=facing)
    if cloth is not None:
        col = match.matched(col, match.cast(cloud[2]), cloth, ONE)
    return col, rel, at


def _stain(col, colour, share):
    """A stain in the cloth: its hue taken, its light and dark kept, a little darker."""
    share = np.clip(share, 0.0, 1.0)
    return page_.toward(col, colour, share) * (1.0 - 0.2 * share)[:, None]


def _stained(col, rel, mist, first=((GREEN, 21, 0.42), (ROSE, 23, 0.45), (VIOLET, 25, 0.45))):
    """The colours that are seen from near: in the folds first."""
    fold = 0.30 + 0.70 * smooth(1.05, 0.65, rel)
    for colour, seed, most in first:
        col = _stain(col, colour, most * fold * smooth(0.54, 0.72, mist(0.75, seed)))
    return col


def _robe(p, n, ao, mist, cloud, cloth):
    col, rel, _ = _worn(p, n, cloud, CLOTH, cloth=cloth)
    col = _stained(col, rel, mist)
    y = p[:, 1] + 0.9 * (mist(1.1, 7) - 0.5)
    col = _stain(col, BROWN, 0.75 * smooth(2.4, 0.35, y)) * (1.0 - 0.35 * smooth(1.8, 0.2, y))[:, None]
    edge = p[:, 1] + 0.35 * (mist(3.0, 9) - 0.5)
    col = _over(col, BLACK, 0.85 * smooth(0.50, 0.08, edge))
    hood = p[:, 1] > 5.72
    inside = hood & (np.einsum('ij,ij->i', n, p - [0.0, 6.15, 0.25]) < -0.05) & (np.hypot(p[:, 0], 0.7 * (p[:, 1] - 6.1)) < 0.44) & (p[:, 2] < 0.85)
    col = np.where(inside[:, None], DARK, col)
    return col * (0.55 + 0.45 * ao)[:, None]


def _band(p, n, mist, cloud, cloth, kind, deep=0.0):
    """A tatter by its place in its own band: `deep` how far within the mantle it hangs."""
    middle = CLOTH * float(np.median(colours.luma(cloud[2]))) / PANEL  # (a tatter that is all ragged end is a dark one)
    col, _, at = _worn(p, n, cloud, middle, share=0.15, facing=0.0, top=2.0, cloth=cloth)
    v = np.clip(at[:, 2], 0.0, 1.0)
    stain, most = STAINS.get(kind, (VIOLET, 0.45))
    col = _stain(col, stain, most * smooth(0.44, 0.66, mist(0.9, 33, np.column_stack([at[:, 3] * 0.35, v * 6.0, np.zeros(len(v))]))))
    return col * (1.0 - deep)


def _sleeve(p, n, mist, cloud, cloth):
    col, rel, _ = _worn(p, n, cloud, CLOTH, share=0.35, cloth=cloth)
    return _stained(col, rel, mist, ((GREEN, 93, 0.40), (VIOLET, 95, 0.42)))


def _hand(p, n, ao, cloud):
    col, _, raw = _worn(p, n, cloud, FLESH, reach=0.12, share=0.45, facing=0.02, top=2.2)
    col = _over(col, BLACK, 0.7 * smooth(0.30, 0.10, raw[:, 1]))  # (it is lost in its sleeve)
    return col * (0.6 + 0.4 * ao)[:, None]


def _face(p, n, mist, cloud):
    col, _, raw = _worn(p, n, cloud, WHITE, reach=0.15, share=0.4, facing=0.02, top=1.25)
    x, y = raw[:, 0], raw[:, 1]
    for ex, ey in EYES:
        r = np.hypot((x - ex) / 0.098, (y - ey) / 0.062)
        col = _over(col, ASH * 0.55, 0.62 * smooth(1.9, 0.9, r))
        col = _over(col, HOLLOW, 0.97 * smooth(1.05, 0.72, r))
    mx, my = MOUTH
    line = np.abs(y - my - 0.012 * np.cos((x - mx) * 22.0))
    col = _over(col, HOLLOW, 0.75 * smooth(0.016, 0.004, line) * smooth(0.145, 0.105, np.abs(x - mx)))
    crack = 1.0 - np.abs(2.0 * mist(5.0, 57) - 1.0)
    col = _over(col, ASH * 0.5, 0.55 * smooth(0.965, 0.995, crack))
    return _over(col, DARK, smooth(0.16, 0.02, raw[:, 2] + 0.10 * smooth(0.2, 0.6, y)))  # (its edge goes into the dark)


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
    cloth = _one_cloth(clouds)
    for k in np.unique(which[surf.mask]):
        m = which == k
        p, n, ao, (name, _, _, kin) = surf.pos[m], surf.nrm[m], surf.ao[m], shells[k]

        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        if name == 'robe':
            page[m] = _robe(p, n, ao, mist, clouds[name], cloth)
        elif name == 'dark':
            page[m] = np.tile(DARK, (len(p), 1)) * (0.6 + 0.8 * mist(3.0, 71))[:, None]
        elif name == 'face':
            page[m] = _face(p, n, mist, clouds[name])
            glow[m] = PALLOR * smooth(0.12, 0.45, page[m].mean(1))  # (as his face comes up the light goes out of the place: by the lantern alone, six metres below, it was not seen)
        elif name == 'sign':
            page[m] = _sign(p, mist)
        elif kin == 'hand':
            page[m] = _hand(p, n, ao, clouds[name])
        elif kin == 'sleeve':
            page[m] = _sleeve(p, n, mist, clouds[name], cloth)
        elif name == 'light':
            v = _worn(p, n, clouds[name], CLOTH, facing=0.0)[2]
            tall = smooth(0.05, 0.40, v[:, 2]) * (1.0 - 0.80 * smooth(0.45, 1.0, v[:, 2]))  # (it comes up at the breast and dies toward the ground)
            shafts = 0.55 + 0.70 * mist(5.0, 81, p * [1.0, 0.10, 1.0])  # (as it falls between the torn cloth)
            core = np.exp(-(v[:, 3] / 0.70) ** 2) * tall * shafts
            page[m] = _over(np.tile(BROWN * 0.45, (len(p), 1)), LIGHT, smooth(0.06, 0.80, core))
            own = 0.92 * smooth(0.10, 0.85, core)
            glow[m] = np.where(own > 0.04, np.maximum(own, 0.34), 0.0)  # (its faintest edge is still its own colour and not the face's: `FAINT`)
        else:
            deep = {'in0': 0.38, 'in1': 0.62, 'in2': 0.78}.get(kin, 0.0)
            page[m] = _band(p, n, mist, clouds[name], cloth, kin, deep)
    return np.clip(page, 0.0, 1.0), glow
