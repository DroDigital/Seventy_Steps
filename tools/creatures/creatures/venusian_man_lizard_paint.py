"""
The Venusian man-lizard's page (docs/creature_models/venusian_man_lizard.md, Phase 18a; its own texture again, 2026-12-24): the textures Tripo AI
painted on the body, the stump, the snout, the tentacle and the three things it carries, each found again on the baked mesh and evened. The body came
green before and grey behind, the stump a leaf's green, the snout and the tentacles yellow: they are brought together on "the green, slimy, frog-like
skin", the greyest places furthest, the belly, the throat and the tentacles to a paler yellowish green, their own spots, warts and wet kept. Laid over
it, as the sheet asks and the texture had not: brown blotches down the back, mud from the suckers to the knee, and, in place of the great gold eyes
Tripo made, closed lids about a small dull yellow slit-eyed one each, which lights nothing. The strap its tube and its pouch hang by is painted on the
hips. No part of it glows.

A texel here is near two centimetres, wider than the paint's own specks, so each place's colour is the mean of the few places about it.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import region_skin as rs
import tripo_page as page_
from tripo_colours import evened, held as bent, luma

import venusian_man_lizard_arms as arms
import venusian_man_lizard_body as made_by
import venusian_man_lizard_skin as held
import venusian_man_lizard_snout as snout
import venusian_man_lizard_tentacles as grown

hexed = lambda v: np.array([v >> 16 & 255, v >> 8 & 255, v & 255]) / 255  # noqa: E731
LEVEL = 0.78  # how bright what is painted over the texture is laid
FROG, YELLOWER = hexed(0x5C6F38), hexed(0x787C48)  # what its hide goes to; its belly, throat and tentacles
BLOTCH = hexed(0x34290F) * LEVEL
CUP, RIM = hexed(0x8C8650) * LEVEL, hexed(0xAFA668) * LEVEL  # the sucker, its rim
MUD, DRY = hexed(0x3E2F1E) * LEVEL, hexed(0x66523A) * LEVEL
LIP = hexed(0x1C2110) * LEVEL
EYE, PUPIL, LID = hexed(0xD0AE34), hexed(0x120E08), hexed(0x34441E) * LEVEL
NOSTRIL = hexed(0x17120E) * LEVEL
STRAP, STITCH = hexed(0x35261A) * LEVEL, hexed(0x7C6546) * LEVEL
POISON = hexed(0x7FA62C) * LEVEL
MIDDLE, ROPES = 0.31, 0.34  # how bright the middle of the hide is laid, and of the tentacles
THINGS = {'sword': 0.17, 'tube': 0.24, 'pouch': 0.17}  # and of what it carries
SPECK = 0.0085  # how far about each place its colour is read, metres
EYE_WAY = np.array([0.62, 0.16, 0.77])  # the way its left eye looks from its mound


def _over(col, on, share):
    return col + (on - col) * np.clip(share, 0.0, 1.0)[..., None]


def _unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def _read(read, P, N):
    """The colour of each place: `read(points)`, the mean of nine about it on the skin."""
    across = _unit(np.cross(N, np.where(np.abs(N[:, 1:2]) < 0.8, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]])))
    up = np.cross(N, across)
    c = read(P)
    for k in range(8):
        a = np.pi * k / 4
        c = c + read(P + SPECK * (1.0 if k % 2 else 0.6) * (np.cos(a) * across + np.sin(a) * up))
    return c / 9.0


def _worn(P, N, c, middle, share, knee=1.4, top=1.9, reach=0.25):
    """Colours evened, brought to `middle`, and their highlights held."""
    c = evened((P, N, c), reach, share)
    return bent(c * middle / max(float(np.median(luma(c))), 1e-3), knee * middle, top * middle)


def _blotches(kit, at, P, N):
    """The blotches: some a hand's breadth, some a thumb's, their edges ragged; over what faces up and back and out."""
    big, _ = kit.cells(5.4, seed=11)
    small, own = kit.cells(13.0, seed=23)
    rag = kit.noise(17.0, seed=5, octaves=3)
    b = rs.smooth(0.50, 0.20, big[at] + 0.62 * (rag[at] - 0.5))
    s = rs.smooth(0.36, 0.22, small[at] + 0.3 * (rag[at] - 0.5)) * (own[at] > 0.45)
    out = np.sign(P[:, 0]) * N[:, 0] * rs.smooth(0.2, 0.34, np.abs(P[:, 0]))
    over = rs.smooth(-0.1, 0.5, np.maximum(-N[:, 2] + 0.35 * N[:, 1], 0.8 * out + 0.3 * N[:, 1]))
    return np.maximum(b, 0.75 * s) * over


def _greened(c, to, most):
    """Colours brought to a green, the greyest by `most`, those that have a hue of their own by half of that."""
    strong = (c.max(1) - c.min(1)) / np.maximum(c.max(1), 1e-3)
    return page_.toward(c, to, most * (1.0 - 0.5 * rs.smooth(0.12, 0.45, strong)))


def _hide(kit, at, P, N, ao):
    """The skin of the body, the stumps and the snout: (N, 3)."""
    y, x = P[:, 1], np.abs(P[:, 0])
    s, t = snout.share(P)
    raw = _read(made_by.made().colour, P, N)
    body = float(np.median(luma(raw)))

    def like(c):  # (a piece made apart, as light as the body)
        return c * body / max(float(np.median(luma(c))), 1e-3)
    on = s > 0.02
    if on.any():
        raw[on] = _over(raw[on], like(_read(snout.colour, P[on], N[on])), s[on])
    for m, side in (('L', P[:, 0] >= 0), ('R', P[:, 0] < 0)):
        here = (y < 0.42) & side
        if here.any():
            stump = like(_read(lambda q, m=m: made_by.stump_source().colour(made_by.stump_back(q, m)), P[here], N[here]))
            raw[here] = _over(raw[here], stump, rs.smooth(0.42, 0.34, y[here]))
    trunk = rs.smooth(1.0, 1.12, y) * rs.smooth(0.3, 0.2, x)
    front = rs.smooth(0.15, 0.75, N[:, 2] - 0.35 * N[:, 1])
    neck = rs.smooth(1.66, 1.76, y) * rs.smooth(1.9, 1.86, y) * rs.smooth(0.0, 0.6, N[:, 2] - 0.8 * N[:, 1]) * rs.smooth(0.26, 0.16, x)
    pale = np.maximum(front * trunk, neck) * rs.smooth(0.55, 0.85, y)
    col = _worn(P, N, raw, MIDDLE, 0.45)
    col = _over(_greened(col, FROG, 0.75), page_.toward(col, YELLOWER, 0.6), np.maximum(pale, 0.5 * s))
    col = _over(col, BLOTCH, 0.70 * _blotches(kit, at, P, N) * (1.0 - 0.9 * pale) * (1.0 - 0.6 * s))
    return col * (page_.SHADE + (1.0 - page_.SHADE) * ao)[:, None], s, t


def _feet(kit, at, col, P, N):
    """The suckers pale under and at the rim, and the mud: caked on them, splashed and dried up to the knee."""
    y = P[:, 1]
    cup = rs.smooth(0.075, 0.045, y)
    col = _over(col, CUP, 0.6 * cup)
    col = _over(col, RIM, 0.8 * rs.smooth(0.034, 0.012, y) * rs.smooth(-0.2, 0.2, N[:, 1] + 0.3))
    rag = kit.noise(9.0, seed=31, octaves=3)[at]
    fine = kit.noise(26.0, seed=37, octaves=2)[at]
    wet = rs.smooth(-0.05, 0.12, 0.55 * rag + 0.22 * (fine - 0.5) - 0.06 - y * 0.72) * rs.smooth(0.012, 0.045, y)
    dry = rs.smooth(-0.04, 0.10, 0.75 * rag + 0.5 * (fine - 0.5) - 0.02 - y * 0.68)
    col = _over(col, DRY, 0.55 * dry * rs.smooth(0.012, 0.045, y))
    return _over(col, MUD, 0.80 * wet)


def _face(col, P, N, names, s, t):
    """The wide mouth a dark line from cheek to cheek, the nostrils two wet holes, and the eyes: small, dull and yellow, slit across, in
    the heavy lids of the mounds Tripo's great ones stood in."""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    head = np.isin(names, ['head', 'jaw', 'neck', 'lidL', 'lidR', 'throat'])
    slit = rs.smooth(0.042, 0.002, np.abs(y - held.LIP)) * rs.smooth(0.1, 0.16, z) * head * (s < 0.35)  # (soft: a hard one saws like teeth)
    col = _over(col, LIP, 0.72 * slit)
    for m in (1.0, -1.0):
        d = P - np.asarray(held.EYE) * [m, 1.0, 1.0]
        r = np.linalg.norm(d, axis=1)
        look = _unit(EYE_WAY * [m, 1.0, 1.0])
        way = d / np.maximum(r, 1e-6)[:, None]
        mound = head & (r < 0.085)
        off = np.degrees(np.arccos(np.clip(way @ look, -1.0, 1.0)))
        col[mound] = _over(col[mound], LID, 0.7 * rs.smooth(78.0, 48.0, off[mound]) * rs.smooth(0.085, 0.065, r[mound]))
        side = _unit(np.cross([0.0, 1.0, 0.0], look))
        h, v = way @ side, way @ np.cross(look, side)
        ball = mound & (np.hypot(h / 0.66, v / 0.50) < 1.0) & (off < 60.0)
        col[ball] = EYE * (0.78 + 0.35 * np.clip(v[ball] + 0.5, 0.0, 1.0))[:, None]
        slot = ball & (np.hypot(h / 0.34, v / 0.11) < 1.0)  # (a texel is a centimetre here: a slit any taller fills the eye)
        col[slot] = PUPIL
    end = snout.LINE[-1]
    d = _unit(snout.LINE[-1] - snout.LINE[-6])
    left = np.array([1.0, 0.0, 0.0])
    up = np.cross(d, left)
    for m in (1.0, -1.0):
        hole = end + left * m * 0.021 + up * 0.006
        far = np.linalg.norm(P - hole, axis=1)
        col = _over(col, NOSTRIL, 0.94 * rs.smooth(0.026, 0.014, far) * (s > 0.5) * (N @ d > 0.05))
    return col


def _strap(col, P, names):
    """The strap of dark hide about its hips, a stitch pale along each edge; the tube and the pouch hang by it."""
    y, x = P[:, 1], np.abs(P[:, 0])
    at, wide = arms.BELT
    on = np.isin(names, ['hips', 'spine', 'thighL', 'thighR', 'chest'])
    h = np.abs(y - (at + 0.02 * np.sin(3.0 * P[:, 0])))
    band = rs.smooth(wide * 0.62, wide * 0.44, h) * on
    col = _over(col, STRAP * 1.15, 0.95 * band)
    edge = rs.smooth(0.006, 0.002, np.abs(h - wide * 0.36)) * (np.sin(P @ [150.0, 0.0, 150.0]) > 0.2) * on
    return _over(col, STITCH, 0.35 * edge)


def _ropes(surf, sk, P, N, ao, group):
    """The four tentacles: Tripo's rings, evened from place to place (a snake's scales at this size), their yellow brought to the body's paler green."""
    d = grown.dressed()
    src, t = d.source(sk, P, group)
    c = np.asarray(d.colour(sk, src, group), float)
    near, i = cKDTree(P).query(P, k=9)
    w = np.exp(-(near / 0.016) ** 2) * (group[i] == group[:, None])
    col = _worn(P, N, (c[i] * w[:, :, None]).sum(1) / w.sum(1, keepdims=True), ROPES, 0.4, reach=0.15)
    col = page_.toward(col, YELLOWER, 0.8)
    root = rs.smooth(0.2, 0.02, t)
    col = _over(col, page_.toward(col, FROG, 1.0) * MIDDLE / ROPES, root)  # (its root is the breast's own green)
    return col * (page_.SHADE + (1.0 - page_.SHADE) * ao)[:, None]


def _things(P, N, kind, J):
    """What it carries, as each was made: the sword a crude dark plate, the tube a dull knotted reed, the pouch dark hide with darts standing in it, whose
    heads are wet with the poison."""
    col = _worn(P, N, arms.source(kind).colour(arms.back(P, kind, J)), THINGS[kind], 0.3, 1.6, 2.6)
    if kind == 'pouch':
        col = _over(col, POISON, 0.85 * rs.smooth(0.05, 0.075, arms.along(P, kind, J)))
    return col


def _groups(surf, sk):
    """The piece each texel lies on (told by the level's faces): -1 on the body."""
    lod = surf.lod
    g = grown.dressed().groups(sk, lod['pos'], lod['tris'])
    on = g[lod['tris'][:, 0]]
    return np.where(surf.tri >= 0, on[np.maximum(surf.tri, 0)], -1)


def paint(surf, kit, skin, mod, sk):
    m = surf.mask
    col = np.zeros(surf.pos.shape)
    group = _groups(surf, sk)
    held_by = {k: m & (surf.bone == sk.index(k)) for k in arms.KINDS}
    ropes = m & (group >= 0)
    flesh = m & ~ropes
    for on in held_by.values():
        flesh &= ~on
        ropes &= ~on
    at = np.nonzero(flesh)
    P, N, ao = surf.pos[at], _unit(surf.nrm[at]), surf.ao[at]
    names = np.array(sk.names)[surf.bone[at]]
    c, s, t = _hide(kit, at, P, N, ao)
    c = _strap(c, P, names)
    c = _feet(kit, at, c, P, N)
    col[at] = _face(c, P, N, names, s, t)
    at = np.nonzero(ropes)
    if len(at[0]):
        col[at] = _ropes(surf, sk, surf.pos[at], _unit(surf.nrm[at]), surf.ao[at], group[at])
    for kind, on in held_by.items():
        if on.any():
            col[on] = _things(surf.pos[on], _unit(surf.nrm[on]), kind, mod.J)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
