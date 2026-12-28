"""
The Dunwich Horror's pictures (tools/creatures/wear_retouch.py): “all grey, with kinder blue or purple rings” (The Dunwich Horror). The generator made its egg
sallow, its trunk a short thick drum nearly black between the folds, with thin bands of blue that are lost where it is drawn out into a long limb, and its loose
rope blue from end to end.
"""

from __future__ import annotations

import numpy as np

from paint import _value_noise
from wear_retouch import ramp

BLUE, PURPLE = (50, 58, 90), (72, 54, 84)  # the colours its own bands have
TRUNK = (0.120, PURPLE), (0.305, BLUE), (0.505, PURPLE), (0.690, BLUE)  # how high on the drum each of its rings lies: about where it has its own bands
ROPE = 0.105  # from one ring of a loose rope to the next, of its length


def _height(q):
    """How high a place counts for the rings: they waver as the folds do, and their edges are ragged."""
    return q[..., 1] + 0.030 * (_value_noise(q * 5.0, 3) - 0.5) + 0.014 * (_value_noise(q * 26.0, 4) - 0.5)


def _ring(y, at, wide):
    """How far a place is in a ring that lies `at` a height."""
    return ramp(wide, wide * 0.35, np.abs(y - at))


def _trunk(p):
    """The grey between the folds lifted, the wet lights left as they are; and each of its bands a whole ring round it."""
    y = _height(p.at[0])
    p.light(1.24, 1.0, about=0.46)
    red = p.hue(10, 60) * ramp(0.020, 0.040, p.strength)  # (the flesh of its mouth)
    p.ab = p.ab * (1.0 - 0.6 * ramp(0.030, 0.012, p.strength) * (1.0 - red))[..., None]
    for at, colour in TRUNK:
        ring = _ring(y, at, 0.040) * (1.0 - red)
        p.light(0.72, ring, about=0.55).dye(colour, 0.85, ring, least=0.5)


def _rope(p):
    """Grey as the rest of it, and blue or purple in rings only."""
    y = _height(p.at[0])
    p.dye((150, 148, 146), 0.86)
    p.light(1.12, 1.0, about=0.46)
    for k in range(int(0.90 / ROPE) + 1):  # (none on its tip)
        ring = _ring(y, 0.06 + k * ROPE, 0.026)
        p.light(0.72, ring, about=0.55).dye(BLUE if k % 2 else PURPLE, 0.85, ring, least=0.5)


def _egg(p):
    """The sallow of its ropes and of the rims of its eyes taken half way to grey; the eyes, and the blue and purple in the folds, are as they came."""
    p.ab = p.ab * (1.0 - 0.55 * p.hue(88, 60) * ramp(0.075, 0.045, p.strength))[..., None]


MENDED = {'dunwich_trunk2': _trunk, 'dunwich_rope': _rope, 'dunwich_body': _egg}
