"""
The Venusian man-lizard's page (docs/creature_models/venusian_man_lizard.md, Phase 18a): the textures Tripo AI painted on the body, the
stump, the snout, the tentacle and the three things it carries, each found again on the baked mesh and brought to one hide: "the green,
slimy, frog-like skin". Tripo left its back grey and its front green, so its own light and dark are kept (the wrinkles, the warts, the
wet) and the hue is laid from the sheet: frog green over the limbs and the flanks, darker and browner blotches down the back, the belly,
the throat and the tentacles a paler yellowish green, mud from the suckers to the knee. The eyes Tripo made were great gold ones: here
their lids are closed about a small dull yellow slit-eyed one each, which lights nothing. The strap its tube and its pouch hang by is
painted on the hips. No part of it glows.

A texel here is near two centimetres, wider than the paint's own specks, so the body's colour is the mean of the few places about it. By
moon the game lays its own blue over all of it: the greens have little blue in them, and the pale side is held well under white.

Since 2026-12-28 it wears the generator's own pictures (venusian_man_lizard_wear.py), made one skin in mends/venusian_man_lizard.py,
where the strap is too; its eyes are the great gold ones, lit a little. Of this page nothing is seen: it is only what build.py lays on
the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import region_skin as rs
import tripo_paint as tp

import venusian_man_lizard_arms as arms
import venusian_man_lizard_body as made_by
import venusian_man_lizard_skin as held
import venusian_man_lizard_snout as snout
import venusian_man_lizard_tentacles as grown

hexed = lambda v: np.array([v >> 16 & 255, v >> 8 & 255, v & 255]) / 255  # noqa: E731
FROG, BACK, BLOTCH = hexed(0x5C6F38), hexed(0x51653A), hexed(0x34290F)  # its flanks and limbs, its back, the blotches down it
BELLY, THROAT = hexed(0x777B4C), hexed(0x7E7A54)
ROPE, ROPE_TIP, ROPE_UNDER = hexed(0x787F47), hexed(0x857D50), hexed(0xB9B481)  # the tentacles (pale beneath: raised to talk, they turn that side to one, and no light falls on it)
FOLD = hexed(0x1E2C14)  # what lies in its folds
WET = hexed(0xA8AE84)  # the wet on what faces up
CUP, RIM = hexed(0x8C8650), hexed(0xAFA668)  # the sucker, its rim
MUD, DRY = hexed(0x3E2F1E), hexed(0x66523A)
LIP = hexed(0x1C2110)
EYE, PUPIL, LID = hexed(0xD0AE34), hexed(0x120E08), hexed(0x34441E)
NOSTRIL = hexed(0x17120E)
STRAP, STITCH = hexed(0x35261A), hexed(0x7C6546)
REED, KNOT = hexed(0x84733E), hexed(0x3E3220)
IRON, CHIP = hexed(0x646862), hexed(0xB6BAAE)
HIDE_BAG, DART, POISON = hexed(0x4A3422), hexed(0x8A7448), hexed(0x7FA62C)
LEVEL = 0.78  # how bright the whole is laid: at full the lantern blew its belly out to white
SPECK = 0.0085  # how far about each place its colour is read, metres
EYE_WAY = np.array([0.62, 0.16, 0.77])  # the way its left eye looks from its mound


def _over(col, on, share):
    return col + (on - col) * np.clip(share, 0.0, 1.0)[..., None]


def _unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def _toned(read, P, N, lo=0.45, hi=1.55):
    """How light each place is of what its part is (1 its middling): `read(points)` its colour, the mean of nine about it on the skin."""
    across = _unit(np.cross(N, np.where(np.abs(N[:, 1:2]) < 0.8, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]])))
    up = np.cross(N, across)
    c = read(P)
    for k in range(8):
        a = np.pi * k / 4
        c = c + read(P + SPECK * (1.0 if k % 2 else 0.6) * (np.cos(a) * across + np.sin(a) * up))
    lum = tp.luma(c / 9.0)
    return lum, lambda mid: np.clip(lum / np.maximum(mid, 1e-3), lo, hi)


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


def _hide(kit, at, P, N, ao):
    """The skin of the body, the stumps and the snout: (N, 3)."""
    names_y, z = P[:, 1], P[:, 2]
    x = np.abs(P[:, 0])
    body = made_by.made()
    lum, tone = _toned(body.colour, P, N)
    s, t = snout.share(P)
    if (s > 0.02).any():
        on = s > 0.02
        l2, tone2 = _toned(snout.colour, P[on], N[on], 0.5, 1.5)
    back = rs.smooth(0.05, 0.7, -N[:, 2] + 0.25 * N[:, 1])
    # Tripo's back is grey and dark and its front bright: each side read against its own middling
    side = np.where(back > 0.5, np.median(lum[back > 0.5]) if (back > 0.5).any() else 0.3, np.median(lum[back <= 0.5]))
    k = tone(side) ** 0.8
    if (s > 0.02).any():
        k2 = np.ones(len(P))
        k2[on] = tone2(np.median(l2)) ** 0.9
        k = k + (k2 - k) * s
    low = names_y < 0.42
    if low.any():
        for m, side_ in (('L', P[:, 0] >= 0), ('R', P[:, 0] < 0)):
            here = low & side_
            if here.any():
                l3, tone3 = _toned(lambda q, m=m: made_by.stump_source().colour(made_by.stump_back(q, m)), P[here], N[here], 0.5, 1.5)
                into = rs.smooth(0.42, 0.34, names_y[here])
                k[here] = k[here] + (tone3(np.median(l3)) ** 0.9 - k[here]) * into
    trunk = rs.smooth(1.0, 1.12, names_y) * rs.smooth(0.3, 0.2, x)
    front = rs.smooth(0.15, 0.75, N[:, 2] - 0.35 * N[:, 1])
    inner = rs.smooth(0.2, 0.8, -np.sign(P[:, 0]) * N[:, 0]) * rs.smooth(0.12, 0.3, x)
    pale = np.clip(front * trunk + 0.45 * inner + 0.3 * front * (1.0 - trunk), 0.0, 1.0) * rs.smooth(0.55, 0.85, names_y)
    rag = kit.noise(11.0, seed=43, octaves=3)[at]
    pale = np.clip(pale + 1.5 * (rag - 0.52) * pale * (1.0 - pale) * 4.0, 0.0, 1.0)  # (the green comes over its flanks in tongues and specks)
    col = FROG + (BACK - FROG) * (0.85 * back)[:, None]
    col = _over(col, BELLY, 0.92 * pale)
    neck = rs.smooth(1.66, 1.76, names_y) * rs.smooth(1.9, 1.86, names_y) * rs.smooth(0.0, 0.6, N[:, 2] - 0.8 * N[:, 1]) * rs.smooth(0.26, 0.16, x)
    col = _over(col, THROAT, 0.9 * neck)
    freckle, _ = kit.cells(19.0, seed=47)
    col = _over(col, FROG, 0.55 * rs.smooth(0.30, 0.18, freckle[at]) * np.maximum(pale, neck) * rs.smooth(0.42, 0.6, rag))
    col = col * (0.88 + 0.26 * rag)[:, None]
    col = _over(col, BLOTCH, 0.92 * _blotches(kit, at, P, N) * (1.0 - 0.9 * pale) * (1.0 - 0.6 * s))
    under = rs.smooth(0.0, 0.8, -N[:, 2] * 0.5 - N[:, 1])
    col = _over(col, BELLY, s * (0.25 + 0.5 * under))
    col = col * k[:, None]
    col = _over(col, FOLD, 0.62 * rs.smooth(0.78, 0.42, ao))
    shine = rs.smooth(1.12, 1.45, k) * rs.smooth(-0.1, 0.6, N[:, 1])
    return _over(col, WET, 0.34 * shine), s, t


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
    the heavy lids of the mounds Tripo's great ones stood in. The colour, and which places are an eye's ball."""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    head = np.isin(names, ['head', 'jaw', 'neck', 'lidL', 'lidR', 'throat'])
    slit = rs.smooth(0.042, 0.002, np.abs(y - held.LIP)) * rs.smooth(0.1, 0.16, z) * head * (s < 0.35)  # (soft: a hard one saws along the texels like teeth)
    col = _over(col, LIP, 0.72 * slit)
    balls = np.zeros(len(P), bool)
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
        balls |= ball
    end = snout.LINE[-1]
    d, up = _unit(snout.LINE[-1] - snout.LINE[-6]), None
    left = np.array([1.0, 0.0, 0.0])
    up = np.cross(d, left)
    for m in (1.0, -1.0):
        hole = end + left * m * 0.021 + up * 0.006
        far = np.linalg.norm(P - hole, axis=1)
        col = _over(col, NOSTRIL, 0.94 * rs.smooth(0.026, 0.014, far) * (s > 0.5) * (N @ d > 0.05))
    return col, balls


def _strap(col, P, N, names, k):
    """The strap of dark hide about its hips, a stitch pale along each edge; the tube and the pouch hang by it."""
    y, x = P[:, 1], np.abs(P[:, 0])
    at, wide = arms.BELT
    on = np.isin(names, ['hips', 'spine', 'thighL', 'thighR', 'chest'])
    h = np.abs(y - (at + 0.02 * np.sin(3.0 * P[:, 0])))
    band = rs.smooth(wide * 0.62, wide * 0.44, h) * on
    col = _over(col, STRAP * (0.7 + 0.45 * k)[:, None], 0.95 * band)
    edge = rs.smooth(0.006, 0.002, np.abs(h - wide * 0.36)) * (np.sin(P @ [150.0, 0.0, 150.0]) > 0.2) * on
    return _over(col, STITCH, 0.35 * edge)


def _ropes(surf, sk, at, P, N, ao, group):
    """The four tentacles: Tripo's rings kept, a yellowish green paler than the body and paler still beneath and toward the tip."""
    d = grown.dressed()
    src, t = d.source(sk, P, group)
    lum = tp.luma(d.colour(sk, src, group))
    near, i = cKDTree(P).query(P, k=9)
    w = np.exp(-(near / 0.016) ** 2) * (group[i] == group[:, None])
    lum = (lum[i] * w).sum(1) / w.sum(1)  # (its fine rings go to a snake's scales at this size)
    k = np.clip(lum / max(float(np.median(lum)), 1e-3), 0.55, 1.45) ** 0.8
    under = rs.smooth(-0.1, 0.7, -N[:, 2] - 0.2 * N[:, 1])
    col = ROPE + (ROPE_TIP - ROPE) * rs.smooth(0.35, 1.0, t)[:, None]
    col = _over(col, ROPE_UNDER, 0.85 * under)
    col = _over(col, FROG, 0.7 * rs.smooth(0.2, 0.02, t))  # (its root is the breast's own green)
    ring = 0.5 + 0.5 * np.cos(2 * np.pi * t * 12.0)
    col = col * (k * (1.0 - 0.22 * ring * rs.smooth(0.05, 0.2, t)))[:, None]
    return _over(col, FOLD, 0.5 * rs.smooth(0.75, 0.4, ao))


def _things(P, kind, J):
    """What it carries: the sword a crude dark plate, its edges chipped bright, its grip bound; the tube a dull knotted reed, corded at
    the mouth; the pouch dark hide with the darts' wet green heads standing in it."""
    q = arms.back(P, kind, J)
    raw = arms.source(kind).colour(q)
    lum = tp.luma(raw)
    k = np.clip(lum / max(float(np.median(lum)), 1e-3), 0.45, 1.9)
    far = arms.along(P, kind, J)
    if kind == 'sword':
        col = IRON * (0.55 + 0.45 * k)[:, None]
        broad = np.abs(q[:, 0])
        edge = rs.smooth(0.042, 0.062, broad) * (far > 0.16)
        col = _over(col, CHIP, 0.62 * edge * (0.5 + 0.5 * rs.smooth(0.8, 1.2, k)))
        rust = rs.smooth(0.2, 0.8, np.sin(P @ [31.0, 17.0, 23.0]) * np.sin(far * 41.0))
        col = _over(col, hexed(0x4C3A22), 0.4 * rust)
        grip = far < 0.11
        bound = STRAP * (0.8 + 0.5 * (np.sin(far * 190.0) > 0.0))[:, None]
        return np.where(grip[:, None], bound, col)
    if kind == 'tube':
        col = REED * (0.5 + 0.5 * k)[:, None]
        knots = np.min([np.abs(far - at) for at in (0.27, 0.52, 0.79)], axis=0)
        col = _over(col, KNOT, 0.75 * rs.smooth(0.022, 0.009, knots))
        cord = (far > 0.05) & (far < 0.15)
        col = np.where(cord[:, None], STRAP * (0.7 + 0.6 * (np.sin(far * 260.0) > 0.0))[:, None], col)
        return _over(col, KNOT * 0.5, 0.9 * rs.smooth(arms.TUBE_LONG - 0.02, arms.TUBE_LONG - 0.006, far))
    col = HIDE_BAG * (0.55 + 0.5 * k)[:, None]
    dart = far > 0.012
    col = np.where(dart[:, None], DART * (0.5 + 0.5 * k)[:, None], col)
    return _over(col, POISON * (0.75 + 0.35 * k)[:, None], 0.92 * rs.smooth(0.05, 0.075, far))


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
    c = _strap(c, P, N, names, np.ones(len(P)))
    c = _feet(kit, at, c, P, N)
    c, eyes = _face(c, P, N, names, s, t)
    col[at] = np.where(eyes[:, None], c / LEVEL, c * (0.80 + 0.24 * ao)[:, None])  # (an eye's as it is meant: its lids' shade and the page's level would take the yellow out of it)
    at = np.nonzero(ropes)
    if len(at[0]):
        col[at] = _ropes(surf, sk, at, surf.pos[at], _unit(surf.nrm[at]), surf.ao[at], group[at]) * (0.82 + 0.22 * surf.ao[at])[:, None]
    for kind, on in held_by.items():
        if on.any():
            col[on] = _things(surf.pos[on], kind, mod.J)
    return np.clip(col * LEVEL, 0, 1) * m[..., None], np.zeros(m.shape)
