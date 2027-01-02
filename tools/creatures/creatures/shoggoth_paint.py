"""
What the shoggoths' own code made, in matter of the generator's (docs/creature_models/shoggoth.md; tools/creatures/wear.py): the pustules that swell out of the
mound and sink back into it, each one of the eyes the generator made on it, green, laid again on the dome that swells; and the throat its front folds open
upon, the inside of the mouth that was made alone for Azathoth, the only one of the generator's that is a mouth and nothing else, brought to the red black of
"wet glistening black-crimson/purple-black folded flesh". The mouths that open in the Elder Shoggoth's flesh are the same one in its
own black slime, with the rings of small stained teeth that its sheet gives them ("Five toothed mouths open in the flesh as a morph ... over a painted ring of
teeth"), as Azathoth's have them (mends/azathoth.py). The rest of the page is shoggoth_kit.paint_shoggoth's, and is not worn.
"""

from __future__ import annotations

import functools

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

import shoggoth_body as bd
import shoggoth_kit as sk_kit
import tripo
import wear_sheet
from wear_retouch import lab, ramp, shown

# The finest eyes the generator made on the mound, one high: the middle of each ball, how wide it is, and which way it looks
EYES = (((-0.071, 0.748, 0.252), 0.0330, (0.06, 0.36, 0.93)), ((0.145, 0.573, 0.383), 0.0286, (0.09, 0.21, 0.97)), ((-0.173, 0.652, 0.280), 0.0234, (-0.29, 0.06, 0.95)))
LIDS = 1.30  # of an eyeball's half width: how far about it is laid with it, its lids and the slime they close in
SHINE = 0.62  # how far a pustule is lit of itself at its lightest
THROAT = (104, 30, 40)  # the wet red of what is within, and the black plum it goes to
WINE = (37, 23, 30)  # what is seen of that red in the mouths of its flesh: by lantern the game makes a crimson of any more
IVORY, STAIN = (196, 184, 152), (92, 72, 52)  # their teeth, and where they stand in the gum
ROWS = (0.600, 21, 0.165, 1.0), (0.435, 18, 0.120, 0.76), (0.300, 13, 0.085, 0.46)  # from the lips in: where they stand, how many, how long, how light
HOLE = (0.01, 0.15), (0.45, 0.47), 0.93  # the generated mouth's own hole: its middle and its half widths, its lips' rim at one; and where its last fold ends
LIPS = 0.62  # where the lips of those mouths end and the hole begins that their morph draws in (shoggoth_morphs.py)
SIDE = 384  # texels a side of the mouth as it is seen from before it


@functools.lru_cache(maxsize=4)
def generated(piece):
    """A generator's body, one high, in its picture as it is worn (mends/)."""
    body = tripo.Body(piece, 1.0)
    body.tex = wear_sheet.original(piece)
    return body


def alight(rgb):
    """How far the greens of a shoggoth are lit of themselves (0..1): “pustules of greenish light”."""
    r, g, b = np.moveaxis(np.asarray(rgb, float), -1, 0)
    return SHINE * ramp(0.24, 0.52, g) * ramp(1.10, 1.30, g / np.maximum(np.maximum(r, b), 0.02))


def _axes(way):
    way = np.asarray(way, float) / np.linalg.norm(way)
    side = np.cross([0.0, 1.0, 0.0], way)
    side = side / np.linalg.norm(side) if np.linalg.norm(side) > 1e-4 else np.array([1.0, 0.0, 0.0])
    return side, np.cross(way, side), way


def pustules(surf, col, glow, piece, scales, specs, eyes):
    """Each of the pustules `specs` as one of the `eyes` of `piece`, by where it lies: the skin beneath it too, which it swells out of. `scales`: from the
    generator's body to the mound."""
    body = generated(piece)
    p = surf.pos[surf.mask]
    made, lit = col[surf.mask], glow[surf.mask]
    for k, sp in enumerate(specs):
        off = p - sp['surface']
        x, y, up = off @ sp['t_side'] / sp['rad'], off @ sp['t_up'] / sp['rad'], off @ sp['normal'] / sp['rad']
        r = np.hypot(x, y)
        on = np.flatnonzero((r < 1.3) & (np.abs(up) < 1.3))
        if not len(on):
            continue
        middle, wide, way = eyes[k % len(eyes)]
        side, high, ahead = _axes(way)
        turn = 2.4 * k * (sp['scale_ratio'] < 1.0)  # (the great ones look out upright, the small ones as they please)
        u, v = LIDS * (x[on] * np.cos(turn) - y[on] * np.sin(turn)), LIDS * (x[on] * np.sin(turn) + y[on] * np.cos(turn))
        rise = np.sqrt(np.clip(1.0 - u * u - v * v, 0.0, 1.0))
        there = np.asarray(middle) + wide * (u[:, None] * side + v[:, None] * high + rise[:, None] * ahead)
        skin = body.colour(p[on] / scales)
        much = ramp(1.0, 0.72, r[on])
        eye = body.colour(there)
        made[on] = skin + (eye - skin) * much[:, None]
        lit[on] = alight(made[on])
    col[surf.mask], glow[surf.mask] = made, lit


@functools.lru_cache(maxsize=1)
def mouth():
    """Azathoth's mouth as it is seen from before it, its lips' rim at one: (SIDE, SIDE, 3) of 0..1, up first."""
    body = tripo.Body('azathoth_mouth', 1.0)
    body.tex = np.asarray(Image.open(wear_sheet.downloaded('azathoth_mouth')).convert('RGB'))  # (as it came: the teeth it is mended with are Azathoth's alone)
    r = np.random.default_rng(3)
    tri = body.P[body.T]
    area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
    who = r.choice(len(tri), 3_000_000, p=area / area.sum())
    w = r.dirichlet(np.ones(3), len(who))
    q, uv = np.einsum('nk,nkd->nd', w, tri[who]), np.einsum('nk,nkd->nd', w, body.UV[who])
    across, up, near = -q[:, 2], q[:, 1], q[:, 0]  # (it was made looking along +x)
    mid, wide = (0.5 * (across.min() + across.max()), 0.52), 0.50
    i, j = (((across - mid[0]) / wide + 1.0) * SIDE / 2).astype(int), ((1.0 - (up - mid[1]) / wide) * SIDE / 2).astype(int)
    on = (i >= 0) & (i < SIDE) & (j >= 0) & (j < SIDE)
    order = np.argsort(near[on])  # (the nearest is written last)
    h, wd = body.tex.shape[:2]
    c = body.tex[np.clip(((1 - uv[on][:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[on][:, 0] * wd).astype(int), 0, wd - 1)][order]
    out = np.zeros((SIDE, SIDE, 3), np.uint8)
    out[j[on][order], i[on][order]] = c
    bare = np.ones((SIDE, SIDE), bool)
    bare[j[on], i[on]] = False
    return out[tuple(distance_transform_edt(bare, return_distances=False, return_indices=True))]  # (past its lips, the nearest of them)


def _apart(p):
    """How far the texels at `p` lie from one another."""
    return float(np.median(cKDTree(p).query(p, 2)[0][:, 1])) if len(p) > 1 else 0.0


def seen_at(x, y, fine):
    """The mouth's own colours at `x`, `y` (its rim at one), each the mean of as much of it as a texel covers, `fine` of its half width: Oklab."""
    blur = max(0.5 * fine * SIDE / 2, 0.5)
    seen = np.stack([gaussian_filter(mouth()[..., k].astype(np.float32), blur) for k in range(3)], -1)
    at = np.stack([(1.0 - y) * SIDE / 2 - 0.5, (x + 1.0) * SIDE / 2 - 0.5])
    return lab(np.stack([map_coordinates(seen[..., k], at, order=1, mode='nearest') for k in range(3)], -1))


def gullet(x, y, fine):
    """The colours of the open mouth at `x`, `y`, its texels `fine` apart: red black folds going down to nothing."""
    ok = seen_at(x, y, fine)
    r = np.hypot(x, y)
    red = lab(np.asarray(THROAT, np.float32))
    ok[:, 1:] += (red[1:] * np.clip(ok[:, 0] / red[0], 0.0, 1.3)[:, None] - ok[:, 1:]) * (0.9 * ramp(0.85, 0.45, r))[:, None]
    ok[:, 0] *= (0.70 + 0.30 * ramp(0.10, 0.60, r)) * (1.0 - 0.45 * ramp(0.60, 0.95, r))  # (its lips are of the black slime)
    return shown(ok) / 255.0


def _chance(k, n):
    """A number of 0..1 of each tooth's own."""
    v = np.sin(k * 127.1 + n * 311.7) * 43758.5453
    return v - np.floor(v)


def teeth(ok, x, y, seed):
    """Rings of small teeth laid over the colours `ok` (Oklab) of a mouth at `x`, `y`, its rim at one: they stand in the gum and point to its middle, no two of
    a size, one missing here and there, each round and wet and stained where it stands, the rows within smaller and darker. `seed`: each mouth's own."""
    r, turn = np.hypot(x, y), np.arctan2(y, x) / (2.0 * np.pi)
    ivory, stain = lab(np.asarray(IVORY, np.float32)), lab(np.asarray(STAIN, np.float32))
    worn = np.clip(ok[:, 0] / max(float(np.median(ok[r < LIPS, 0])), 1e-3), 0.5, 1.6) ** 0.35  # (the pits of the picture they stand on are in them too)
    for row in reversed(range(len(ROWS))):
        root, many, long, bright = ROWS[row]
        u = (turn + 0.5) * many + 0.37 * row + 0.34 * np.sin(2.0 * np.pi * (3.0 * turn + 0.31 * seed + 0.2 * row))
        k = np.mod(np.floor(u), many) + 100.0 * row + 1000.0 * seed
        size = 0.50 + 0.50 * _chance(k, 1.0)
        along = (root + 0.030 * np.sin(2.0 * np.pi * (2.0 * turn + 0.17 * seed)) - r) / (long * size)  # 0 where it stands in the gum, 1 at its point
        across = (u - np.floor(u) - 0.5 - 0.44 * (_chance(k, 2.0) - 0.5) * np.clip(along, 0.0, 1.0)) / (0.32 + 0.14 * _chance(k, 3.0))
        across = across * np.maximum(r, 0.05) / (root - 0.25 * long)  # (the gum narrows inward, a tooth does not)
        wide = np.clip(1.0 - np.clip(along, 0.0, 1.0), 0.0, 1.0) ** 0.62 * np.sqrt(np.clip(along * 9.0 + 1.0, 0.0, 1.0))
        there = (_chance(k, 4.0) > 0.10).astype(float)
        off = np.abs(across) / np.maximum(wide, 0.05)
        shade = there * ramp(1.75, 0.9, off) * ramp(-0.25, 0.05, along) * ramp(1.45, 0.95, along)
        ok[:, 0] *= 1.0 - 0.60 * shade
        tooth = there * ramp(1.0, 0.86, off) * ramp(-0.10, -0.02, along) * ramp(1.0, 0.95, along)
        round_ = np.clip(across / np.maximum(wide, 1e-3), -1.0, 1.0)
        light = 0.61 * bright * worn * (0.70 + 0.30 * _chance(k, 5.0)) * (1.0 - 0.38 * round_ ** 2) * (0.45 + 0.55 * ramp(0.0, 0.45, along))
        light = light + 0.18 * bright * np.exp(-((round_ + 0.28) / 0.18) ** 2) * ramp(0.12, 0.4, along)
        stained = np.maximum(ramp(0.55, 0.0, along), 0.30 * _chance(k, 6.0))[:, None]
        own = ivory + (stain - ivory) * stained
        hue = own[:, 1:] * np.clip(light / own[:, 0], 0.0, 1.0)[:, None]
        ok[:, 0] += (light - ok[:, 0]) * tooth
        ok[:, 1:] += (hue - ok[:, 1:]) * tooth[:, None]
    return ok


def _round(x, y):
    """Where on the generated mouth a place of a mouth in the flesh is taken from: its hole as round, as wide and as central as the morph opens it."""
    (mx, my), (wx, wy), rim = HOLE
    r = np.maximum(np.hypot(x, y), 1e-6)
    c, s = x / r, y / r
    along = mx * c + my * s
    last = np.sqrt(np.maximum(along ** 2 - mx ** 2 - my ** 2 + rim ** 2, 0.0)) - along  # (from the hole's middle to the last fold, that way)
    edge = 1.0 / np.hypot(c / wx, s / wy)
    at = np.where(r < LIPS, edge * r / LIPS, edge + (last - edge) * (r - LIPS) / (1.0 - LIPS))
    return mx + at * c, my + at * s


def scar(x, y, fine, skin, seed):
    """The same folds in the slime `skin` they lie in: its own black and its own hue, and within the lips a gum of black wine with its teeth, going down to
    nothing: “wet glistening black-crimson/purple-black folded flesh” (the sheet). Of light the tale gives the mass its greenish pustules alone: nothing here is
    lit of itself, and what gleams is the teeth."""
    ok, own = seen_at(*_round(x, y), fine), lab(np.median(skin, 0) * 255.0)
    r = np.hypot(x, y)
    ok[:, 0] *= own[0] / max(float(np.median(ok[(r > LIPS) & (r < 0.95), 0])), 1e-3)
    wine = lab(np.asarray(WINE, np.float32))
    far = ramp(LIPS + 0.03, LIPS - 0.10, r)[:, None]
    most = own[0] * (2.1 - 1.0 * far[:, 0])
    ok[:, 0] = most * np.tanh(ok[:, 0] / most)
    ok[:, 1:] = np.clip(ok[:, 0] / own[0], 0.0, 1.3)[:, None] * own[1:] * (1.0 - far) + np.clip(ok[:, 0] / wine[0], 0.0, 1.0)[:, None] * wine[1:] * far
    ok[:, 0] *= 1.0 - 0.94 * ramp(0.44, 0.16, r)
    ok[:, 1:] *= ramp(0.10, 0.40, r)[:, None]
    return teeth(ok, x, y, seed)


def drawn(x, y, fine, skin, seed):
    """`scar`, each texel the mean of nine places in it, for a tooth is a few of them wide: 0..1."""
    by = (-fine / 3.0, 0.0, fine / 3.0)
    return np.mean([shown(scar(x + i, y + j, fine, skin, seed)).astype(np.float32) for i in by for j in by], 0) / 255.0


def throat(surf, col, glow, bone, at, wide):
    """The throat `bone`, as it is seen from before it: `at` its middle, `wide` its rim's half width."""
    on = surf.mask & (surf.bone == bone)
    if on.any():
        p = surf.pos[on]
        col[on], glow[on] = gullet((p[:, 0] - at[0]) / wide, (p[:, 1] - at[1]) / wide, _apart(p) / wide), 0.0


def mouths(surf, col, glow, piece, scales, specs, share):
    """The mouths `specs` that its flesh opens (their morphs draw them in): each so far (`share`) told from the slime about it, so that one that has yet to
    tear open "reads as a scar, not a mouth" (docs/DECISIONS.md)."""
    body = generated(piece)
    p = surf.pos[surf.mask]
    made, lit = col[surf.mask], glow[surf.mask]
    for k, mo in enumerate(specs):
        side, high, ahead = _axes(mo['normal'])
        off = (p - mo['surface']) / mo['rad']
        x, y = off @ side, off @ high
        r = np.hypot(x, y)
        on = np.flatnonzero((r < 1.3) & (np.abs(off @ ahead) < 1.3))
        if not len(on):
            continue
        skin = body.colour(p[on] / scales)
        shut = drawn(x[on], y[on], _apart(off[on]), skin, k + 0.5 * (share < 1.0))
        made[on] = skin + (shut - skin) * (share * ramp(0.98, 0.84, r[on]))[:, None]
        lit[on] = alight(made[on])
    col[surf.mask], glow[surf.mask] = made, lit


def paint(surf, kit, skin, mod, sk):
    sx, sy = bd.scales()
    pod_idx = {sk.index(b) for b in bd.POD_BONES}
    eye_map = {sk.index(sp['name']): i for i, sp in enumerate(bd.EYE_SPECS)}
    bone = sk.index('mawThroat')
    col, glow = sk_kit.paint_shoggoth(surf, kit, bd.raw(), sx, sy, pod_idx, bd.EYE_SPECS, eye_map, bone)
    pustules(surf, col, glow, bd.ID, np.array([sx, sy, sx]), bd.EYE_SPECS, EYES)
    throat(surf, col, glow, bone, bd.maw_center(), bd.MAW_R * 0.80)
    return col, glow
