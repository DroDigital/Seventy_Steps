"""
Tsathoggua's pictures (tools/creatures/wear_retouch.py): the body as it came but for what was mirrored in one of his eyes, and the bat's ear that was generated
alone.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

EYE = (0.1500, 0.8290, 0.5680)  # the middle of his left eye's front, the body one high


def _body(p):
    """“His sleepy lids were half-lowered over his globular eyes” (Clark Ashton Smith, The Tale of Satampra Zeiros): a bright window stood mirrored in the one,
    and nothing in the other, so that by night a white heart hung beside its slit. It is as dim as the other now, with one small wet light."""
    ball = p.ball(EYE, (0.040, 0.034, 0.034), 0.25)
    p.L = p.L + (np.minimum(p.L, 0.30 + 0.16 * (p.L - 0.30)) - p.L) * ball
    p.ab = p.ab * (1.0 - 0.5 * ball * ramp(0.30, 0.34, p.L))[..., None]
    glint = p.ball((EYE[0] - 0.010, EYE[1] + 0.013, EYE[2] + 0.004), (0.0050, 0.0050, 0.016), 0.5)
    p.L = p.L + (0.88 - p.L) * glint


def _ear(p):
    """“an imitation of short fur, giving somehow a vague suggestion of both the bat and the sloth” (Clark Ashton Smith), sooty black on the sheet: the ear came
    of a blue leather, and is of the hide's own brownish black, each fold as light as it was."""
    p.dye((40, 37, 33), 0.9)


MENDED = {'tsathoggua': _body, 'tsathoggua_ear': _ear}
