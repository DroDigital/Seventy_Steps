"""
Bokrug's hide, his fin and the weed that hangs on him (tools/creatures/wear_retouch.py). They are worn by the god alone, once he is woken: the idol he is till
then is cut anew by his painter (creatures/bokrug_wear.py `REPAINTED`).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

GREEN, BACK = (58, 114, 87), (34, 75, 59)  # the hide, and along the back
PALE = (150, 150, 112)  # the throat and the belly
IVORY, GUM = (190, 178, 138), (112, 44, 40)
CHIN = (0.0, 0.292, 0.680)  # where the generator had hung a wisp under the jaw, which was cut away


def _teeth(p):
    """How far each place is of a tooth, and of the mouth's own flesh about them and behind them: told by where it lies, for the shaded teeth are no lighter
    than the lip they hang from."""
    q = p.at[0]
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    lip = 0.4295 - 4.6 * x ** 2
    fore, light = ramp(0.66, 0.70, z), ramp(0.26, 0.36, p.L)
    row = ramp(0.0675, 0.064, x) * ramp(lip + 0.001, lip - 0.003, y) * ramp(0.384, 0.387, y) * fore
    lower = ramp(0.050, 0.047, x) * ramp(0.352, 0.349, y) * ramp(0.321, 0.326, y) * fore * light * ramp(0.014, 0.005, p.ab[..., 0])
    within = ramp(0.068, 0.060, x) * ramp(0.315, 0.330, y) * ramp(0.425, 0.412, y) * ramp(0.36, 0.42, z) * (1.0 - ramp(0.36, 0.46, p.L))
    teeth = np.maximum(row * light, lower)
    return teeth, np.maximum(within, row * (1.0 - light)) * (1.0 - teeth)


def _hide(p):
    """Where Sarnath had stood “now crawled only the detestable green water-lizard” (The Doom that Came to Sarnath), and his idol was “sea-green”: he came a
    slate blue, grey at the legs and the tail. The hide goes sea-green, darker along the back; the belly, the claws and the teeth stay what they are, the
    teeth a little lighter: they are what he strikes with. The mouth behind them, nearly black, is let up until its own dark red is seen. The
    underside, which the generator had left in its own shade, is as light as a belly is, the jaw with it."""
    q, n = p.at
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    red = p.hue(35, 60) * ramp(0.010, 0.020, p.strength) * p.ball((0.0, 0.350, 0.690), (0.085, 0.062, 0.140))
    tooth, mouth = _teeth(p)
    tooth = np.maximum(tooth, ramp(0.55, 0.65, p.L) * p.hue(85, 40) * ramp(0.022, 0.034, p.strength) * ramp(0.60, 0.66, z) * ramp(0.26, 0.22, x))
    red = ramp(0.25, 0.75, gaussian_filter(red, 6)) * (1.0 - tooth) * (1.0 - mouth)
    within = np.max([red, tooth, mouth], 0)
    warm = p.hue(78, 60) * ramp(0.010, 0.022, p.strength)
    trunk = ramp(0.27, 0.20, x) * ramp(-0.45, -0.30, z) * ramp(0.38, 0.28, y)
    belly = trunk * np.maximum(ramp(0.05, -0.45, n[..., 1]), warm * ramp(0.22, 0.14, y)) * (1.0 - within)
    claw = ramp(0.085, 0.055, y) * ramp(0.42, 0.54, p.L) * (1.0 - belly)
    p.evened(0.58, 0.75, belly, wide=0.16, most=2.6)
    chin = p.ball(CHIN, (0.095, 0.075, 0.115)) * np.maximum(belly, ramp(0.325, 0.300, y)) * (1.0 - within)  # (the wisp's sides too: its stump wears them)
    p.healed(chin, lambda at, way: (at + np.array([0.0, -0.04, -0.24], np.float32), way), broad=0.012)
    p.evened(0.56, 0.85, chin, wide=0.05, most=4.0)
    belly = np.maximum(belly, chin)
    p.dye(PALE, 0.70, belly, least=0.5).dye((150, 144, 112), 0.5, claw)
    p.light(1.45, red).dye((134, 58, 52), 0.5, red, least=0.6)  # (the mouth is raw, and is seen to be)
    p.light(1.6, mouth, about=0.40).dye(GUM, 0.85, mouth, least=0.8)
    p.light(1.35, tooth, about=0.68).dye(IVORY, 0.80, tooth, least=0.6)
    hide = 1.0 - np.max([within, belly, claw], 0)
    above = ramp(0.38, 0.52, y) * ramp(0.1, 0.8, n[..., 1])
    p.evened(0.48, 0.55, hide, wide=0.40, most=1.8)
    p.dye(GREEN, 0.80, hide * (1.0 - above), least=0.5).dye(BACK, 0.80, hide * above, least=0.5).light(0.80, hide * above, about=0.55)


def _fin(p):
    """The web of the fin is "a thin yellow-green between dark spines" (docs/creature_models/bokrug.md); it came the dark teal of deep water, and as good as
    black in the game. The spines go a breath toward the hide they grow out of."""
    a, b = (gaussian_filter(p.ab[..., k], 7) for k in (0, 1))
    teal = ramp(133.0, 152.0, np.degrees(np.arctan2(b, a)) % 360.0)
    web = np.maximum(teal, ramp(0.46, 0.36, gaussian_filter(p.L, 14)))
    p.light(1.40, web, about=0.50).dye((132, 146, 70), 0.80, web, least=0.5)
    p.dye((96, 134, 92), 0.65, 1.0 - web)


def _weed(p):
    """“an exceedingly ancient idol coated with seaweed” (The Doom that Came to Sarnath): "dark olive-brown" (docs/creature_models/bokrug.md), and all of it;
    one frond came as pale as straw, with white crumbs at its end."""
    p.evened(0.29, 0.85, wide=0.03, most=1.6).light(0.80, ramp(0.36, 0.55, p.L)).dye((62, 62, 32), 0.85)


MENDED = {'bokrug': _hide, 'bokrug_fin': _fin, 'bokrug_weed': _weed}
