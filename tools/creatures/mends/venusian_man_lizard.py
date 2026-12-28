"""
The Venusian man-lizard's pictures (tools/creatures/wear_retouch.py): the body, the stump, the snout and the tentacle were made one by one, and each came of a
colour of its own: a green front and a grey back, lime feet, a colourless nose, feelers of brass.
"""

from __future__ import annotations

import numpy as np

from paint import _value_noise
from wear_retouch import ramp

HIDE, BLOTCH = (86, 104, 56), (62, 62, 36)  # the green the generator gave its arms and its thighs, a little fuller: by moon the game lays blue over all of it
PALE = (122, 126, 82)
MUD = (82, 66, 42)
EYES = ((0.0793, 0.946, 0.109), (-0.0793, 0.946, 0.109))


def _blotched(q, fine, seed):
    """How far each place lies in a blotch of its hide (0..1), so many of them to its height."""
    return ramp(0.53, 0.63, 0.7 * _value_noise(q * fine, seed) + 0.3 * _value_noise(q * fine * 3.1, seed + 1)).astype(np.float32)


def _mud(q, dry, wet):
    """How far each place is muddied: not at all from the height `dry` up, wholly under `wet`, its edge run and splashed."""
    return ramp(dry, wet, q[..., 1] + 0.16 * (_value_noise(q * [14.0, 5.0, 14.0], 3) - 0.5) + 0.10 * (_value_noise(q * 31.0, 4) - 0.5)).astype(np.float32)


def _body(p):
    """“the green, slimy, frog-like skin” (In the Walls of Eryx): its front came a frog's and its back grey stone. Its belly, its scabs and its eyes stay as they were."""
    q, n = p.at
    front = ramp(-0.10, 0.25, n[..., 2]) * (1.0 - ramp(0.085, 0.115, np.abs(q[..., 0]))) * ramp(0.38, 0.44, q[..., 1]) * (1.0 - ramp(0.86, 0.88, q[..., 1]))
    belly = np.maximum(p.hue(84, 34) * ramp(0.030, 0.048, p.strength) * ramp(-0.35, 0.05, n[..., 2]), 0.85 * front * (1.0 - p.hue(122, 34)))
    eyes = np.maximum(*(p.ball(at, 0.040) for at in EYES))
    blue = p.hue(250, 95) * ramp(0.005, 0.013, p.strength)  # the shade the generator laid down its right side
    skin = np.maximum(1.0 - belly, blue) * (1.0 - eyes)
    back = 1.0 - p.hue(122, 40) * ramp(0.030, 0.050, p.strength)
    p.dye(HIDE, 0.45 + 0.50 * back, skin)
    spots = _blotched(q, 21.0, 7) * skin * ramp(0.35, -0.25, n[..., 2])
    p.dye(BLOTCH, 0.70, spots).light(0.78, spots, about=0.50)
    mud = _mud(q, 0.42, 0.18)
    p.dye(MUD, 0.70, mud * skin).light(0.86, mud * skin, about=0.50)


def _stump(p):
    """“their odd, thick stumps, and their suction-discs made curious noises in the mud”: of the hide of the leg they stand under, and muddied from the disc upward."""
    mud = _mud(p.at[0], 1.45, 0.40)
    p.dye(HIDE, 0.95).light(0.84, about=0.60).dye(MUD, 0.90, mud).light(0.84, mud, about=0.55)


def _snout(p):
    """“with a snout like a tapir's”: of its head's green, paler beneath."""
    under = ramp(0.1, 0.8, p.at[1][..., 2])
    p.dye(HIDE, 0.92, 1.0 - 0.45 * under).light(0.86, 1.0 - 0.5 * under, about=0.62)


def _tentacle(p):
    """“four long, ropy pectoral tentacles”: flesh of its breast, not brass."""
    p.dye(PALE, 0.92).light(0.92, about=0.60)


MENDED = {'venusian_man_lizard': _body, 'eryx_stump': _stump, 'eryx_snout': _snout, 'eryx_tentacle': _tentacle}
