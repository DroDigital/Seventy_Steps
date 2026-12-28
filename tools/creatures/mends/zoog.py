"""
The zoog's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

BROWN = (92, 62, 42)  # a wet brown hide
AMBER = (255, 178, 58)
EYES = (0.1172, 0.8080, 0.4670), (-0.1172, 0.8080, 0.4670)  # each ball's middle, the body one high (creatures/zoog_paint.py `EYES`)
BALL = 0.0640


def _zoog(p):
    """“one sees their weird eyes long before one can discern their small, slippery brown outlines” (The Dream-Quest of Unknown Kadath). Its back, its flanks and
    its crown came a mauve grey with a white light over the brow, and were found before the eyes: they are brown, that light is a lesser one, and the amber of
    the eyes is a clear one. Its wet limbs, its throat and all its warts are as they came."""
    q = p.at[0]
    eyes = np.maximum(*(p.ball(at, BALL, 0.12) for at in EYES))
    grey = (1.0 - ramp(0.065, 0.100, p.strength / np.maximum(p.L, 0.05)) * p.hue(50, 42)) * (1.0 - eyes)  # (what is not red-brown or tawny already)
    p.dye(BROWN, 0.88, grey, least=0.6).light(0.86, grey, about=0.72)
    brow = p.ball((0.0, 0.86, 0.40), (0.17, 0.10, 0.20), 0.4) * (1.0 - eyes)
    p.L = p.L - 0.55 * np.maximum(p.L - 0.52, 0.0) * brow
    iris = eyes * ramp(0.34, 0.50, p.L)
    p.dye(AMBER, 0.55, iris).light(1.14, iris, about=0.80)


MENDED = {'zoog': _zoog}
