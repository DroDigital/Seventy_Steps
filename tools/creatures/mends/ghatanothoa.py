"""
Ghatanothoa's pictures (tools/creatures/wear_retouch.py): the heap, and the root-end and the trunk that were generated alone and came each in a colour of its
own. They are one hide here: slate grey, plum below, mauve at the ends.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SLATE, PLUM, MAUVE = (92, 96, 105), (92, 74, 86), (128, 100, 122)
EYES = ((-0.242, 0.466, 0.068, 0.055), (0.011, 0.484, 0.057, 0.044), (0.259, 0.470, 0.068, 0.058))  # across and up, the body one high: middle and half size
HIDE = ('ghatanothoa', 90, (-0.34, 0.16, 0.42, 0.74), 0)  # the hide of its left flank


def _heap(p):
    """“partly squamous and partly rugose” (Out of the Aeons). Beside the trunk that was cut from it stood two lumps the colour of horn, and their rims are
    left: they go as grey as the hide. The generator had painted it as if the light came from its left alone, warm there and cold on its right, half as light:
    the edge ran down the middle of the face. And its three eyes, which lie behind the balls that move in the game, were seen white at the rims of the lids:
    there is hide in their place."""
    p.dye(SLATE, 0.9, p.hue(55, 35) * ramp(0.035, 0.060, p.strength))
    p.evened(0.46, 0.90, wide=0.45, most=2.2).dye(SLATE, 0.7)
    q, n = p.at
    eyes = np.max([ramp(1.45, 1.15, np.hypot((q[..., 0] - x) / wide, (q[..., 1] - y) / high)) for x, y, wide, high in EYES], 0)
    eyes = eyes * ramp(0.20, 0.30, q[..., 2]) * ramp(-0.2, 0.2, n[..., 2])
    light, colour = p.covered(eyes > 0.0, HIDE, np.array([0.0, -1.0, 0.0]), wide=0.05, even=0.5)
    p.over(0.88 * light, colour, eyes)


def _root(p):
    """“gigantic—tentacled—proboscidian—octopus-eyed” (Out of the Aeons): its scales came as blue as a mackerel and its belly the pink of salmon, on a grey
    heap. The scales go the heap's grey, a little colder, and nearly as light; the flesh plum, and mauve toward the end; the suckers keep their bone."""
    z = p.at[0][..., 2]
    end = ramp(0.45, 0.02, (z - z.min()) / (z.max() - z.min()))
    colour = ramp(0.012, 0.030, p.strength)
    scales, flesh = p.hue(250, 75) * colour, p.hue(25, 50) * colour
    p.light(1.30, scales, about=0.45).dye(SLATE, 0.88, scales)
    p.dye(PLUM, 0.75, flesh * (1.0 - end))
    p.dye(MAUVE, 0.75, flesh * end).light(1.16, about=0.60)


def _trunk(p):
    """The same: its violet blue goes the heap's slate, with a breath of plum, and it is lifted to the heap's light, for it came a third darker than what it
    grows from. Its mouth stays the dark red it came."""
    skin = 1.0 - p.hue(25, 50) * ramp(0.03, 0.06, p.strength)
    p.dye((92, 92, 101), 0.80, p.hue(275, 65)).light(1.28, skin, about=0.62)


MENDED = {'ghatanothoa': _heap, 'ghatanothoa_root': _root, 'ghatanothoa_trunk': _trunk}
