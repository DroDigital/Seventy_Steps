"""
Wilbur Whateley's page (docs/creature_models/wilbur_whateley.md): the textures Tripo AI painted on his body, his leg and his feeler, worn as they were
made (tripo_page.py; the author, 2026-12-24): the shabby rust-brown coat, the dark trousers and boots, the bearded face; the leg's black fur over its
ridged foot; the feelers' greenish grey "with red sucking mouths". The light painted into them is evened, their highlights are held and each is brought
to its own brightness beside the others. Put right, or painted still, by the tale's words:

- "large-pored, yellowish skin": the face and the hands (Tripo's a pale pink) go half of the way to a sallow yellow, their pores coarsened;
- "large, dark, almost Latin eyes": each eye laid dark, a wet glint at its top; "thick lips": the mouth's line darkened; "coarse crinkly hair" (Tripo
  left him balding): a dark crinkled growth over his scalp behind the brow; "shabby, dirty": the coat dirtied toward its hem and its cuffs;
- under the coat (the under-skin, wilbur_whateley_coat, made in code): "the leathery, reticulated hide of a crocodile or alligator" on his chest, a net
  of dark grooves between raised scutes; "The back was piebald with yellow and black, and dimly suggested the squamous covering of certain snakes";
  "Below the waist ... the skin was thickly covered with coarse black fur": the leg's own fur's colour, so that the two read as one pelt;
- the hip eyes (wilbur_whateley_beast): "deep set in a kind of pinkish, ciliated orbit ... a rudimentary eye": the ring pink and creased, the lashes
  darker, the eye a dull yellow with a dark pupil, a fleshy pink patch about them on the hide;
- the leg's pale claws darkened to horn ("neither hooves nor claws"); the trunk the feelers' own skin "with purple annular markings"; each feeler a
  little lighter or darker than the next, the lesser paler;
- the book: old dark leather boards, worn at their edges, a tooled frame on each, the spine banded, the pages' yellowed edges on its other sides.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp
from tripo_match import cast

import wilbur_whateley_beast as beast
import wilbur_whateley_book as book
import wilbur_whateley_coat as coat
import wilbur_whateley_feelers as feelers
import wilbur_whateley_pieces as pieces
import wilbur_whateley_tentacles as tentacles

CLOTH = 0.125  # the coat's and the trousers' middle brightness (Tripo's own is 0.15)
SKIN = 0.30  # the face's and the hands'
FLESH = 0.22  # how bright Tripo painted what is skin on them (its beard, its hair and its cuffs are darker)
PELT = 0.085  # the leg's: black fur, its foot's ridges told in it
FEELER = 0.20  # the feelers'
SALLOW = np.array([0.78, 0.70, 0.46])  # "yellowish"
EYE = np.array([0.03, 0.025, 0.025])
LIP = np.array([0.19, 0.11, 0.09])
HAIR = np.array([0.07, 0.06, 0.05])  # coarse, dark
EYE_R = (0.019, 0.012)
HIDE = np.array([0.25, 0.265, 0.17])  # the crocodile hide: a dull olive grey (its grooves darker, to read at the game's distance: 2026-12-13)
GROOVE = np.array([0.04, 0.04, 0.03])
YELLOW = np.array([0.46, 0.38, 0.11])  # the piebald back's yellow
BLACK = np.array([0.05, 0.047, 0.045])
PINK = np.array([0.50, 0.29, 0.30])  # the hip eyes' ciliated orbits
LASH = np.array([0.28, 0.12, 0.13])
BALL = np.array([0.42, 0.37, 0.15])  # a dull, yellowish rudimentary eye
HORN = np.array([0.16, 0.14, 0.10])  # the leg's claws darkened ("neither hooves nor claws")
PURPLE = np.array([0.30, 0.10, 0.33])  # the trunk's rings
LEATHER = np.array([0.20, 0.12, 0.08])
LEAVES = np.array([0.42, 0.37, 0.27])  # the old pages' edges


def _ranges(n):
    """The triangle index each of wilbur_whateley.extras' pieces starts at, in build order (after the body, its legs and tentacles)."""
    at = n - (coat.UNDER_TRIS + beast.EYE_TRIS + book.TRIS)
    out = {'under': (at, at + coat.UNDER_TRIS)}
    at += coat.UNDER_TRIS
    for s in 'LR':
        out['eye' + s] = (at, at + beast.EYE_TRIS // 2)
        at += beast.EYE_TRIS // 2
    out['book'] = (at, at + book.TRIS)
    return out


def _groups(surf, sk, n_body):
    """The piece each texel lies on (wilbur_whateley_pieces.groups, told by the level's faces): only the body's triangles asked."""
    lod = surf.lod
    g = pieces.groups(sk, lod['pos'], lod['tris'])
    tri_g = g[lod['tris'][:, 0]]
    tri_g[n_body:] = pieces.OTHER
    return np.where(surf.tri >= 0, tri_g[np.maximum(surf.tri, 0)], pieces.OTHER)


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
    group = _groups(surf, sk, r['under'][0])
    made = m & (tri < r['under'][0]) & (group == pieces.BODY)
    bone = np.array(sk.names)[surf.bone]
    raw = np.zeros(p.shape)
    raw[made] = body.colour(p[made])
    # the skin: the face, the throat and the hands, sallow and coarse-pored
    face = np.isin(bone, ['head', 'jaw', 'neck']) & (p[..., 2] > 0.35) & (p[..., 1] > 2.15)
    hands = np.char.startswith(bone, 'hand') | np.char.startswith(bone, 'f1') | np.char.startswith(bone, 'f2') | np.char.startswith(bone, 'th')
    lum = tp.luma(raw)
    flesh = made & (face | hands) & (lum > FLESH)
    col = page.worn(surf, lambda q, _: body.colour(q), CLOTH, reach=0.3, share=0.45, knee=1.5, top=2.3, where=made & ~flesh)[0]
    col += page.worn(surf, lambda q, _: body.colour(q), SKIN, reach=0.1, share=0.35, knee=1.2, top=1.5, where=flesh)[0]
    pores = 0.9 + 0.2 * kit.noise(260.0, seed=3)
    col = page.toward(col, SALLOW, 0.5 * flesh) * np.where(flesh, pores, 1.0)[..., None]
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
    col *= page.shade(surf)
    for name in ('eyeL', 'eyeR'):  # the large dark eyes
        c = np.array(mod.ANCHORS[name][1])
        d = np.sqrt(((p[..., 0] - c[0]) / EYE_R[0]) ** 2 + ((p[..., 1] - c[1]) / EYE_R[1]) ** 2)
        front = made & (p[..., 2] > c[2] - 0.05) & np.isin(bone, ['head'])
        col = np.where((front & (d < 1.8))[..., None], col * (0.5 + 0.5 * tp.ramp(1.0, 1.8, d))[..., None], col)
        col = np.where((front & (d < 1.0))[..., None], EYE, col)
        wet = front & (np.hypot((p[..., 0] - c[0] - 0.005) / 0.005, (p[..., 1] - c[1] - 0.005) / 0.0035) < 1.0)
        col = np.where(wet[..., None], np.array([0.42, 0.42, 0.44]), col)
    mx = mod.J['head'][0]
    mouth = made & (np.abs(p[..., 0] - mx) < 0.05) & (np.abs(p[..., 1] - 2.262) < 0.007) & (p[..., 2] > 0.55)
    col = np.where(mouth[..., None], col + (LIP - col) * 0.8, col)
    pelt = _legs(col, surf, group, sk)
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
        fur = pelt * (0.6 + 0.8 * kit.noise(300.0, seed=13))[..., None]
        back = tp.ramp(85.0, 115.0, np.abs(a))
        upper = tp.ramp(1.48, 1.56, y)
        top = hide * (1.0 - back)[..., None] + pie * back[..., None]
        under = fur * (1.0 - upper)[..., None] + top * upper[..., None]
        col = np.where(u[..., None], under, col)
        for s in 'LR':  # about each hip eye a fleshy pink patch in a dark rim (2026-12-13: to read at the game's distance)
            c, _ = beast.eye_place(s)
            d = np.linalg.norm(p - c, axis=-1)
            col = np.where((u & (d < 0.125))[..., None], GROOVE, col)
            col = np.where((u & (d < 0.105))[..., None], PINK * (0.55 + 0.3 * kit.noise(90.0, seed=11))[..., None], col)
    for s in 'LR':
        e = within('eye' + s)
        if e.any():
            col = np.where(e[..., None], _eye(p, tri - r['eye' + s][0], s), col)
    _tentacles(col, surf, group, sk)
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


def _legs(col, surf, group, sk):
    """The saurian legs in the Tripo leg's own texture, the pale claws on its foot darkened to horn. Returns the fur's own colour (the column above its
    ankle), black by the far levels that have no leg: the under-skin wears it below the waist."""
    names = pieces.names(sk, np.where(group >= 0, group, 0))
    on = surf.mask & (group >= 0) & np.isin(names, pieces.LEGS)
    if not on.any():
        return BLACK
    src, _ = pieces.source(sk, surf.pos[on], group[on])
    raw = beast.colour(src)
    own = page.worn(surf, lambda *_: raw, PELT, reach=0.15, share=0.4, knee=1.7, top=2.8, where=on)[0][on]
    fur = src[:, 1] > beast.ANKLE
    claw = ~fur & (tp.luma(raw) > 0.45)
    own[claw] = HORN * (0.8 + 0.4 * tp.luma(raw)[claw])[:, None]
    col[on] = own
    return cast(own[fur]) * float(np.median(tp.luma(own[fur])))


def _tentacles(col, surf, group, sk):
    """Each feeler and the trunk in the Tripo tentacle's own texture, each a little lighter or darker than the next, the lesser paler; the trunk's
    purple rings laid round it down to its throat."""
    names = pieces.names(sk, np.where(group >= 0, group, 0))
    on = surf.mask & (group >= 0) & ~np.isin(names, pieces.LEGS)
    if not on.any():
        return
    src, t = pieces.source(sk, surf.pos[on], group[on])
    raw = tentacles.colour(src)
    own = page.worn(surf, lambda *_: raw, FEELER, reach=0.08, share=0.4, knee=1.4, top=2.0, where=on)[0][on]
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
