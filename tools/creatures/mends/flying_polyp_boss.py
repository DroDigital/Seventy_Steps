"""
The great polyp's picture (tools/creatures/wear_retouch.py), which each of its three sacs wears: skin, gums, teeth and the pale of its eyes as they came. What looked
out of those eyes is filmed over.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import lab, ramp

MILK = (206, 200, 186)  # the pale of its eyes, where they are most clouded
# The places of its irises (the body one high) and how far about each the ball lies open: the two great ones over the mouth, the largest of its left, and the lesser
GREAT = (((0.350, 0.829, 0.143), 0.036), ((0.341, 0.827, -0.113), 0.043), ((0.103, 0.416, -0.334), 0.034))
LESSER = (((0.098, 0.666, -0.347), 0.040), ((-0.098, 0.453, -0.410), 0.031), ((0.230, 0.608, -0.195), 0.024), ((0.205, 0.716, -0.237), 0.024), ((0.227, 0.494, -0.173), 0.021),
          ((-0.170, 0.645, -0.365), 0.029), ((-0.022, 0.848, -0.272), 0.034), ((-0.062, 0.617, 0.369), 0.030), ((-0.326, 0.435, -0.273), 0.023))


def _blind(p):
    """“their senses did not include that of sight” (The Shadow out of Time); its sheet keeps “these milky eyes”, and two or three had come with irises of a burning
    amber and black pupils that looked at one. A film lies over iris and pupil as over an old dog's, thickest on the great ones: the amber goes out of them, the
    pupil is a dim place under the milk, and the rays, the wet and every gleam are still there."""
    milk = lab(np.array(MILK, np.float32))
    for places, thick in ((GREAT, 0.52), (LESSER, 0.38)):
        on = np.zeros_like(p.L)
        for middle, wide in places:
            on = np.maximum(on, p.ball(middle, wide, 0.35))
        on = on * ramp(milk[0], milk[0] - 0.10, p.L)
        p.ab = p.ab + (milk[1:] - p.ab) * (min(1.0, 1.45 * thick) * on)[..., None]
        p.L = p.L + (milk[0] - p.L) * thick * on


MENDED = {'flying_polyp_boss': _blind}
