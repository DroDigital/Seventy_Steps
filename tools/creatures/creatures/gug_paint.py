"""
The gug's page (docs/creature_models/gug.md): the textures Tripo AI painted on the body, the paw and the head, worn as they were made (tripo_page.py;
the author, 2026-12-24), found again on the baked mesh, each piece in its own frame: the trunk's brown-black fur, the paw's and its knuckles, the
head's black hair and wrinkled gums. The three were lit in three rooms: the arm and the head are brought to the trunk's own colour and to one
brightness ("black-furred"), the light painted into them is evened and their highlights are held. Where the ape's head was cut away there was no fur
to find: there the back's own is laid. Put right by the sheet's words: "the palms and pads grey-pink" (Tripo's a dark red-brown), "the inside of the
long mouth dark red" (Tripo's nearly black). Painted still, being made in code: the talons horn-yellow, darker at their roots, the fangs a dirtier
yellow, the eyes a wet pink with a black pupil, the stone's grey rock, its lichen and the earth on its foot. Nothing glows.
"""

from __future__ import annotations

import numpy as np

import gug_body as gb
import gug_face
import gug_paw as gp
import gug_skin as skin
import gug_stone
import tripo_page as page
import tripo_paint as tp
from tripo_match import cast, matched

MIDDLE = 0.10  # the one fur's brightness: black, its strands told by the moon
NEAR = 28  # how many of the ape's own faces a texel of the trunk is the mean of (a texel is 5 cm: fewer, and its strands turn to specks)
TAPS = [(0.0, 0.0, 0.0), *[tuple(0.017 * np.array(v)) for v in ((1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1), (0, 1.4, 0), (0, -1.4, 0))]]
EVEN = 0.8  # how much of the ape's broad pale places (half a metre and wider) is taken out of its fur, its strands kept
PALM = np.array([0xa2, 0x80, 0x78]) / 255  # the palms' grey-pink
BARE = 1.9  # how much brighter than the fur the palms stand
MOUTH = np.array([0x4a, 0x0e, 0x10]) / 255
THROAT = np.array([0x1a, 0x04, 0x05]) / 255
HORN = np.array([0xa6, 0x86, 0x40]) / 255
ROOT = np.array([0x4a, 0x32, 0x1a]) / 255
FANG = np.array([0xb4, 0x9c, 0x54]) / 255
PINK = np.array([0xb6, 0x7c, 0x7e]) / 255
VEIN = np.array([0x9c, 0x2e, 0x3a]) / 255
ROCK = np.array([0x4e, 0x4e, 0x4b]) / 255
LICHEN = np.array([0x76, 0x7a, 0x62]) / 255
EARTH = np.array([0x26, 0x1c, 0x14]) / 255


_CLOUD = {}


def _folded(v, lo, hi):
    """A length laid to and fro between two ends, so that a patch of hide covers any length at its own scale."""
    t = np.mod(v - lo, 2 * (hi - lo))
    return lo + np.minimum(t, 2 * (hi - lo) - t)


def _trunk(p):
    """The trunk's own colour at points of the joined body (its straightened skin's nearest), the back's fur laid where nothing is near."""
    from scipy.spatial import cKDTree
    if not _CLOUD:
        b = gb.body('trunk')
        tris = b.P[b.T]
        mid = tris.mean(1)
        uv = b.UV.mean(1)
        h, w = b.tex.shape[:2]
        tone = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)].astype(float) / 255
        P = gb.straighten(mid)
        back = (P[:, 2] < -0.8) & (np.abs(P[:, 0]) < 1.0) & (P[:, 1] > 2.2) & (P[:, 1] < 4.1)
        lum = tp.luma(tone)
        few = np.random.default_rng(7).choice(len(P), 5000, replace=False)
        near = cKDTree(P[few])
        broad = np.array([lum[few][i].mean() for i in near.query_ball_point(P[few], 0.5)])
        tone = tone * ((np.median(lum) / np.maximum(broad[near.query(P, k=6)[1]].mean(1), 0.02)) ** EVEN)[:, None]
        _CLOUD.update(tree=cKDTree(P), tone=tone, flat=cKDTree(P[back][:, :2]), hide=tone[back])
    d, i = _CLOUD['tree'].query(p, k=NEAR)
    own = _CLOUD['tone'][i].mean(1)
    u = np.stack([_folded(p[:, 0], -0.9, 0.9), _folded(p[:, 1] - p[:, 2], 2.3, 4.0)], 1)
    laid = _CLOUD['hide'][_CLOUD['flat'].query(u, k=NEAR)[1]].mean(1)
    k = tp.ramp(0.05, 0.12, d[:, 0])[:, None]
    return own * (1 - k) + laid * k


def _tapped(body, q, scale=1.0, as_made=lambda v: v):
    """A piece's own colour at points of its frame, the mean of a few about each."""
    return np.mean([body.colour(as_made(q + scale * np.asarray(t))) for t in TAPS], 0)


def _near(points_tris, p, within):
    """Which points lie on any of some small shells, and how far along each it is given (0..1)."""
    from scipy.spatial import cKDTree
    P, A = points_tris
    d, i = cKDTree(P).query(p)
    return d < within, A[i]


def _dense(shells, k=10):
    """Points spread over shells' triangles, each with how far it is from the shell's root to its tip (0..1)."""
    out, along = [], []
    grid = np.array([(i, j, k - i - j) for i in range(k + 1) for j in range(k + 1 - i)], float) / k
    for pts, tris, root, tip in shells:
        q = (grid @ pts[tris]).reshape(-1, 3)
        way = np.asarray(tip) - root
        out.append(q)
        along.append(np.clip((q - root) @ way / (way @ way), 0, 1))
    return np.concatenate(out), np.concatenate(along)


def paint(surf, kit, how, mod, sk):
    m, p = surf.mask, surf.pos
    names = np.array(sk.names)
    bone = names[np.clip(surf.bone, 0, len(names) - 1)]
    stone = m & (bone == 'stone')
    eyes = m & np.isin(bone, ['eyeL', 'eyeR'])
    face = m & ~eyes & np.isin(bone, ['head', 'jawL', 'jawR', 'browL', 'browR'])
    paws = {paw: m & np.isin(bone, ['fore' + paw, 'hand' + paw, *[d + paw for d in skin.DIGITS]]) for paw in skin.PAWS}
    # the fur of the trunk, the legs and the great arms, and up the forearms where the great arm's own hide goes over into the paw's
    col, _ = page.worn(surf, lambda q, _: _trunk(q), MIDDLE, reach=0.5, share=0.3, knee=1.8, top=3.2, where=m & ~stone & ~eyes & ~face)
    lean = cast(col[m & np.isin(bone, ['fore' + paw for paw in skin.PAWS], invert=True) & (tp.luma(col) > 0)])
    # the forearms and paws, each in the part's own frame
    for paw, on in paws.items():
        if not on.any():
            continue
        q = skin.own(paw, p[on])
        raw = _tapped(gb.body('arm'), q, 1.0, gp.as_made)
        c = page.worn(surf, lambda *_: raw, MIDDLE, reach=0.3, share=0.4, knee=1.8, top=3.0, where=on)[0][on]  # noqa: B023
        c = matched(c, cast(c), lean, 0.7)
        bare = tp.ramp(0.05, 0.16, raw[:, 0] - 0.5 * (raw[:, 1] + raw[:, 2])) * tp.ramp(1.10, 0.92, q[:, 1])
        c = page.toward(c, PALM, 0.6 * bare) * (1.0 + (BARE - 1.0) * bare)[:, None]
        great = tp.ramp(1.28, 1.52, q[:, 1])[:, None]  # up into the great arm's own hide
        c = c * (1 - great) + col[on] * great
        shells = [(P, T, P[:3].mean(0), P[-1]) for _, P, T in gp.talons()]
        hit, along = _near(_dense(shells), q, 0.010)
        horn = HORN + (ROOT - HORN) * np.clip(1.0 - along / 0.45, 0, 1)[:, None] ** 1.5
        c[hit] = (horn * (0.82 + 0.35 * along)[:, None])[hit]
        col[on] = c
    # the head
    q = p[face] - gb.HEAD_AT
    raw = _tapped(gb.body('head'), q, 0.6)
    c = page.worn(surf, lambda *_: raw, MIDDLE, reach=0.3, share=0.4, knee=1.8, top=3.0, where=face)[0][face]
    c = matched(c, cast(c), lean, 0.7)
    back = surf.nrm[face][:, 2]
    ax = np.abs(q[:, 0])
    lip_x = np.interp(q[:, 1], [v[0] for v in gug_face.LIP], [v[1] for v in gug_face.LIP])
    lip_z = np.interp(q[:, 1], [v[0] for v in gug_face.LIP], [v[2] for v in gug_face.LIP])
    inside = tp.ramp(0.035, -0.01, ax - lip_x) * tp.ramp(0.02, -0.03, q[:, 2] - lip_z) * tp.ramp(-0.65, -0.25, back) * tp.ramp(-0.26, -0.18, q[:, 2])
    wet = MOUTH + (THROAT - MOUTH) * tp.ramp(0.05, 0.32, lip_z - q[:, 2])[:, None]
    c = c + (wet * np.clip(tp.luma(c) / MIDDLE, 0.6, 1.4)[:, None] - c) * (0.85 * inside)[:, None]
    shells = [(P, T, P[:3].mean(0), P[-1]) for _, P, T in gug_face.fangs()]
    hit, along = _near(_dense(shells), q, 0.007)
    tooth = FANG + (ROOT - FANG) * np.clip(1.0 - along / 0.5, 0, 1)[:, None] ** 1.6
    c[hit] = (tooth * (0.85 + 0.3 * along)[:, None])[hit]
    col[face] = c
    # the eyes: wet pink, veined at the rim, a black pupil, a light laid on it
    for s, name in ((1, 'eyeL'), (-1, 'eyeR')):
        on = m & (bone == name)
        if not on.any():
            continue
        r = (p[on] - gb.HEAD_AT - np.array(gug_face.EYE['at']) * [s, 1, 1]) / gug_face.EYE['round']
        look = gb.unit(np.array(gug_face.EYE['look']) * [s, 1, 1])
        c = r @ look
        around = np.arctan2(r[:, 1], r[:, 0])
        vein = tp.ramp(0.75, 0.15, c) * (0.55 + 0.45 * np.sin(9 * around + 3 * np.sin(4 * around)))
        out = PINK + (VEIN - PINK) * np.clip(vein, 0, 1)[:, None]
        out = np.where((c > 0.72)[:, None], np.array([0.48, 0.14, 0.19]), out)
        out = np.where((c > 0.90)[:, None], np.array([0.03, 0.01, 0.015]), out)
        light = r @ gb.unit(look + np.array([0.25 * s, 0.55, 0.0]))
        out = np.where((light > 0.955)[:, None], np.array([0.80, 0.75, 0.73]), out)
        col[on] = out
    # the stone
    if stone.any():
        q = gug_stone.own(p[stone])
        down = q[:, 1] / gug_stone.LONG + 0.5  # 0 its crown, 1 its foot
        grain = 0.86 + 0.16 * np.sin(23 * q[:, 0] + 7 * np.sin(9 * q[:, 1])) + 0.10 * np.sin(31 * q[:, 1] + 12 * q[:, 2])
        out = ROCK * grain[:, None]
        pale = tp.ramp(0.45, 0.05, down) * (0.5 + 0.5 * np.sin(17 * q[:, 0] + 11 * q[:, 1]))
        out = out + (LICHEN - out) * (0.75 * np.clip(pale, 0, 1))[:, None]
        out = out + (EARTH - out) * (0.92 * tp.ramp(0.60, 0.80, down + 0.05 * np.sin(14 * q[:, 0])))[:, None]
        col[stone] = out
    col *= page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
