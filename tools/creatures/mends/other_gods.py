"""
The Other Gods' pictures (tools/creatures/wear_retouch.py): “the blind, voiceless, tenebrous, mindless Other Gods” (The Dream-Quest of Unknown Kadath).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp


def _flesh(p):
    """The dead pink of soles, palms and the snout's inside, which stays as it is."""
    return p.hue(20, 60) * ramp(0.02, 0.05, p.strength)


def _toes(p):
    """The bare lobes of its feet, and the red that stands between them."""
    return p.hue(15, 60) * ramp(0.012, 0.024, p.strength) * ramp(0.095, 0.080, p.at[0][..., 1])


def _hide(p):
    """Its left breast came as asked, near black and wet, its back and its right flank the dull grey of a dry elephant: that light is brought down to the
    breast's, and what gleamed still gleams. Its toes came the red of a sore foot, and redder between: “the soles and palms a dead pink-grey”, no red. They are
    given the pink-grey its paws are made of, weaker by a third, their creases left."""
    toes = _toes(p)
    p.evened(0.27, 0.85, 1.0 - np.maximum(_flesh(p), toes), 0.05)
    p.light(1.07, toes)
    p.dye((141, 122, 125), 0.85, toes)


def _arm(p):
    """The arms, made alone, came blue; they are the trunk's black."""
    p.ab = p.ab * (1.0 - 0.6 * p.hue(250, 70) * (1.0 - _flesh(p)))[..., None]


MENDED = {'other_gods': _hide, 'other_gods_arm': _arm, 'other_gods_paw': _arm}
