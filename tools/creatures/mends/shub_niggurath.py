"""
Shub-Niggurath's pictures (tools/creatures/wear_retouch.py): the storm of hair, her horns, legs, ropes and muzzles, each made alone. “The Black Goat of the
Woods with a Thousand Young”: the generator took black at its word, and by the moon she was a hole in the sky. No lantern reaches past her knees, so
what her hair is like has to be in the picture: the light that was painted on it is made stronger and its folds stay black.
"""

from __future__ import annotations

import numpy as np
from scipy import ndimage

from wear_retouch import ramp

BURNT = (124, 103, 88)  # black with brown in it, as wet bark and burnt hair have; the five came grey, olive and blue
BRIGHT = 0.60  # past this a gleam is not made stronger still


def _lit(p, middle, to, by, bright=BRIGHT, over=None):
    """What is as light as `middle` made as light as `to`, and what differs from it `by` times as different (what is lighter, `over` times); past `bright` a
    gleam grows by half of that."""
    lit = to + (p.L - middle) * np.where(p.L > middle, over or by, by)
    p.L = np.maximum(np.where(lit > bright, bright + (lit - bright) * 0.45, lit), 0.6 * p.L)
    return p


def _hair(p):
    _lit(p, 0.18, 0.31, 2.1).dye(BURNT, 0.55)


def _horn(p):
    _lit(p, 0.21, 0.32, 1.7).dye(BURNT, 0.40)


def _leg(p):
    _lit(p, 0.18, 0.30, 1.8).dye(BURNT, 0.50)


STUB = ((0.005, 0.594, 0.023), 0.024), ((-0.022, 0.604, -0.010), 0.020)  # what a broken-off root on each of her ropes has its colour from


def _loose(p, to):
    """The rootlets that hang loose about the rope came an even dull grey, and made stronger each was a white splinter: what is light over the whole of an
    island of the picture is taken down to `to`, and the gleams on it stay."""
    island, count = ndimage.label(p.laid)
    for k, place in enumerate(ndimage.find_objects(island, count), 1):
        on = island[place] == k
        even = np.percentile(p.L[place][on], 40)
        if even > to:
            p.L[place][on] = np.maximum(p.L[place][on] - (even - to), 0.35 * p.L[place][on])


def _rope(p):
    """Wet: the gleams on it are the brightest she has, and white, for a wet light takes no colour from what is under it: by the moon they are all that is
    seen of the rope that hangs before her."""
    _loose(p, 0.11)
    _lit(p, 0.13, 0.27, 2.6, bright=0.90, over=4.7)
    for middle, wide in STUB:  # (it stands out of the rope alone: with a gleam all over it, it was a splinter of white)
        p.light(0.42, p.ball(middle, wide))
    gleam = ramp(0.40, 0.62, p.L)
    p.dye(BURNT, 0.55 * (1.0 - gleam)).ab *= (1.0 - 0.7 * gleam)[..., None]


def _mouth(p):
    _lit(p, 0.22, 0.32, 1.5).dye(BURNT, 0.30)


MENDED = {'shub_niggurath': _hair, 'shub_niggurath_horn': _horn, 'shub_niggurath_leg': _leg, 'shub_niggurath_rope': _rope, 'shub_niggurath_mouth': _mouth}
