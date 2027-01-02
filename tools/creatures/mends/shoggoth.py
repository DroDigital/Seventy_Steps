"""
The shoggoth's picture (tools/creatures/wear_retouch.py). The tentacle its pseudopods are dressed in is the Elder Shoggoth's (mends/shoggoth_boss.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

PUSTULE = (142, 204, 116)  # "pustules of greenish light"
PETROL = (58, 82, 80)  # the oil on its black where a bubble stands out of it
SHEEN = 0.045  # how strong a colour its slime has at the most (Picture.strength)
PLUM = 0.020  # and how strong the violet about its eyes
BUBBLE = ((-0.245, 0.487, -0.340), 0.068)  # the largest bubble on its back: where it is, the body one high, and how wide


def eyes_of(p, least):
    """What of a shoggoth's picture is an eye of it or a wet light on one: there is nothing else so light on the black of it. `least`: from which light on."""
    return ramp(least, least + 0.12, p.L)


def glistening(p, where):
    """“Freshly glistening and reflectively iridescent black slime” (At the Mountains of Madness): what of a shoggoth's slime takes the light (`where`, 0..1) a
    little lighter, the crests of its bubbles the more and with the green of petrol on them. Its hollows stay black."""
    crest = where * ramp(0.225, 0.285, p.L)
    p.light(1.14, where * ramp(0.16, 0.22, p.L))
    p.light(1.30, crest)
    p.dye(PETROL, 0.45 * where + 0.40 * crest)


def _shoggoth(p):
    """“myriads of temporary eyes forming and unforming as pustules of greenish light”, “a nightmare, plastic column of fetid black iridescence” (At the
    Mountains of Madness): its eyes came white and rose, its slime a navy blue. The whites go green, the blue some way to black. The violet is its sheen and
    stays, but no stronger or lighter than the slime about it: it lay in crescents by the eyes and shone like a lamp under moon and lantern. The sole it was made standing on came one flat
    pale grey, which showed round the foot of it as a thin light line: it is of the slime's black. The great bubble on its back is no eye: the broad gleam on it is as
    soft as it came, and dim."""
    bubble = p.ball(*BUBBLE, 0.30)
    sole = ramp(0.011, 0.005, p.at[0][..., 1]) * ramp(0.27, 0.33, p.L)
    p.light(0.48, sole)
    eye, violet, plum = eyes_of(p, 0.32) * (1.0 - bubble), p.hue(-30, 40), p.hue(-48, 52) * (1.0 - bubble)
    p.L = p.L + (np.minimum(p.L, 0.20 + 0.66 * (p.L - 0.20)) - p.L) * bubble
    slime = 1.0 - eye
    p.ab = p.ab * (1.0 - 0.40 * slime * (1.0 - violet))[..., None]
    p.ab = p.ab * np.minimum(1.0, (SHEEN + (PLUM - SHEEN) * plum) / np.maximum(p.strength, 1e-3))[..., None]
    p.light(0.82, plum * slime * ramp(0.22, 0.28, p.L))
    glistening(p, slime * (1.0 - plum) * (1.0 - bubble))
    p.dye(PETROL, 0.75, bubble)
    p.dye(PUSTULE, 0.80, eye)


MENDED = {'shoggoth': _shoggoth}
