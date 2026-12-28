"""
The Innsmouth man's picture (tools/creatures/wear_retouch.py). “The Shadow over Innsmouth” draws one of them whole, Joe Sargent, and the generator had all of
him right but the colours of a healthy man.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

GREY = (158, 154, 146)  # his face and neck
COLD = (128, 140, 152)  # and his hands
WATERY = (166, 190, 202)
EYES = (0.0318, 0.8740, 0.0560), (-0.0318, 0.8740, 0.0560)  # each ball's middle, the body one high
CAP = 0.905  # over this the face is the cap's


def _hybrid(p):
    """“bulging, watery-blue eyes that seemed never to wink”, “coarse-pored, greyish cheeks” with “some sparse yellow hairs”, “a grey scabrous surface”; his hands
    “had a very unusual greyish-blue tinge”; he goes “dressed in shabby blue civilian clothes”. It came rosy, with a red bruise under one eye, eyes like blue
    lamps, and a suit as blue as the day it was sewn. The colour alone is turned: each pore and scab, the yellow hair, the rents and the patches are as they were."""
    q = p.at[0]
    x, y = np.abs(q[..., 0]), q[..., 1]
    eyes = np.maximum(*(p.ball(at, 0.0200, 0.25) for at in EYES))
    head = ramp(0.70, 0.735, y) * ramp(0.10, 0.09, x)
    hands = ramp(0.255, 0.275, x) * ramp(0.60, 0.57, y) * ramp(0.30, 0.33, y)
    ruddy = p.hue(28, 62)
    flesh = ruddy * (1.0 - eyes)
    p.dye(GREY, 0.80, flesh * head * ramp(CAP + 0.004, CAP - 0.004, y))
    p.dye(COLD, 0.85, hands * np.maximum(flesh, ramp(0.03, 0.01, p.strength)))
    cloth = p.hue(256, 50) * (1.0 - eyes) * (1.0 - hands)
    p.ab *= (1.0 - 0.36 * cloth)[..., None]
    blue = p.hue(245, 50) * eyes
    p.dye(WATERY, 0.80, eyes * np.maximum(blue, ramp(0.35, 0.6, p.L))).light(1.10, blue, about=0.85)


MENDED = {'innsmouth_hybrid': _hybrid}
