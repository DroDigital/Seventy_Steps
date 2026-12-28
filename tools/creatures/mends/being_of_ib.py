"""
The being of Ib's picture and its platter's (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

EYES = ((0.0615, 0.8655, 0.214), (-0.0645, 0.8655, 0.214))  # the two balls (the body one high)


def _being(p):
    """“in hue as green as the lake and the mists that rise above it” (The Doom That Came to Sarnath). It came grey down the limbs and the back: its hide is
    turned toward the lake's green, less where it is pale, which is the mist's; its light and its mottling stay as they are, its lips red, and its eyes the grey
    wet glass they are."""
    mouth = p.ball((0.0, 0.806, 0.25), (0.075, 0.042, 0.10), 0.25) * p.hue(20, 75) * ramp(0.015, 0.035, p.strength)
    eyes = np.maximum(*(p.ball(c, 0.034, 0.25) for c in EYES))
    p.dye((90, 124, 78), 0.62 - 0.26 * ramp(0.58, 0.82, p.L), (1.0 - mouth) * (1.0 - eyes))


def _platter(p):
    """“golden platters set with rubies and diamonds”: its rubies came magenta."""
    p.dye((186, 14, 34), 0.92, p.hue(350, 60) * ramp(0.06, 0.12, p.strength))


MENDED = {'being_of_ib': _being, 'being_of_ib_platter': _platter}
