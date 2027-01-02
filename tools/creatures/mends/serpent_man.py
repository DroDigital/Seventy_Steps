"""
The standing serpent man's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

OLIVE = (112, 108, 74)
LEFT_EYE = (0.0330, 0.9754, 0.0355)  # the body one high
SCALE = 16.0  # texels: what is told apart as one scale from the next


def _limbs(p):
    """How far each texel is of the arms and the legs: not of the head, the breast and the cloth."""
    q = p.at[0]
    x, y = np.abs(q[..., 0]), q[..., 1]
    arms = ramp(0.115, 0.150, x) * ramp(0.35, 0.40, y)
    legs = ramp(0.490, 0.470, y)
    return np.clip(arms + legs, 0.0, 1.0)


def _from_its_right(q, n):
    """A place about its left eye, on the right one."""
    return q * [-1.0, 1.0, 1.0] + [0.0, -0.0024, 0.0020], n * [-1.0, 1.0, 1.0]


def _man(p):
    """“the serpent-men of Valusia” (The Haunter of the Dark), “old olive scales” in the sheet: on its arms and legs they came fine and brown-pink, red at the
    elbows and the knees, and went by lantern to a man's bare skin. The lines between them are deeper there and they are olive; the trunk leans a little to it.
    Of its eyes the right one came whole, amber with its pupil, and the left a clouded smear: it has the right one's, turned about."""
    p.taken(p.ball(LEFT_EYE, 0.0135, 0.35), _from_its_right)
    limbs = _limbs(p)
    on = p.laid.astype(np.float32)
    mean = gaussian_filter(p.L * on, SCALE) / np.maximum(gaussian_filter(on, SCALE), 1e-3)
    fine = p.L - mean
    line = np.minimum(fine, 0.0)
    line = np.minimum(line, 1.5 * gaussian_filter(line, 2.0))
    hide = 1.0 - ramp(0.045, 0.070, p.strength)  # (of the trunk: neither the plates of its belly nor its mouth)
    y = p.at[0][..., 1]
    scaled = np.maximum(limbs, 0.6 * hide * ramp(0.585, 0.605, y) * ramp(0.94, 0.90, y))
    p.L = np.clip(p.L + scaled * on * (0.25 * np.maximum(fine, 0.0) + 0.9 * line), 0.05, 1.0)
    p.light(1.10, scaled, about=0.62)
    red = p.hue(35, 45) * ramp(0.035, 0.070, p.strength)
    p.dye(OLIVE, 0.45 + 0.35 * red, limbs).dye(OLIVE, 0.28, (1.0 - limbs) * hide)


MENDED = {'serpent_man': _man}
