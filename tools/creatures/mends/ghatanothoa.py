"""
Ghatanothoa's pictures (tools/creatures/wear_retouch.py): the heap, and the root-end and the trunk that were generated alone and came each in a colour of its
own. They are one hide here: slate grey, plum below, mauve at the ends.
"""

from __future__ import annotations

from wear_retouch import ramp

SLATE, PLUM, MAUVE = (96, 98, 102), (92, 74, 86), (128, 100, 122)


def _heap(p):
    """“partly squamous and partly rugose” (Out of the Aeons). Beside the trunk that was cut from it stood two lumps the colour of horn, and their rims are
    left: they go as grey as the hide. The generator had painted it as if the light came from its left alone: its right half lay in a shade three times as dark,
    down the middle of the face."""
    p.dye(SLATE, 0.9, p.hue(55, 35) * ramp(0.035, 0.060, p.strength))
    p.evened(0.43, 0.70, wide=0.45, most=1.8)


def _root(p):
    """“gigantic—tentacled—proboscidian—octopus-eyed” (Out of the Aeons): its scales came as blue as a mackerel and its belly the pink of salmon, on a grey
    heap. The scales go the heap's grey, a little colder, and nearly as light; the flesh plum, and mauve toward the end; the suckers keep their bone."""
    z = p.at[0][..., 2]
    end = ramp(0.45, 0.02, (z - z.min()) / (z.max() - z.min()))
    colour = ramp(0.012, 0.030, p.strength)
    scales, flesh = p.hue(250, 75) * colour, p.hue(25, 50) * colour
    p.light(1.30, scales, about=0.45).dye((92, 98, 106), 0.88, scales)
    p.dye(PLUM, 0.75, flesh * (1.0 - end))
    p.dye(MAUVE, 0.75, flesh * end)


def _trunk(p):
    """The same: its violet blue goes grey, with a breath of plum. Its mouth stays the dark red it came."""
    p.dye((92, 88, 96), 0.80, p.hue(275, 65))


MENDED = {'ghatanothoa': _heap, 'ghatanothoa_root': _root, 'ghatanothoa_trunk': _trunk}
