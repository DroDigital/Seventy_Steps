"""
The being of Ib's picture and its platter's (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

EYES = ((0.0615, 0.8655, 0.214), (-0.0645, 0.8655, 0.214))  # the two balls and their lids (the body one high)
BALLS = (((0.0601, 0.8704, 0.2085), 0.21), ((-0.0524, 0.8674, 0.2091), -0.21))  # the balls alone, and how far aside each looks
BALL = 0.0227  # from their middle to their skin
PEARL, IRIS, PUPIL = (210, 216, 184), (186, 188, 128), (92, 98, 74)
LAKE = (90, 124, 78)


def _clouded(p):
    """“they had bulging eyes”: balls of dark grey glass, which from any way off were two holes in the head. They are a dead fish's: pale, clouded over, a dim
    pupil in each by which their turning is seen; the wet light on them and the veins in them stay."""
    for middle, aside in BALLS:
        out = (p.at[0] - np.asarray(middle, np.float32)) / BALL
        far = np.linalg.norm(out, axis=-1)
        ahead = (out @ np.array([aside, 0.05, 1.0], np.float32)) / np.maximum(far, 1e-3) / np.hypot(1.0, aside)
        ball = ramp(1.20, 1.08, far) * ramp(-0.20, 0.10, ahead)
        own = p.L - (p.L * ball).sum() / ball.sum()
        veil, pupil = ramp(0.55, 0.90, ahead), ramp(0.84, 0.965, ahead)
        light = 0.83 - 0.06 * veil - 0.27 * pupil - 0.20 * ramp(0.60, 0.10, ahead) + np.where(own > 0.0, 0.95, 0.55) * own
        p.L = p.L + (np.clip(light, 0.0, 0.97) - p.L) * ball
        p.dye(PEARL, 0.92, ball).dye(IRIS, 0.55, ball * veil).dye(PUPIL, 0.75, ball * pupil)


def _being(p):
    """“in hue as green as the lake and the mists that rise above it” (The Doom That Came to Sarnath). It came grey down the limbs and the back: its hide is
    turned toward the lake's green, less where it is pale, which is the mist's; its light and its mottling stay as they are, and its lips red."""
    mouth = p.ball((0.0, 0.806, 0.25), (0.075, 0.042, 0.10), 0.25) * p.hue(20, 75) * ramp(0.015, 0.035, p.strength)
    eyes = np.maximum(*(p.ball(c, 0.034, 0.25) for c in EYES))
    p.dye(LAKE, 0.62 - 0.26 * ramp(0.58, 0.82, p.L), (1.0 - mouth) * (1.0 - eyes))
    _clouded(p)


def _ears(p):
    """“curious ears”, on a head “in hue as green as the lake”: the shells of the other take came cream with ochre rims. They go the head's green, their pleats
    as pale beside their folds as they were."""
    p.dye((98, 122, 90), 0.80)


def _platter(p):
    """“golden platters set with rubies and diamonds”: its rubies came magenta."""
    p.dye((186, 14, 34), 0.92, p.hue(350, 60) * ramp(0.06, 0.12, p.strength))


MENDED = {'being_of_ib': _being, 'being_of_ib_ears': _ears, 'being_of_ib_platter': _platter}
