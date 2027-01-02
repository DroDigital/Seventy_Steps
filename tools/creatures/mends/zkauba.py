"""
Zkauba's pictures (tools/creatures/wear_retouch.py): the pieces his second body is made of. He is one beast and they were made one by one, a trunk lit blue
from its left, arms white as plaster, a dark brown head, a snout of pale clay. And of his first, in “a waxen mask and loose costume”: its coat, and what
there is behind the wax, the same head in a second picture of its own, dark.
"""

from __future__ import annotations

import numpy as np

from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

HIDE = (150, 142, 131)  # "grey", and warm: the trunk's own where no blue light was painted on it
GREY = (146, 143, 139)  # and as it is seen from a step off, folds and all: what the arms and the snout are to be beside it
WOOD = (46, 43, 38)  # his clock's own front
EYES = (0.226, 0.607, 0.20), (-0.113, 0.609, 0.24)  # (as generated it looks a little to its left)


def _trunk(p):
    """The generator had it stand by a blue lamp: the side that lamp shone on takes the hide's own colour, each wrinkle as light as it was."""
    blue = p.hue(255, 70) * ramp(0.004, 0.02, p.strength)
    p.dye(HIDE, 0.9, blue).dye(HIDE, 0.35)
    _loins(p)


def _loins(p):
    """The strips that hung before its belly were cut away (zkauba_flesh.py), and what was hidden behind them came black, in ragged scraps: “rugose”
    (Through the Gates of the Silver Key) as the rest of him, a hide in shadow, its folds a little lighter than its creases."""
    q, _ = p.at
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    there = ramp(0.12, 0.09, np.abs(x)) * ramp(0.46, 0.50, y) * ramp(0.72, 0.66, y) * ramp(-0.03, 0.01, z)
    dark = there * ramp(0.31, 0.19, p.L)
    p.L = p.L + dark * (0.22 + 0.45 * p.L - p.L)
    p.dye(HIDE, 0.8, dark, least=0.5)


def _drawn(p, light, apart, where):
    """As light as the hide it is joined to, and its folds as deep beside their ridges: both pieces came smooth and evenly lit, the trunk and the head in hard
    light."""
    mean = np.average(p.L[p.laid], weights=np.broadcast_to(where, p.L.shape)[p.laid])
    p.L = np.clip(p.L + where * (light + apart * (p.L - mean) - p.L), 0.06, 0.96)


def _arm(p):
    """The ringed horn of the arms, white as it came, is the trunk's grey; the gleam along each ring stays."""
    horn = ramp(0.35, 0.5, p.L)
    _drawn(p, 0.50, 1.7, horn)
    p.dye(GREY, 0.7, horn)


def _head(p):
    """“night-black, burning, almost irisless eyes” (Through the Gates of the Silver Key): they came a glassy brown. And the hide of the head let up toward
    the trunk's."""
    eyes = np.maximum(*(p.ball(at, (0.078, 0.070, 0.10), 0.22) for at in EYES))
    p.light(1.16, (1.0 - eyes) * ramp(0.30, 0.42, p.L), about=0.70).dye(HIDE, 0.4, 1.0 - eyes)
    p.ab = p.ab * (1.0 - 0.9 * eyes[..., None])
    p.light(0.45, eyes, about=0.62)


def _snout(p):
    """As pale and smooth as clay: the grey of the muzzle it is grown on, and its rings as deep as the muzzle's wrinkles."""
    _drawn(p, 0.45, 1.9, 1.0)
    p.dye(GREY, 0.75)


def _key(p):
    """The Silver Key itself, "tarnished, its signs in relief" (docs/creature_models/zkauba.md): it came the grey of pewter, and among his black claws or on a
    white mitten it was not seen. Silver, the tarnish left in its signs and hollows."""
    p.light(1.0 + 0.50 * ramp(0.25, 0.50, p.L)).dye((222, 216, 200), 0.7)


def _hidden(p):
    """What lies behind the wax until “the whole waxen visage came loose” (Through the Gates of the Silver Key): “his own head, made small and dark”
    (docs/creature_models/zkauba.md). Between the hat's brim and the collar it is no paler than they are."""
    p.light(0.48)
    p.ab = p.ab * 0.4


def _clothes(p):
    """The sheet's “near-black cloth, worn at the elbows”: so black it came that by moon and from behind no fold of it was seen. The whole of it let up a
    little, and what is worn, the ridges of the folds and the elbows, more."""
    q, n = p.at
    much = p.laid.astype(np.float32)

    def about(share):
        """Its light about each place, as far as so much of the picture's side."""
        wide = share * p.L.shape[0]
        return gaussian_filter(p.L * much, wide) / np.maximum(gaussian_filter(much, wide), 1e-3)

    ridge = ramp(0.0, 0.05, about(0.002) - about(0.02))
    elbow = np.exp(-(((np.abs(q[..., 0]) - 0.205) / 0.06) ** 2 + ((q[..., 1] - 0.665) / 0.07) ** 2)) * ramp(0.4, -0.4, n[..., 2])
    p.light(1.22 + 0.13 * ridge + 0.13 * elbow)


def _mitten(p):
    """“large white mittens”: so white they came, and blue down one side, that in the game they were two flat discs. White wool still, and warm; what
    folds they have at the cuff and the thumb deeper."""
    p.L = np.clip(0.85 + 1.4 * (p.L - 0.885), 0.05, 0.95)
    p.dye((238, 230, 210), 0.8)


def _clock(p):
    """The “coffin-shaped clock” (docs/creature_models/zkauba.md) was asked for in “thick dark almost black wood with thin worn mouldings along every edge”, and only
    its front and back came so: its flanks were lit by the same blue lamp as his trunk, and stood beside them like sheets of zinc. They take the front's colour
    and its darkness, what is finer than a board left as it was and a little stronger; the disc and the iron ring are not touched."""
    q, n = p.at
    metal = np.maximum(ramp(0.066, 0.070, q[..., 2]) * ramp(0.55, 0.57, q[..., 1]), ramp(-0.070, -0.074, q[..., 2]) * ramp(0.55, 0.57, q[..., 1]) * ramp(0.06, 0.05, np.abs(q[..., 0])))
    flank = ramp(0.35, 0.60, np.maximum(np.abs(n[..., 0]), np.abs(n[..., 1]))) * (1.0 - metal)
    came = p.L.copy()
    p.evened(0.285, 1.0, flank, wide=0.05)
    mean = np.where(came > 0.02, 0.285 * came / np.maximum(p.L, 1e-3), came)  # (what the light about each place was)
    p.L = np.clip(p.L * (1.0 + 0.3 * flank * np.clip(came / np.maximum(mean, 1e-3) - 1.0, -0.5, 0.8)), 0.04, 0.9)
    p.dye(WOOD, 0.9, flank)


MENDED = {'zkauba_trunk': _trunk, 'zkauba_arm': _arm, 'zkauba_head': _head, 'zkauba_snout': _snout, 'zkauba_hidden': _hidden, 'zkauba_clothes': _clothes,
          'zkauba_mitten': _mitten, 'zkauba_key': _key, 'zkauba_clock': _clock}
COPIES = {'zkauba_hidden': 'zkauba_head'}
