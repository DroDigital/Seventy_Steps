"""
Zkauba's pictures (tools/creatures/wear_retouch.py): the pieces his second body is made of. He is one beast and they were made one by one, a trunk lit blue
from its left, arms white as plaster, a dark brown head, a snout of pale clay.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

HIDE = (150, 142, 131)  # "grey", and warm: the trunk's own where no blue light was painted on it
EYES = (0.226, 0.607, 0.20), (-0.113, 0.609, 0.24)  # (as generated it looks a little to its left)


def _trunk(p):
    """The generator had it stand by a blue lamp: the side that lamp shone on takes the hide's own colour, each wrinkle as light as it was."""
    blue = p.hue(255, 70) * ramp(0.004, 0.02, p.strength)
    p.dye(HIDE, 0.9, blue).dye(HIDE, 0.35)


def _arm(p):
    """The ringed horn of the arms, white as it came, is the trunk's grey; the gleam along each ring stays."""
    horn = ramp(0.35, 0.5, p.L)
    p.dye(HIDE, 0.6, horn).light(0.76, horn, about=0.80)


def _head(p):
    """“night-black, burning, almost irisless eyes” (Through the Gates of the Silver Key): they came a glassy brown. And the hide of the head let up toward
    the trunk's."""
    eyes = np.maximum(*(p.ball(at, (0.078, 0.070, 0.10), 0.22) for at in EYES))
    p.light(1.16, (1.0 - eyes) * ramp(0.30, 0.42, p.L), about=0.70).dye(HIDE, 0.4, 1.0 - eyes)
    p.ab = p.ab * (1.0 - 0.9 * eyes[..., None])
    p.light(0.45, eyes, about=0.62)


def _snout(p):
    """As pale and smooth as clay: the grey of the muzzle it is grown on."""
    p.dye(HIDE, 0.75).light(0.80, about=0.82)


MENDED = {'zkauba_trunk': _trunk, 'zkauba_arm': _arm, 'zkauba_head': _head, 'zkauba_snout': _snout}
