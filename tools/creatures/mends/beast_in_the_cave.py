"""
The Beast in the Cave's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SNOW, LOCKS = (236, 233, 224), (232, 233, 233)  # a dead white with no blue in it (by moon the game lays that on), and its hair the colder of the two
EYES = ((0.0276, 0.896, 0.182), (-0.0276, 0.896, 0.182))  # the two sockets (the body one high)


def _beast(p):
    """Eyes “of a deep jetty black, in hideous contrast to the snow-white hair and skin” (The Beast in the Cave). It came the blue-grey of slate where the
    generator's own light did not fall on it, and what leans to blue the game's light holds down: the blue is taken out, and where the body as a whole lies
    between its shadows and its gleams it comes nearer to white, every fold and lock as deep in it as it was; the shadows keep a breath of the cold.
    The eyes stay as they are."""
    hair = ramp(0.60, 0.72, p.at[0][..., 1]) * ramp(0.015, 0.006, p.strength)
    lit = 0.58 + 0.37 * ramp(0.42, 0.72, p.L)
    p.dye(SNOW, lit, 1.0 - hair).dye(LOCKS, lit, hair)
    p.evened(0.93, 0.42, 1.0 - np.maximum(*(p.ball(at, (0.024, 0.016, 0.03), 0.4) for at in EYES)), wide=0.06, most=1.5)
    p.L = np.where(p.L > 0.90, 0.90 + 0.095 * (1.0 - np.exp((0.90 - p.L) / 0.095)), p.L)  # (a gleam in a shaded place is not burnt out)


MENDED = {'beast_in_the_cave': _beast}
