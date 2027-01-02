"""
The gug's page (docs/creature_models/gug.md): the textures Tripo AI painted on the body, the paw and the head, found again on the baked mesh
(each piece in its own frame) and brought to one hide: a deep brown-black fur whose lights are a dull brown, the palms and finger pads
grey-pink, the bare skin about the eyes a dark grey, the slit's inside a dark wet red. Where the ape's head was cut away there was no fur to
find: there the back's own is laid. The talons are horn-yellow, darker at their roots, the fangs a dirtier yellow, the eyes a wet pink with
a black pupil. The stone is painted here: grey rock, pale lichen at its crown, dark earth on its foot. Nothing glows.

Since 2026-12-28 it wears the generator's own pictures (gug_wear.py, mends/gug.py). Of this page only the eyes, with the dark skin about
them, and the stone are seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import gug_body as gb
import gug_face
import gug_paw as gp
import gug_skin as skin
import gug_stone
import tripo_paint as tp

DARK = np.array([0x10, 0x0c, 0x0a]) / 255  # the fur's deep
FUR = np.array([0x2f, 0x25, 0x1f]) / 255  # its middle
LIGHT = np.array([0x68, 0x55, 0x45]) / 255  # its lights
NEAR = 28  # how many of the ape's own faces a texel of the trunk is the mean of (a texel is 5 cm: fewer, and its strands turn to specks)
TAPS = [(0.0, 0.0, 0.0), *[tuple(0.017 * np.array(v)) for v in ((1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1), (0, 1.4, 0), (0, -1.4, 0))]]
EVEN = 0.8  # how much of the ape's broad pale places (half a metre and wider) is taken out of its fur, its strands kept
PALM = np.array([0xa2, 0x80, 0x78]) / 255  # the grey-pink of the palms
LID = np.array([0x6a, 0x60, 0x5a]) / 255  # the bare skin about the eyes and the lips
MOUTH = np.array([0x5e, 0x10, 0x12]) / 255
THROAT = np.array([0x1e, 0x04, 0x05]) / 255
HORN = np.array([0xd6, 0xb0, 0x54]) / 255
ROOT = np.array([0x5a, 0x3c, 0x1c]) / 255
FANG = np.array([0xe2, 0xc8, 0x6c]) / 255
PINK = np.array([0xe0, 0x7e, 0x8c]) / 255
VEIN = np.array([0x9c, 0x2e, 0x3a]) / 255
ROCK = np.array([0x74, 0x74, 0x70]) / 255
LICHEN = np.array([0xb2, 0xb8, 0x94]) / 255
EARTH = np.array([0x2c, 0x20, 0x16]) / 255


def furred(lum, middle):
    """A fur's brightness brought to the one hide: its own darks and lights kept about the middle."""
    v = np.clip(lum / max(middle, 1e-3), 0.0, 3.0)
    lo = np.clip(v, 0, 1)[..., None]
    hi = np.clip((v - 1.0) / 1.7, 0, 1)[..., None]
    return (DARK + (FUR - DARK) * lo) * (1 - hi) + LIGHT * hi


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


def _rock(q, noise):
    """The stone of the circles they reared, at points of its own measure: weathered grey rock, cloudy in the large and grained in the small, pitted and cracked,
    with crusts of pale lichen that thin out down from its crown, and the earth it stood in on its foot. `noise`: (how wide its clouds are in metres, which)."""
    down = q[:, 1] / gug_stone.LONG + 0.5  # 0 its crown, 1 its foot
    grain = 0.34 * noise(0.45, 31) + 0.28 * noise(0.16, 32) + 0.22 * noise(0.06, 33) + 0.16 * noise(0.022, 34)
    out = ROCK * np.clip(0.95 + 2.2 * (grain - 0.5), 0.35, 1.75)[:, None]
    out *= 1.0 - 0.55 * tp.ramp(0.30, 0.18, noise(0.05, 35))[:, None]  # its pits
    bent = q[:, 0] * 0.8 + q[:, 1] * 0.45 + 0.30 * noise(0.60, 36) + 0.07 * noise(0.12, 37)
    split = np.abs((bent / 0.42) % 1.0 - 0.5) * 0.42
    out *= 1.0 - 0.60 * (tp.ramp(0.012, 0.003, split) * tp.ramp(0.46, 0.58, noise(0.30, 38)))[:, None]  # its cracks: long, aslant, and broken off
    crust = 0.55 * noise(0.20, 39) + 0.30 * noise(0.07, 40) + 0.15 * noise(0.025, 41)
    pale = tp.ramp(0.52, 0.60, crust + 0.16 * tp.ramp(0.60, 0.0, down) - 0.11)
    out = out + (LICHEN * (0.72 + 0.56 * noise(0.03, 42))[:, None] - out) * (0.80 * pale)[:, None]
    earth = tp.ramp(0.62, 0.80, down + 0.16 * (noise(0.18, 43) - 0.5) + 0.08 * (noise(0.05, 44) - 0.5))
    return out + (EARTH * (0.65 + 0.75 * noise(0.05, 45))[:, None] - out) * (0.92 * earth)[:, None]


def paint(surf, kit, how, mod, sk):
    m, p = surf.mask, surf.pos
    names = np.array(sk.names)
    bone = names[np.clip(surf.bone, 0, len(names) - 1)]
    col = np.zeros(p.shape)
    stone = m & (bone == 'stone')
    eyes = m & np.isin(bone, ['eyeL', 'eyeR'])
    face = m & ~eyes & np.isin(bone, ['head', 'jawL', 'jawR', 'browL', 'browR'])
    paws = {paw: m & np.isin(bone, ['fore' + paw, 'hand' + paw, *[d + paw for d in skin.DIGITS]]) for paw in skin.PAWS}
    body = m & ~stone & ~eyes & ~face
    for on in paws.values():
        body &= ~on
    # the fur of the trunk, the legs and the great arms
    raw = _trunk(p[body])
    lum = tp.luma(raw)
    middle = float(np.median(lum))
    col[body] = furred(lum, middle)
    # the forearms and paws, each in the part's own frame
    source = gb.body('arm')
    for paw, on in paws.items():
        q = skin.own(paw, p[on])
        c = _tapped(source, q, 1.0, gp.as_made)
        y = tp.luma(c)
        skinlike = tp.ramp(0.05, 0.16, c[:, 0] - 0.5 * (c[:, 1] + c[:, 2])) * tp.ramp(1.10, 0.92, q[:, 1])
        hairy = skinlike < 0.3
        fur = furred(y, float(np.median(y[hairy])) if hairy.any() else 0.20)
        great = tp.ramp(1.28, 1.52, q[:, 1])[:, None]  # up into the great arm's own hide
        fur = fur * (1 - great) + furred(tp.luma(_trunk(p[on])), middle) * great
        bare = PALM * np.clip(0.35 + 1.25 * y / 0.42, 0.25, 1.25)[:, None]
        bare = bare * 0.7 + 0.3 * c
        out = fur * (1 - skinlike[:, None]) + bare * skinlike[:, None]
        shells = [(P, T, P[:3].mean(0), P[-1]) for _, P, T in gp.talons()]
        hit, along = _near(_dense(shells), q, 0.010)
        horn = HORN + (ROOT - HORN) * np.clip(1.0 - along / 0.45, 0, 1)[:, None] ** 1.5
        horn = horn * (0.82 + 0.35 * along)[:, None]
        out[hit] = horn[hit]
        col[on] = out
    # the head
    q = p[face] - gb.HEAD_AT
    c = _tapped(gb.body('head'), q, 0.6)
    back = surf.nrm[face][:, 2]
    y = tp.luma(c)
    red = tp.reds(c)
    ax = np.abs(q[:, 0])
    lip_x = np.interp(q[:, 1], [v[0] for v in gug_face.LIP], [v[1] for v in gug_face.LIP])
    lip_z = np.interp(q[:, 1], [v[0] for v in gug_face.LIP], [v[2] for v in gug_face.LIP])
    inside = tp.ramp(0.035, -0.01, ax - lip_x) * tp.ramp(0.02, -0.03, q[:, 2] - lip_z) * tp.ramp(-0.65, -0.25, back) * tp.ramp(-0.26, -0.18, q[:, 2])
    bare = np.exp(-(np.linalg.norm((np.stack([ax, q[:, 1], q[:, 2]], 1) - gug_face.EYE['at']) * [1.0, 0.9, 0.6], axis=1) / 0.12) ** 2)
    bare = np.maximum(bare, 0.9 * tp.ramp(0.075, 0.02, np.abs(ax - lip_x - 0.03)) * tp.ramp(-0.10, 0.0, q[:, 2] - lip_z + 0.06))
    out = furred(y, float(np.median(y)))
    out = out * (1 - bare[:, None]) + (LID * np.clip(0.30 + 1.6 * y, 0.25, 1.3)[:, None]) * bare[:, None]
    wet = MOUTH + (THROAT - MOUTH) * tp.ramp(0.05, 0.32, lip_z - q[:, 2])[:, None]
    wet = wet * np.clip(0.7 + 1.6 * y, 0.6, 1.4)[:, None]
    much = np.clip(np.maximum(inside, 0.8 * red * (ax < 0.2) * (q[:, 2] > -0.18)), 0, 1)[:, None]
    out = out * (1 - much) + wet * much
    shells = [(P, T, P[:3].mean(0), P[-1]) for _, P, T in gug_face.fangs()]
    hit, along = _near(_dense(shells), q, 0.007)
    tooth = FANG + (ROOT - FANG) * np.clip(1.0 - along / 0.5, 0, 1)[:, None] ** 1.6
    out[hit] = (tooth * (0.85 + 0.3 * along)[:, None])[hit]
    col[face] = out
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
        out = np.where((c > 0.72)[:, None], np.array([0.62, 0.18, 0.24]), out)
        out = np.where((c > 0.90)[:, None], np.array([0.03, 0.01, 0.015]), out)
        light = r @ gb.unit(look + np.array([0.25 * s, 0.55, 0.0]))
        out = np.where((light > 0.955)[:, None], np.array([0.97, 0.92, 0.90]), out)
        col[on] = out
    # the stone
    if stone.any():
        col[stone] = _rock(gug_stone.own(p[stone]), lambda wide, seed: kit.noise(1.0 / wide, seed=seed)[stone])
    lit = 0.80 + 0.25 * surf.ao
    col *= lit[..., None]
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
