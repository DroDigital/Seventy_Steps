"""
The cultist's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import lab, ramp

EYES = (-0.0206, 0.9318), (0.0153, 0.9328)  # the middle of each of his eyes, seen from ahead
OPEN = 0.0062, 0.0041  # how far his lids stand open about it, to a side and up or down
IRIS, PUPIL = 0.0025, 0.0011
WHITE, BLOOD, PALE = (186, 176, 152), (150, 66, 52), (92, 108, 108)  # the ball, its corners, the iris


def _cultist(p):
    """“Void of clothing, this hybrid spawn were braying, bellowing, and writhing about a monstrous ring-shaped bonfire” (The Call of Cthulhu), in “the black
    morass”: the generator lit his shins by that fire, which is wherever he stands no longer there. They are the mud's grey with the flesh still under it, as
    the rest of him. And his staring mad eyes (docs/creature_models/cthulhu_cultist.md), two black hollows, show their whites all round."""
    q, n = p.at
    fire = p.hue(46.0, 48.0) * ramp(0.13, 0.22, p.strength / np.maximum(p.L, 0.08)) * ramp(0.62, 0.45, q[..., 1])
    p.dye((136, 117, 102), 0.9, fire, 0.35).light(1.0 + 0.45 * ramp(0.50, 0.20, p.L), fire)

    white, blood, pale = (lab(np.array(c, np.float32)) for c in (WHITE, BLOOD, PALE))
    face = (q[..., 2] > 0.030) & (n[..., 2] > 0.2)
    for x, y in EYES:
        dx, dy = q[..., 0] - x, q[..., 1] - y
        far, ring = np.hypot(dx / OPEN[0], dy / OPEN[1]), np.hypot(dx, dy)
        ball = face * (1.0 - ramp(0.80, 1.0, far))
        gleam = ramp(0.55, 0.75, p.L) * (ring < IRIS * 1.3)
        eye = white + (blood - white) * (0.75 * ramp(0.40, 0.95, far))[..., None]
        eye = eye + (pale - eye) * (1.0 - ramp(IRIS * 0.85, IRIS * 1.15, ring))[..., None]
        light = eye[..., 0] * (1.0 - 0.6 * ramp(-0.1, 0.95, dy / OPEN[1])) * ramp(PUPIL * 0.7, PUPIL * 1.3, ring)
        light = light * (1.0 - 0.45 * ramp(IRIS * 0.6, IRIS, ring) * (ring < IRIS * 1.1))
        light = light + (np.maximum(p.L, light) - light) * gleam
        p.L = p.L + (light - p.L) * ball
        p.ab = p.ab + (eye[..., 1:] - p.ab) * (ball * (1.0 - gleam))[..., None]


MENDED = {'cthulhu_cultist': _cultist}
