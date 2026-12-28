"""
Hastur's cloths (tools/creatures/wear_retouch.py): the mantle came a clear olive gold, its sleeves for the greater part a dark brown and its tatters a
brownish straw. They are one dull old yellow cloth; and “the fantastic colours of his tattered mantle” (R. W. Chambers, The King in Yellow), of which the
generator made nothing, are stains in it.
"""

from __future__ import annotations

import numpy as np

from paint import _value_noise
from wear_retouch import ramp

YELLOW = (172, 143, 60)
GREEN, ROSE, VIOLET = (72, 116, 104), (140, 76, 70), (94, 78, 124)  # the sea under Carcosa's cloud waves, the twin suns that sink in it, the dusk


def _stained(p, q, most):
    """Its light is left as it is: what has soaked into it is seen in the folds first."""
    fold = 0.45 + 0.55 * ramp(0.55, 0.35, p.L)
    for colour, seed in ((GREEN, 21), (ROSE, 23), (VIOLET, 25)):
        spread = 0.7 * _value_noise(q, seed) + 0.3 * _value_noise(q * 4.0, seed + 40)
        p.dye(colour, most * fold, ramp(0.57, 0.72, spread), least=0.5)


def _robe(p):
    p.dye(YELLOW, 0.60, ramp(0.020, 0.045, p.strength))
    _stained(p, p.at[0] * np.array([6.0, 3.0, 6.0]), 0.38)


def _sleeve(p):
    """The yellow of the mantle down to its scorched edge, and let up to it."""
    whole = ramp(0.16, 0.42, p.at[0][..., 1])
    p.dye(YELLOW, 0.85, whole).light(1.0 + 0.10 + 0.26 * whole, about=0.52)
    _stained(p, p.at[0] * np.array([7.0, 3.5, 7.0]), 0.32)


def _strip(p):
    whole = ramp(0.18, 0.40, p.at[0][..., 1])
    p.dye(YELLOW, 0.70, whole).light(1.0 + 0.08 * whole, about=0.55)
    _stained(p, p.at[0] * np.array([4.5, 4.0, 4.5]), 0.34)


MENDED = {'hastur_robe': _robe, 'hastur_sleeve': _sleeve, 'hastur_strip': _strip}
