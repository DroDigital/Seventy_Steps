"""
What is painted of the Innsmouth man (docs/creature_models/innsmouth_hybrid.md; "The Shadow over Innsmouth"). His body wears the generator's own picture:
Joe Sargent's narrow head and "bulging, watery-blue eyes that seemed never to wink", "some sparse yellow hairs", the shabby blue civilian clothes. Painted here:
the lantern in his left hand (innsmouth_hybrid_lantern.py), for the hunt is seen by "lanterns bobbing in the darkness": tin, dull and pitted, its iron that of
a spear of Leng (wear_swatch.py, 2026-12-28), rusted in its seams and worn bright along its rims; the globe smoked black to its shoulder with the flame
standing low in it; the guard's wires before the glass; and it is lit. And his other skin, the far stage the tale names, "all aout o' shape" (invented,
fitting: the sheet): all his flesh gone over to his kind's, the Deep One's own greyish-green hide in the light and the wrinkles his face has, with a film
over the eyes like a dead fish's.
"""

from __future__ import annotations

from math import tau

import numpy as np

import innsmouth_hybrid_lantern as lantern
import tripo_paint as tp
import wear_swatch as swatch

HIDE = ('deep_one', 180, (-0.11, 0.11, 0.505, 0.60), 90)  # the small of its back
KIN = 1.3  # metres it would stand, as large as its hide is laid on him
GREEN = np.array([0.450, 0.490, 0.415])
MEAN = 0.50  # how light his own flesh is in the mean
CLOUDED = np.array([0.74, 0.78, 0.66])  # his eyes under the film, as light as they get
STEEL = ('man_of_leng_spear', 90, (0.41, 0.61, 0.79, 0.97), 40)  # a leaf-shaped point, seen flat
SPEAR = 0.9
TIN, RUST = (0.310, 0.300, 0.280), (0.300, 0.180, 0.110)
AMBER, FLAME = np.array([0.60, 0.29, 0.07]), np.array([1.00, 0.88, 0.54])  # the smoked glass with the light behind it, and before the flame itself
ROUND = 0.055  # how far the globe stands from the lantern's middle (m), about
WIRE = 0.0030


def paint(surf, kit, skin_name, mod, sk):
    m = surf.mask
    carried = m & (surf.bone == sk.index('lantern'))
    own = m & ~carried
    col, glow = np.zeros(surf.pos.shape), np.zeros(m.shape)
    col[own] = mod.made().colour(surf.pos[own])
    if skin_name == 'eldritch':
        col = _gone_over(surf, kit, col, own, mod)
    if carried.any():
        tin, lit = _lantern(surf, carried)
        col, glow = np.where(carried[..., None], tin, col), np.where(carried, lit, 0.0)
    return np.clip(col, 0, 1) * m[..., None], glow


def _flesh(surf, col, own, mod):
    """How much each place of him is bare flesh: all of the face, the neck and the hands but the yellow hair, and nothing that is blue or the cap's grey."""
    pos, lum = surf.pos, tp.luma(col)
    head = (pos[..., 1] > 1.36) & (np.abs(pos[..., 0]) < 0.16)
    wrist, knuckle = (np.array(mod.J[k]) for k in ('wrist', 'knuckle'))
    fingers = np.linalg.norm(pos * np.where(pos[..., :1] < 0, [-1.0, 1.0, 1.0], 1.0) - (wrist + (knuckle - wrist) * 1.15), axis=-1)
    hand = fingers < 0.20
    red, blue = (col[..., 0] - col[..., 1]) / (lum + 0.05), (col[..., 2] - col[..., 0]) / (lum + 0.05)
    yellow = tp.ramp(0.30, 0.48, (col[..., 1] - col[..., 2]) / (lum + 0.05))
    bare = tp.ramp(0.02, 0.10, red) * (1.0 - yellow) * tp.ramp(0.05, -0.05, blue)
    cap = head & (pos[..., 1] > 1.713)
    return own * np.where(head, bare * ~cap, np.where(hand, tp.ramp(0.42, 0.24, blue), 0.0))


def _gone_over(surf, kit, col, own, mod):
    lum, flesh = tp.luma(col), _flesh(surf, col, own, mod)
    eyes = np.zeros(lum.shape)
    for k in ('eyeL', 'eyeR'):
        eyes = np.maximum(eyes, tp.ramp(0.027, 0.023, np.linalg.norm(surf.pos - np.array(mod.ANCHORS[k][1]), axis=-1)))
    eyes = eyes * tp.ramp(0.06, 0.0, col[..., 0] - col[..., 2]) * own  # (all that is no flesh there)
    on = flesh > 0.0
    hide = swatch.toned(swatch.laid(surf, HIDE, KIN, (0.0, -1.0, 0.0), seed=3, on=on, wide=0.05, even=0.3), on, GREEN, contrast=1.15, hues=1.1)
    hide = hide * np.clip(lum / MEAN, 0.10, 1.6)[..., None]
    hide = hide * (0.80 + 0.35 * kit.noise(18.0, seed=8))[..., None]
    out = col + (hide - col) * (0.88 * flesh)[..., None]  # (what was red in him shows through a little: his sores, the rims of his eyes)
    film = CLOUDED * (0.42 + 0.58 * tp.ramp(0.05, 0.65, lum))[..., None]
    return out + (film - out) * eyes[..., None]


def _lantern(surf, on):
    """The lantern's colours where it is `on` the page, and how far each place of it is lit of itself."""
    pos = surf.pos
    share = (lantern.GRIP[1] - lantern.TOP - pos[..., 1]) / lantern.LONG  # (0 at the cap, 1 at the tank's foot)
    x, z = pos[..., 0] - lantern.GRIP[0], pos[..., 2] - lantern.GRIP[2]
    iron = swatch.laid(surf, STEEL, SPEAR, (0.0, -1.0, 0.0), seed=6, on=on, wide=0.05, even=0.4)
    light = iron.mean(-1) / max(float(iron[on].mean()), 1e-6)
    tin, rust = swatch.toned(iron, on, TIN, contrast=1.4, hues=0.7), swatch.toned(iron, on, RUST, contrast=1.5)
    seam = np.min([np.abs(share - t) for t in (0.145, 0.775, 0.985)], axis=0)
    out = tin + (rust - tin) * np.clip(0.15 + 0.7 * tp.ramp(0.06, 0.0, seam) * tp.ramp(0.6, 1.2, light) + 0.25 * (share > 0.78), 0.0, 1.0)[..., None]
    rim = np.min([np.abs(share - t) for t in (0.0, 0.165, *lantern.GLASS, 0.80, 0.955)], axis=0)
    out = out * (0.75 + 0.70 * tp.ramp(0.014, 0.004, rim))[..., None]
    beside = np.abs((np.arctan2(x, z) / tau * 4.0) % 1.0 - 0.5) / 4.0 * tau * ROUND  # (four wires up and down, on the corners between ahead and the sides)
    wire = (beside < WIRE) | (np.abs(share - 0.475) * lantern.LONG < WIRE)
    globe = tp.ramp(lantern.GLASS[0], lantern.GLASS[0] + 0.02, share) * tp.ramp(lantern.GLASS[1], lantern.GLASS[1] - 0.02, share) * ~wire
    flame = np.exp(-(((share - 0.590) / 0.080) ** 2))  # (it stands low in the glass, over the wick)
    soot = tp.ramp(0.48, 0.27, share)
    glass = (AMBER + (FLAME - AMBER) * flame[..., None]) * ((1.0 - 0.82 * soot) * (0.80 + 0.20 * light))[..., None]
    return out + (glass - out) * globe[..., None], globe * (0.35 + 0.60 * flame) * (1.0 - 0.7 * soot)
