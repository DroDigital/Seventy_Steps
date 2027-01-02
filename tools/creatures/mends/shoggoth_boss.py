"""
The Elder Shoggoth's pictures (tools/creatures/wear_retouch.py): the mass, and the one tentacle its pseudopods and the lesser shoggoth's are dressed in.
"""

from __future__ import annotations

import numpy as np

from mends.shoggoth import PUSTULE, SHEEN, eyes_of, glistening
from wear_retouch import ramp


def _shoggoth_boss(p):
    """“myriads of temporary eyes forming and unforming as pustules of greenish light all over the tunnel-filling front” (At the Mountains of Madness): its eyes
    came the yellow and the rose of old ivory. Its slime is black, and the lesser one's (`glistening`); the white of the backdrop had run into three clefts of its
    foot."""
    foot = ramp(0.20, 0.16, p.at[0][..., 1])
    glistening(p, 0.6 * (1.0 - eyes_of(p, 0.24)))
    p.light(0.35, eyes_of(p, 0.24) * foot)
    p.dye(PUSTULE, 0.72, eyes_of(p, 0.32) * (1.0 - foot))


def _tentacle(p):
    """Its pustules came an acid lime, one at its root as broad as the mass's own great eyes: beside those they were another creature's. They are of the one
    greenish light now, and as light; and the violet in its folds is a sheen, no stronger than the mass's (`SHEEN`)."""
    lime = ramp(0.060, 0.095, p.strength) * p.hue(125, 45)
    p.ab = p.ab * (1.0 - (1.0 - lime) * (1.0 - np.minimum(1.0, SHEEN / np.maximum(p.strength, 1e-3))))[..., None]
    p.light(1.25, lime * ramp(0.42, 0.52, p.L))
    p.dye(PUSTULE, 0.85, lime)


MENDED = {'shoggoth_boss': _shoggoth_boss, 'shoggoth_boss_tentacle': _tentacle}
