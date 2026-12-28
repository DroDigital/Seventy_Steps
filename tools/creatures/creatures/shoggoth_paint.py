"""
What the shoggoths' own code made, in matter of the generator's (docs/creature_models/shoggoth.md; tools/creatures/wear.py): the pustules that swell out of the
mound and sink back into it, each one of the eyes the generator made on it, green, laid again on the dome that swells; and the throat its front folds open
upon, the inside of the mouth that was made alone for Azathoth, the only one of the generator's that is a mouth and nothing else, brought to the red black of
"wet glistening black-crimson/purple-black folded flesh". The rest of the page is shoggoth_kit.paint_shoggoth's, and is not worn.
"""

from __future__ import annotations

import functools

import numpy as np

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
    body = generated('azathoth_mouth')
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
    return out


def gullet(x, y):
    """The colours of the open mouth at `x`, `y` (its rim at one): red black folds going down to nothing, no finer than the places asked for lie."""
    by = int(np.clip(SIDE / max(2.0 * np.sqrt(((np.hypot(x, y) < 1.0).sum()) / np.pi), 1.0), 1, 8))
    side = SIDE // by
    seen = mouth()[:side * by, :side * by].reshape(side, by, side, by, 3).mean((1, 3))
    i, j = np.clip(((x + 1.0) * side / 2).astype(int), 0, side - 1), np.clip(((1.0 - y) * side / 2).astype(int), 0, side - 1)
    ok = lab(seen[j, i])
    r = np.hypot(x, y)
    red = lab(np.asarray(THROAT, np.float32))
    ok[:, 1:] += (red[1:] * np.clip(ok[:, 0] / red[0], 0.0, 1.3)[:, None] - ok[:, 1:]) * (0.9 * ramp(0.85, 0.45, r))[:, None]
    ok[:, 0] *= 0.70 + 0.30 * ramp(0.10, 0.60, r)
    return shown(ok) / 255.0


def throat(surf, col, glow, bone, at, wide):
    """The throat `bone`, as it is seen from before it: `at` its middle, `wide` its rim's half width."""
    on = surf.mask & (surf.bone == bone)
    if on.any():
        p = surf.pos[on]
        col[on], glow[on] = gullet((p[:, 0] - at[0]) / wide, (p[:, 1] - at[1]) / wide), 0.0


def mouths(surf, col, glow, piece, scales, specs, share):
    """The mouths `specs` that its flesh opens (their morphs draw them in), so far shown while they are shut: the same folds, dark, in the slime about them."""
    body = generated(piece)
    p = surf.pos[surf.mask]
    made, lit = col[surf.mask], glow[surf.mask]
    for mo in specs:
        side, high, ahead = _axes(mo['normal'])
        off = (p - mo['surface']) / mo['rad']
        x, y = off @ side, off @ high
        r = np.hypot(x, y)
        on = np.flatnonzero((r < 1.3) & (np.abs(off @ ahead) < 1.3))
        skin = body.colour(p[on] / scales)
        made[on] = skin + (gullet(x[on], y[on]) - skin) * (share * ramp(0.98, 0.72, r[on]))[:, None]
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
