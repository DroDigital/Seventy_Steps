"""
The shoggoth's picture (tools/creatures/wear_retouch.py). The tentacle its pseudopods are dressed in is the Elder Shoggoth's (mends/shoggoth_boss.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

PUSTULE = (142, 204, 116)  # "pustules of greenish light"
SHEEN = 0.045  # how strong a colour its slime has at the most (Picture.strength)


def eyes_of(p, least):
    """What of a shoggoth's picture is an eye of it or a wet light on one: there is nothing else so light on the black of it. `least`: from which light on."""
    return ramp(least, least + 0.12, p.L)


def _shoggoth(p):
    """“myriads of temporary eyes forming and unforming as pustules of greenish light”, “a nightmare, plastic column of fetid black iridescence” (At the
    Mountains of Madness): its eyes came white and rose, its slime a navy blue. The whites go green, the blue some way to black; the violet in it is its sheen
    and stays, but for the strongest, which shone like a lamp under the moon."""
    eye, violet = eyes_of(p, 0.32), p.hue(-30, 40)
    p.ab = p.ab * (1.0 - 0.40 * (1.0 - eye) * (1.0 - violet))[..., None]
    p.ab = p.ab * np.minimum(1.0, SHEEN / np.maximum(p.strength, 1e-3))[..., None]
    p.dye(PUSTULE, 0.80, eye)


MENDED = {'shoggoth': _shoggoth}
