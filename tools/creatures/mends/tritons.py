"""
The triton's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

EYES = ((-0.0163, 0.9372), 1.0), ((0.0160, 0.9370), -1.0)  # the middle of each of his eyes seen from ahead, and which way the nose lies
OPEN = 0.0062, 0.0018, 0.0024  # how far his lids stand open about it: to a side, up and down
IRIS = 0.0026, 0.0011  # and his pupil
WHITE, PALE = (184, 170, 154), (78, 52, 34)  # the ball, the iris
TAN = (184, 134, 102)  # his cheek where the light is on it
STEEL = (92, 128, 158)  # the scales where a soft light is on them
NOSTRIL = 0.0040, 0.0600  # how far to a side, how far ahead


def _cheek(at, _):
    """The plain skin of the cheek on the same side: the pores of what is grown over."""
    across, up = np.sign(at[:, 0]) * (0.0185 + 0.3 * (np.abs(at[:, 0]) - 0.016)), 0.9175 + 0.2 * (at[:, 1] - 0.9372)
    return np.stack([across, up, np.full(len(at), 0.050)], 1), np.tile((0.0, 0.0, 1.0), (len(at), 1))


def _tritons(p):
    """“a man to the hips”, and a man's face, by which an ally is told from a foe (his sheet). The generator set a lamp to his left: the one eye came a white
    ball with two moons in it, the other half of his face was lost in brown, and the shade under his nose was a scab. The shade is lifted by half, the eyes
    are two of one kind, dark, a light in each, and beneath his nose is a plain shadow."""
    q, way = p.at
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    ahead = ramp(0.012, 0.028, z)
    skin = p.hue(50, 45) * ramp(0.010, 0.028, p.strength)
    shade = ahead * ramp(0.004, -0.008, x) * ramp(0.880, 0.892, y) * ramp(0.968, 0.960, y)
    p.evened(0.57, 0.72, shade * skin, 0.024)
    p.dye(TAN, 0.6, shade * ramp(0.935, 0.925, y) * ramp(0.30, 0.42, p.L))  # (the grey of another lamp along his jaw)
    lids = np.zeros_like(p.L)
    for (across, up), _ in EYES:
        lids = np.maximum(lids, ahead * ramp(1.0, 0.72, np.hypot((x - across) / 0.0098, (y - up + 0.0012) / 0.0072)))
    _tail(p, y, z)
    under = ahead * ramp(0.0125, 0.0095, np.abs(x)) * ramp(0.9085, 0.9105, y) * ramp(0.9225, 0.9205, y) * ramp(0.036, 0.040, z)
    p.healed(np.maximum(lids, under), _cheek, fine=0.004, broad=0.0016)
    for middle, nose in EYES:
        p.eye(middle, nose, OPEN, IRIS, WHITE, PALE)
        p.light(0.80, ahead * ramp(1.0, 0.0, np.hypot((x - middle[0]) / 0.0080, (y - middle[1] - 0.0040) / 0.0018)))  # (the fold over his lid)
    below = gaussian_filter(way[..., 1] * p.laid, 5.0) / np.maximum(gaussian_filter(p.laid * 1.0, 5.0), 0.05)  # (how far the skin looks to the ground, evenly)
    p.light(1.0 - 0.45 * ramp(-0.10, -0.70, below), under)
    p.light(0.50, under * ramp(-0.2, -0.5, below) * ramp(0.0024, 0.0008, np.hypot(np.abs(x) - NOSTRIL[0], (z - NOSTRIL[1]) * 0.7)))


def _tail(p, y, z):
    """His fluke, and the tail behind him, came near black where no lamp of the generator's fell, and were lost against the ground: they are raised to the steel
    and navy of the scales before him (“grey-blue”: his sheet), each ray and scale kept; the gleam down the front is not touched."""
    fluke, behind = ramp(0.185, 0.150, y), ramp(0.600, 0.575, y) * ramp(0.020, -0.030, z)
    p.light(1.0 + 0.50 * ramp(0.62, 0.30, p.L), fluke)
    p.light(1.0 + 0.40 * ramp(0.55, 0.25, p.L), behind * (1.0 - fluke))
    p.dye(STEEL, 0.70, np.maximum(fluke, 0.6 * behind), 0.3)


MENDED = {'tritons': _tritons}
