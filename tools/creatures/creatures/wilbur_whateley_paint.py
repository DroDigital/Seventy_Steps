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
- under the coat (the under-skin, wilbur_whateley_coat; 2026-12-28 in matter from the generator's own pictures, wear_swatch.py): "the leathery,
  reticulated hide of a crocodile or alligator" on his chest, the net of scales on the serpent man's thigh, grown to his size; "The back was
  piebald with yellow and black, and dimly suggested the squamous covering of certain snakes"; "Below the waist ... the skin was thickly
  covered with coarse black fur", which is that of his own legs;
- the hip eyes (wilbur_whateley_beast, rework 1): "deep set in a kind of pinkish, ciliated orbit ... a rudimentary eye": the orbit's
  ring pink and creased, the lashes a darker pink, the eye a dull yellow with a dark pupil, wet pink flesh about them in creases that run out
  into the hide;
- the saurian legs (rework 1): the Tripo leg's own texture, its black fur brought to the under-skin's below the waist so the two read
  as one pelt, its pale claws darkened to horn ("neither hooves nor claws");
- the feelers (rework 1): the Tripo tentacle's own texture, "greenish-grey ... with red sucking mouths", each a little lighter or
  darker than the next, the lesser paler; the trunk the same skin "with purple annular markings", its mouth the throat;
- the book: old dark leather boards, worn paler at their edges, a tooled frame on each, the spine banded, the pages' yellowed edges
  showing between the boards on its other three sides.

Since 2026-12-28 he wears the generator's own pictures (wilbur_whateley_wear.py, mends/wilbur_whateley.py). Of this page the under-skin, the
hip eyes and the book are seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

import wear_swatch as swatch
import wilbur_whateley_beast as beast
import wilbur_whateley_book as book
import wilbur_whateley_coat as coat
import wilbur_whateley_feelers as feelers
import wilbur_whateley_pieces as pieces
import wilbur_whateley_tentacles as tentacles

SALLOW = np.array([0.78, 0.70, 0.46])  # "yellowish": the hue his skin is drawn toward (its lightness its own)
EYE = np.array([0.03, 0.025, 0.025])
LIP = np.array([0.30, 0.17, 0.13])
HAIR = np.array([0.07, 0.06, 0.05])  # coarse, dark
EYE_R = (0.019, 0.012)
HIDE = np.array([0.31, 0.315, 0.215])  # the crocodile hide in the mean: a dull olive grey
SCUTES = ('serpent_man', 90, (-0.020, 0.030, 0.375, 0.500), -90)  # its matter: the net of scales on the serpent man's thigh (wear_swatch.py, 2026-12-28)
SCALES = ('serpent_man', 180, (0.008, 0.050, 0.665, 0.800), -90)  # the back's: the lesser scales beside his spine
PELT = ('wilbur_whateley_leg', 90, (-0.100, 0.100, 0.480, 0.850), -90)  # and below the waist the fur of his own legs
REACH = 0.075, 0.110  # how far the flesh about a hip eye reaches whole, and to nothing (m)
YELLOW = np.array([0.80, 0.66, 0.16])  # the piebald back's yellow
BLACK = np.array([0.035, 0.032, 0.03])
FUR = np.array([0.045, 0.04, 0.038])
PINK = np.array([0.86, 0.50, 0.52])  # the hip eyes' ciliated orbits
KEEP = 0.35  # of the Tripo leg's own fur colour kept, past its match to the under-skin's
LASH = np.array([0.42, 0.18, 0.20])
BALL = np.array([0.62, 0.55, 0.22])  # a dull, yellowish rudimentary eye
HORN = np.array([0.16, 0.14, 0.10])  # the leg's claws darkened ("neither hooves nor claws")
PURPLE = np.array([0.36, 0.10, 0.40])  # the trunk's rings
LEATHER = np.array([0.20, 0.12, 0.08])
LEAVES = np.array([0.62, 0.55, 0.40])  # the old pages' edges


def _ranges():
    """Which triangles, told from the end of a level (paint_surface.Surface.last), each of wilbur_whateley.extras' pieces has: they come after the body, its legs and
    its tentacles, in build order."""
    at = -(coat.UNDER_TRIS + beast.EYE_TRIS + book.TRIS)
    out = {'under': (at, at + coat.UNDER_TRIS)}
    at += coat.UNDER_TRIS
    for s in 'LR':
        out['eye' + s] = (at, at + beast.EYE_TRIS // 2)
        at += beast.EYE_TRIS // 2
    out['book'] = (at, at + book.TRIS)
    return out


def _groups(surf, sk, last):
    """The piece each texel lies on (wilbur_whateley_pieces.groups, told by the level's faces): only the body's triangles asked."""
    lod = surf.lod
    g = pieces.groups(sk, lod['pos'], lod['tris'])
    tri_g = g[lod['tris'][:, 0]]
    return np.where((surf.tri >= 0) & (surf.last < last), tri_g[np.maximum(surf.tri, 0)], pieces.OTHER)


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
    r = _ranges()
    tri = surf.last
    within = lambda key: m & (tri >= r[key][0]) & (tri < r[key][1])  # noqa: E731
    group = _groups(surf, sk, r['under'][0])
    made = m & (tri < r['under'][0]) & (group == pieces.BODY)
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
        back, upper = tp.ramp(85.0, 115.0, np.abs(a)), tp.ramp(1.48, 1.56, y + 0.05 * (kit.noise(9.0, seed=15) - 0.5))
        down = (0.0, -1.0, 0.0)
        of = u & (upper > 0.0) & (back < 1.0)
        hide = swatch.toned(swatch.laid(surf, SCUTES, 4.2, down, seed=1, on=of, wide=0.10, even=0.6), of, HIDE, contrast=1.15)
        of = u & (upper > 0.0) & (back > 0.0)  # "piebald with yellow and black": patches of either, each scaled within
        scale = tp.luma(swatch.laid(surf, SCALES, 3.6, down, seed=2, on=of, wide=0.08, even=0.7))
        q = p * [1.0, 0.6, 1.0] + 0.045 * np.stack([kit.noise(8.0, seed=17 + k) - 0.5 for k in range(3)], -1)
        _, pv = _cells(q, 0.2, seed=4.0)
        pie = np.where((pv > 0.5)[..., None], YELLOW, BLACK * 2.2) * np.clip(scale / 0.42, 0.15, 1.35)[..., None]
        of = u & (upper < 1.0)
        fur = swatch.toned(swatch.laid(surf, PELT, 1.15, down, seed=3, on=of, wide=0.12, even=0.6), of, FUR * 1.5, contrast=0.9)
        top = hide * (1.0 - back)[..., None] + pie * back[..., None]
        under = fur * (1.0 - upper)[..., None] + top * upper[..., None]
        col = np.where(u[..., None], under, col)
        for s in 'LR':  # about each hip eye "a kind of pinkish, ciliated orbit": wet flesh in creases that run out from it, and end raggedly in the hide
            c, out = beast.eye_place(s)
            v = p - c
            d = np.linalg.norm(v, axis=-1)
            up_ = np.cross(out, np.cross([0.0, 1.0, 0.0], out))
            turn = np.arctan2(v @ up_, v @ np.cross(out, up_))
            crease = 0.5 + 0.5 * np.sin(turn * 22.0 + 5.0 * (kit.noise(26.0, seed=21) - 0.5))
            flesh = PINK * (0.42 + 0.34 * crease + 0.24 * kit.noise(110.0, seed=11))[..., None] * tp.ramp(0.030, 0.062, d)[..., None]
            flesh = flesh + (LASH * 0.7 - flesh) * (0.6 * tp.ramp(0.070, 0.105, d))[..., None]
            on = u * tp.ramp(REACH[1], REACH[0], d + 0.030 * (kit.noise(30.0, seed=23) - 0.5) + 0.012 * crease)
            col = col * (1.0 - 0.65 * u * tp.ramp(0.150, 0.090, d))[..., None]
            col = col + (flesh - col) * on[..., None]
    for s in 'LR':
        e = within('eye' + s)
        if e.any():
            col = np.where(e[..., None], _eye(p, tri - r['eye' + s][0], s), col)
    _legs(col, m, p, group, kit, sk)
    _tentacles(col, m, p, group, kit, sk)
    bk = within('book')
    if bk.any():
        col = np.where(bk[..., None], _book(p, kit), col)
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m


def _eye(p, k, s):
    """A hip eye's colour (k: each texel's triangle within the eye, in wilbur_whateley_beast.hip_eye's order: the orbit's ring, the ball,
    the lashes)."""
    torus, ball, _ = beast.EYE_PARTS
    c, out = beast.eye_place(s)
    v = p - c
    up = np.cross(out, np.cross([0.0, 1.0, 0.0], out))
    crease = 0.75 + 0.25 * np.sin(np.arctan2(v @ up, v @ np.cross(out, up)) * 14.0)
    col = np.where((k < torus)[..., None], PINK * crease[..., None], LASH)
    front = (v @ out - 0.006) / beast.BALL  # (1 at the ball's front)
    eye = np.where((front > 0.82)[..., None], EYE, BALL * (0.7 + 0.3 * np.clip(front, 0.0, 1.0))[..., None])
    return np.where(((k >= torus) & (k < torus + ball))[..., None], eye, col)


def _legs(col, m, p, group, kit, sk):
    """The saurian legs: the Tripo leg's texture, its fur (the column above its ankle) brought to the under-skin's black fur, KEEP of
    its own kept; its pale claws on the foot darkened to horn."""
    names = pieces.names(sk, np.where(group >= 0, group, 0))
    on = m & (group >= 0) & np.isin(names, pieces.LEGS)
    if not on.any():
        return
    src, _ = pieces.source(sk, p[on], group[on])
    own = beast.colour(src)
    fur = src[:, 1] > beast.ANKLE
    lum = tp.luma(own)
    pelt = FUR * (lum / max(float(np.median(lum[fur])), 1e-3))[:, None]  # (its own light and dark, about the under-skin's fur)
    own[fur] = pelt[fur] + (own[fur] - pelt[fur]) * KEEP
    claw = ~fur & (lum > 0.45)
    own[claw] = HORN * (0.8 + 0.4 * lum[claw])[:, None]
    col[on] = own


def _tentacles(col, m, p, group, kit, sk):
    """Each feeler and the trunk in the Tripo tentacle's own texture, each a little lighter or darker than the next, the lesser paler;
    the trunk's purple rings laid round it down to its throat."""
    names = pieces.names(sk, np.where(group >= 0, group, 0))
    on = m & (group >= 0) & ~np.isin(names, pieces.LEGS)
    if not on.any():
        return
    src, t = pieces.source(sk, p[on], group[on])
    own = tentacles.colour(src)
    name = names[on]
    for k, chain in enumerate(feelers.EVERY):
        mine = name == chain
        if not mine.any():
            continue
        tone = 0.9 + 0.2 * ((k * 7) % 5) / 4.0 + (0.12 if chain in feelers.LESS else 0.0)
        c = own[mine] * tone
        if chain == feelers.TRUNK:
            ring = (np.sin(t[mine] * feelers.length(chain) * 2 * np.pi / 0.11) > 0.35) & (t[mine] < 0.9)
            c[ring] = c[ring] * 0.35 + PURPLE * 0.65
        own[mine] = c
    col[on] = own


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
