"""
Ghatanothoa's pictures (tools/creatures/wear_retouch.py): the heap, and the root-end and the trunk that were generated alone and came each in a colour of its
own. They are one hide here: slate grey, plum below, mauve at the ends.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from paint import _value_noise
from wear_retouch import ramp

SLATE, PLUM, MAUVE = (92, 96, 105), (92, 74, 86), (128, 100, 122)
DARK = (82, 58, 76)  # the plum of the heap, that is wide and lies in its shade
EYES = ((-0.242, 0.466, 0.068, 0.055), (0.011, 0.484, 0.057, 0.044), (0.259, 0.470, 0.068, 0.058))  # across and up, the body one high: middle and half size
LEAVES = 0.675  # of a root's length: above this its scales go over into hide
LARGE = 3.7  # the heap's height in the root's, as they lie on the creature
HIDE = ('ghatanothoa', 90, (-0.34, 0.16, 0.42, 0.74), 0)  # the hide of its left flank


def _heap(p):
    """“partly squamous and partly rugose” (Out of the Aeons). Beside the trunk that was cut from it stood two lumps the colour of horn, and their rims are
    left: they go as grey as the hide. The generator had painted it as if the light came from its left alone, warm there and cold on its right, half as light:
    the edge ran down the middle of the face. And its three eyes, which lie behind the balls that move in the game, were seen white at the rims of the lids:
    there is hide in their place. So there is at its foot, where the generator had made it black beneath and nothing but folds: that is what is seen between
    the roots. It is slate grey and dark plum (its sheet): the plum lies in its folds, in clouds over its hide, and all about its foot."""
    p.dye(SLATE, 0.9, p.hue(55, 35) * ramp(0.035, 0.060, p.strength))
    white = np.maximum(p.L, 0.80)
    p.evened(0.42, 0.90, wide=0.45, most=2.2).dye(SLATE, 0.7)
    q, n = p.at
    around = np.degrees(np.arctan2(q[..., 0], q[..., 2]))
    p.light(1.22, ramp(-150.0, -115.0, around) * ramp(20.0, -5.0, around), about=0.50)
    p.L = np.minimum(p.L, white)  # (what was lifted out of the dark is not to be whiter than what lay in the light)
    about = gaussian_filter(p.L, 30)
    p.L = p.L + 0.30 * np.maximum(p.L - about, 0.0)  # (the ridges as bright as they were, on a darker hide)
    ragged = _value_noise(q * 14.0, 17) - 0.5
    front = ramp(-52.0, -38.0, around) * ramp(58.0, 44.0, around)  # (here the black folds reach higher, to where the trunk stood)
    foot = ramp(0.105, 0.070, q[..., 1] - 0.05 * front + 0.03 * ragged)
    foot = np.maximum(foot, front * ramp(0.34, 0.24, q[..., 1]) * ramp(0.30, 0.20, gaussian_filter(p.L, 3)))
    light, colour = p.covered(foot > 0.0, HIDE, np.array([0.0, -1.0, 0.0]), wide=0.05, even=0.5)
    p.over(1.05 * light, colour, foot)
    eyes = np.max([ramp(1.45, 1.15, np.hypot((q[..., 0] - x) / wide, (q[..., 1] - y) / high)) for x, y, wide, high in EYES], 0)
    eyes = eyes * ramp(0.20, 0.30, q[..., 2]) * ramp(-0.2, 0.2, n[..., 2])
    light, colour = p.covered(eyes > 0.0, HIDE, np.array([0.0, -1.0, 0.0]), wide=0.05, even=0.5)
    p.over(0.88 * light, colour, eyes)
    low, deep = ramp(0.44, 0.10, q[..., 1]), ramp(0.02, -0.06, p.L - gaussian_filter(p.L, 30))
    clouds = ramp(0.42, 0.62, 0.65 * _value_noise(q * 3.2, 41) + 0.35 * _value_noise(q * 9.0, 43))
    plum = np.maximum(low, clouds) * (0.40 + 0.60 * ramp(0.07, -0.02, p.L - gaussian_filter(p.L, 30)))  # (the ridges stay slate)
    p.light(0.88, low, about=0.66).light(0.74, plum, about=0.62).dye(DARK, np.maximum(0.85 * deep, 0.85 * plum), least=0.8)


def _root(p):
    """“gigantic—tentacled—proboscidian—octopus-eyed” (Out of the Aeons): its scales came as blue as a mackerel and its belly the pink of salmon, on a grey
    heap. The scales go the heap's grey, a little colder, and nearly as light; the flesh plum, and all of it mauve toward the end; the suckers keep their bone.
    “Partly squamous and partly rugose”: where each grows out of the heap its scales thin out and go over into the heap's hide, scale by scale."""
    z = p.at[0][..., 2]
    end = ramp(0.45, 0.02, (z - z.min()) / (z.max() - z.min()))
    colour = ramp(0.012, 0.030, p.strength)
    scales, flesh = p.hue(250, 75) * colour, p.hue(25, 50) * colour
    p.light(1.30, scales, about=0.45).dye(SLATE, 0.88, scales).light(1.18, scales * end, about=0.55).dye(MAUVE, 0.85, scales * end, least=0.6)
    p.dye(PLUM, 0.75, flesh * (1.0 - end))
    p.dye(MAUVE, 0.75, flesh * end).light(1.16, about=0.60)
    ragged = _value_noise(p.at[0] * 5.0, 31) - 0.5 + 1.6 * (gaussian_filter(p.L, 3) - gaussian_filter(p.L, 40))  # (the lightest of the scales go last)
    leaves = LEAVES + 0.05 * ragged * scales - 0.040 * (1.0 - scales)
    bare = ramp(0.0, 0.055, (z - z.min()) / (z.max() - z.min()) - leaves)
    light, colour = p.covered(bare > 0.0, HIDE, np.array([0.0, 0.0, -1.0]), size=LARGE, wide=0.9, even=0.5)
    p.over(0.92 * light, colour, bare).dye(DARK, 0.6, bare)  # (as plum as the heap's foot, where it stands)


def _trunk(p):
    """The same: its violet blue goes the heap's slate, with plum in its folds and in clouds over it, and it is let up a little, for it came a third darker
    than what it grows from: no more than that, for it is reared into the light. Its mouth stays the dark red it came."""
    skin = 1.0 - p.hue(25, 50) * ramp(0.03, 0.06, p.strength)
    p.dye((92, 92, 101), 0.80, p.hue(275, 65)).light(1.08, skin, about=0.62)
    clouds = 0.7 * ramp(0.30, 0.75, 0.6 * _value_noise(p.at[0] * 4.0, 45) + 0.4 * _value_noise(p.at[0] * 11.0, 47))
    folds = np.maximum(clouds, ramp(0.01, -0.06, p.L - gaussian_filter(p.L, 25)))
    p.light(0.88, skin * clouds, about=0.62).dye(DARK, 0.65, skin * folds)


MENDED = {'ghatanothoa': _heap, 'ghatanothoa_root': _root, 'ghatanothoa_trunk': _trunk}
