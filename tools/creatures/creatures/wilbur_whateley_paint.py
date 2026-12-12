"""
Wilbur Whateley's page (docs/creature_models/wilbur_whateley.md): the texture Tripo AI painted on the body it made from the sheet's
words (the shabby rust-brown coat, the dark trousers and boots, the bearded face), found again on the baked mesh, and by hand what the
tale asks and must read at the game's distance:

- "large-pored, yellowish skin": the face and the hands Tripo painted a pale pink, drawn toward a sallow yellow, its lightness kept and
  its pores coarsened;
- "large, dark, almost Latin eyes" ("the great black eyes" of his death): each eye laid again dark, a wet glint at its top;
- "thick lips": the mouth's line darkened; "coarse crinkly hair" (Tripo left him balding): a dark crinkled growth laid over his scalp
  behind the brow, and his beard kept dark;
- "shabby, dirty": the coat's rust-brown kept, dirtied toward its hem and its cuffs;
- under the coat (the under-skin, wilbur_whateley_coat): "the leathery, reticulated hide of a crocodile or alligator" on his chest, a net
  of dark grooves between raised scutes; "The back was piebald with yellow and black, and dimly suggested the squamous covering of certain
  snakes"; "Below the waist ... the skin was thickly covered with coarse black fur"; and on each hip "deep set in a kind of pinkish,
  ciliated orbit ... a rudimentary eye";
- the feelers "greenish-grey ... with red sucking mouths": each grey-green, paler beneath, a red mouth at its end and a row of small red
  suckers down its inner side; the trunk "with purple annular markings", its end a dark lipped throat;
- the book: old dark leather boards, worn paler at their edges, a tooled frame on each, the spine banded, the pages' yellowed edges
  showing between the boards on its other three sides.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import wilbur_whateley_book as book
import wilbur_whateley_coat as coat
import wilbur_whateley_feelers as feelers

SALLOW = np.array([0.78, 0.70, 0.46])  # "yellowish": the hue his skin is drawn toward (its lightness its own)
EYE = np.array([0.03, 0.025, 0.025])
LIP = np.array([0.30, 0.17, 0.13])
HAIR = np.array([0.07, 0.06, 0.05])  # coarse, dark
EYE_R = (0.019, 0.012)
HIDE = np.array([0.40, 0.42, 0.27])  # the crocodile hide: a dull olive grey (2026-12-13: lighter, its grooves darker, to read at the game's distance)
GROOVE = np.array([0.045, 0.045, 0.03])
YELLOW = np.array([0.80, 0.66, 0.16])  # the piebald back's yellow
BLACK = np.array([0.035, 0.032, 0.03])
FUR = np.array([0.045, 0.04, 0.038])
PINK = np.array([0.86, 0.50, 0.52])  # the hip eyes' ciliated orbits
GREEN = np.array([0.25, 0.37, 0.21])  # the feelers: greenish-grey (2026-12-13: greener; at the game's distance the first read pale grey)
BELLY = np.array([0.42, 0.50, 0.34])
RED = np.array([0.62, 0.10, 0.10])
GREY = np.array([0.56, 0.54, 0.44])  # the trunk's, between its rings: a sickly greyish-white, yellowish as he breathes (shaders/skin.ts uBreath)
PURPLE = np.array([0.36, 0.10, 0.40])
LEATHER = np.array([0.20, 0.12, 0.08])
LEAVES = np.array([0.62, 0.55, 0.40])  # the old pages' edges


def _ranges(n):
    """The triangle index each hand-made piece starts at, in build order (the body, then wilbur_whateley.extras' pieces)."""
    extra = coat.UNDER_TRIS + feelers.TRIS + book.TRIS
    at = n - extra
    out = {'under': (at, at + coat.UNDER_TRIS)}
    at += coat.UNDER_TRIS
    for name in feelers.NAMES:
        k = len(feelers.piece(name)['tris'])
        out[name] = (at, at + k)
        at += k
    out['book'] = (at, at + book.TRIS)
    return out


def _along(name, p):
    """Each point's share of the way down chain `name` at rest, and the way out from its line there (unit)."""
    j = feelers.joints(name)
    seg = np.diff(j, axis=0)
    lens = np.linalg.norm(seg, axis=1)
    total = np.concatenate([[0.0], np.cumsum(lens)])
    best_d = np.full(p.shape[:-1], np.inf)
    best_t = np.zeros(p.shape[:-1])
    best_v = np.zeros(p.shape)
    for k in range(len(seg)):
        d = seg[k] / lens[k]
        s = np.clip(((p - j[k]) @ d), 0.0, lens[k])
        q = j[k] + s[..., None] * d
        v = p - q
        dist = np.linalg.norm(v, axis=-1)
        m = dist < best_d
        best_d = np.where(m, dist, best_d)
        best_t = np.where(m, (total[k] + s) / total[-1], best_t)
        best_v = np.where(m[..., None], v / np.maximum(dist, 1e-9)[..., None], best_v)
    return best_t, best_v


def _cells(p, size, seed=0):
    """A net of cells over the points (a crocodile's scutes, a snake's patches): the distance to the nearest cell edge, and a value per cell."""
    q = p / size
    cell = np.floor(q)
    best, second, val = np.full(p.shape[:-1], 9.0), np.full(p.shape[:-1], 9.0), np.zeros(p.shape[:-1])
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                c = cell + np.array([dx, dy, dz])
                h = np.sin(c @ np.array([127.1, 311.7, 74.7]) + seed) * 43758.5453
                jit = np.stack([np.modf(h * k)[0] for k in (1.0, 1.7, 2.3)], -1) % 1.0
                d = np.linalg.norm(q - (c + jit), axis=-1)
                closer = d < best
                second = np.where(closer, best, np.minimum(second, d))
                val = np.where(closer, np.modf(np.abs(h) * 0.13)[0], val)
                best = np.where(closer, d, best)
    return second - best, val


def paint(surf, kit, skin, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    n = len(surf.lod['tris'])
    r = _ranges(n)
    tri = surf.tri
    within = lambda key: m & (tri >= r[key][0]) & (tri < r[key][1])  # noqa: E731
    made = m & (tri < r['under'][0])
    col = np.zeros(p.shape)
    col[made] = body.colour(p[made])
    lum = tp.luma(col)
    bone = np.array(sk.names)[surf.bone]
    # the skin: the face, the throat and the hands, sallow and coarse-pored
    face = np.isin(bone, ['head', 'jaw', 'neck']) & (p[..., 2] > 0.35) & (p[..., 1] > 2.15)
    hands = np.char.startswith(bone, 'hand') | np.char.startswith(bone, 'f1') | np.char.startswith(bone, 'f2') | np.char.startswith(bone, 'th')
    flesh = made & (face | hands) & (lum > 0.32)
    pores = 0.9 + 0.2 * kit.noise(260.0, seed=3)
    warm = SALLOW / tp.luma(SALLOW) * lum[..., None] * pores[..., None]
    col = np.where(flesh[..., None], col + (warm - col) * 0.7, col)
    # the coarse crinkly hair over his scalp behind the brow, and his beard kept dark
    scalp = made & np.isin(bone, ['head']) & ((p[..., 1] > 2.62) | (p[..., 2] < 0.42)) & (p[..., 1] > 2.38)
    crinkle = 0.7 + 0.6 * kit.noise(120.0, seed=5)
    col = np.where(scalp[..., None], HAIR * crinkle[..., None] + col * 0.15, col)
    beard = made & np.isin(bone, ['jaw', 'head', 'neck']) & (p[..., 1] < 2.17) & (p[..., 2] > 0.4) & (lum < 0.4)
    col = np.where(beard[..., None], col * 0.7, col)
    # shabby and dirty: the coat's hem, its skirts and its cuffs darker with dirt
    cloth = made & ~flesh & ~scalp & ~np.isin(bone, ['head', 'jaw', 'neck'])
    dirt = (0.7 + 0.3 * tp.ramp(1.0, 1.6, p[..., 1])) * (0.85 + 0.3 * kit.noise(18.0, seed=9))
    col = np.where(cloth[..., None], col * np.clip(dirt, 0.55, 1.1)[..., None], col)
    col *= (0.78 + 0.26 * surf.ao)[..., None]
    for name in ('eyeL', 'eyeR'):  # the large dark eyes
        c = np.array(mod.ANCHORS[name][1])
        d = np.sqrt(((p[..., 0] - c[0]) / EYE_R[0]) ** 2 + ((p[..., 1] - c[1]) / EYE_R[1]) ** 2)
        front = made & (p[..., 2] > c[2] - 0.05) & np.isin(bone, ['head'])
        col = np.where((front & (d < 1.8))[..., None], col * (0.5 + 0.5 * tp.ramp(1.0, 1.8, d))[..., None], col)
        col = np.where((front & (d < 1.0))[..., None], EYE, col)
        wet = front & (np.hypot((p[..., 0] - c[0] - 0.005) / 0.005, (p[..., 1] - c[1] - 0.005) / 0.0035) < 1.0)
        col = np.where(wet[..., None], np.array([0.5, 0.5, 0.52]), col)
    mx = mod.J['head'][0]
    mouth = made & (np.abs(p[..., 0] - mx) < 0.05) & (np.abs(p[..., 1] - 2.262) < 0.007) & (p[..., 2] > 0.55)
    col = np.where(mouth[..., None], col + (LIP - col) * 0.8, col)
    # under the coat
    u = within('under')
    if u.any():
        a = coat.angle(p)
        y = p[..., 1]
        ridge, cv = _cells(p, 0.085, seed=1.0)  # the chest's scutes (2026-12-13: from 5 cm, too small to see at the game's distance)
        scutes = HIDE * (0.7 + 0.6 * cv)[..., None]
        hide = np.where((ridge < 0.16)[..., None], GROOVE, scutes)
        pr, pv = _cells(p * [1.0, 0.6, 1.0], 0.2, seed=4.0)  # the back's patches, yellow and black, scaled within (2026-12-13: from 11 cm)
        scale, _ = _cells(p, 0.04, seed=7.0)
        pie = np.where((pv > 0.5)[..., None], YELLOW, BLACK) * (0.75 + 0.25 * tp.ramp(0.0, 0.2, scale))[..., None]
        fur = FUR * (0.7 + 0.6 * kit.noise(300.0, seed=13))[..., None]
        back = tp.ramp(85.0, 115.0, np.abs(a))
        upper = tp.ramp(1.48, 1.56, y)
        top = hide * (1.0 - back)[..., None] + pie * back[..., None]
        under = fur * (1.0 - upper)[..., None] + top * upper[..., None]
        col = np.where(u[..., None], under, col)
        for s in 'LR':  # the hip eyes in their pinkish ciliated orbits
            c = np.array(mod.ANCHORS['hipEye' + s][1])
            d = np.linalg.norm(p - c, axis=-1)
            lash = 0.5 + 0.5 * np.sin(np.arctan2(p[..., 1] - c[1], p[..., 0] - c[0]) * 16.0)
            col = np.where((u & (d < 0.135))[..., None], GROOVE, col)  # (2026-12-13: all half again larger, and set in a dark rim, to read at the game's distance)
            orbit = u & (d < 0.115)
            col = np.where(orbit[..., None], PINK * (0.6 + 0.4 * lash)[..., None], col)
            col = np.where((u & (d < 0.07))[..., None], np.array([0.62, 0.55, 0.22]), col)  # (a dull, yellowish rudimentary eye)
            col = np.where((u & (d < 0.032))[..., None], EYE, col)
    for name in feelers.NAMES:
        f = within(name)
        if not f.any():
            continue
        t, v = _along(name, p)
        if name == feelers.TRUNK:
            ring = (np.sin(t * feelers.length(name) * 2 * np.pi / 0.11) > 0.35) & (t < 0.9)
            c = np.where(ring[..., None], PURPLE, GREY * (0.85 + 0.3 * kit.noise(60.0, seed=21))[..., None])
            c = np.where((t > 0.93)[..., None], np.array([0.28, 0.12, 0.14]), c)  # the lipped throat at its end
        else:
            inner = np.clip(-v[..., 2] * 0.7 + v[..., 1] * 0.3, -1.0, 1.0)  # (the side toward him, and up: its underside as it lashes)
            c = GREEN + (BELLY - GREEN) * tp.ramp(0.2, 0.8, inner)[..., None]
            c = c * (0.85 + 0.3 * kit.noise(70.0, seed=17 + len(name)))[..., None]
            sucker = (inner > 0.55) & (np.sin(t * feelers.length(name) * 2 * np.pi / 0.07) > 0.6) & (t > 0.25) & (t < 0.9)
            c = np.where(sucker[..., None], RED * 0.85, c)
            c = np.where((t > 0.94)[..., None], RED, c)  # its sucking mouth
        col = np.where(f[..., None], c, col)
    bk = within('book')
    if bk.any():
        col = np.where(bk[..., None], _book(p, kit), col)
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m



def _book(p, kit):
    """The book's colour where its box is (p at rest; kit, the painter's): leather boards with a tooled frame, the spine (its -z side) banded, and the
    pages' edges between the boards on its top, foot and fore-edge (2026-12-13: a plain brown box read as a slab, not a book)."""
    u = (p - book.TUCKED) / (np.array(book.SIZE) / 2)
    a = np.abs(u)
    worn = 1.0 + 0.5 * tp.ramp(0.9, 1.0, np.maximum(a[..., 1], a[..., 2]))
    c = LEATHER * (0.8 + 0.3 * kit.noise(50.0, seed=29))[..., None] * worn[..., None]
    cover = a[..., 0] >= np.maximum(a[..., 1], a[..., 2])
    frame = cover & (np.abs(np.maximum(a[..., 1], a[..., 2]) - 0.82) < 0.03)
    c = np.where(frame[..., None], c * 0.55, c)
    spine = (u[..., 2] < -0.97) & ~cover
    band = spine & (np.abs(np.sin(u[..., 1] * np.pi * 2.5)) > 0.93)
    c = np.where(band[..., None], c * 1.6, c)
    leaves = ~cover & ~spine & (a[..., 0] < 0.8) & (u[..., 2] > -0.9)
    lines = 0.85 + 0.15 * np.sin(u[..., 0] * 90.0)
    page = LEAVES * (lines * (0.85 + 0.25 * kit.noise(40.0, seed=31)))[..., None]
    return np.where(leaves[..., None], page, c)
