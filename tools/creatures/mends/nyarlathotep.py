"""
The Black Pharaoh's crown and his hands (tools/creatures/wear_retouch.py), which the thing that was in him has as well, the crown on one of its hands and the
hands ten times over (nyarlathotep_eldritch); and the robe that thing stands in.
"""

from __future__ import annotations

from functools import partial

import numpy as np

from paint import _value_noise
from wear_retouch import ramp

GOLD, DEEPER = (238, 186, 84), (226, 168, 66)  # of the tall crown and the band at his brow, and of the crown it stands in
SWART, SPOT = (128, 88, 69), (38, 22, 15)  # the brown of his face, where the light is on it; and an old hand's spots
DRY, SOAKED = 0.72, 1.75  # how light the robe's linen came in the large, and how much further apart its folds and its ridges stand when it is wet
CLASP = 0.034  # half as wide as the clasp at the band's middle, which the body's own crown has not


def _beside(q, n):
    """Where on the band the gold is that would lie under the clasp: as far to the side of its edge as the place is within it."""
    x = 2.0 * CLASP - np.abs(q[:, 0])
    to = np.stack([np.where(q[:, 0] < 0.0, -x, x), q[:, 1], 0.127 - 0.2 * (x - 0.03)], 1)
    return to, np.broadcast_to(np.array([0.0, 0.0, 1.0]), n.shape)


def _crown(p):
    """“crowned with a golden pshent that glowed with inherent light” (The Dream-Quest of Unknown Kadath). It was made as the painted reliefs have it, the crown
    of the north red, faded to rose behind, and that of the south white: all of it is gold, as the band already was. White is lighter than gold can be."""
    q, _ = p.at
    y = q[..., 1]
    high = ramp(0.606, 0.618, y)
    red = ramp(0.034, 0.050, p.ab[..., 0]) * ramp(0.430, 0.440, y) * (1.0 - high)
    low = np.maximum(red, high * p.hue(24, 40) * ramp(0.05, 0.09, p.strength))  # (and the tall blade of it, and its rim)
    pale = high * (1.0 - low)
    p.L = p.L + (0.88 + (p.L - 0.93) * 1.35 - p.L) * pale
    p.evened(0.70, 0.85, low, wide=0.10)
    p.dye(GOLD, 0.94, ramp(0.352, 0.362, y) * (1.0 - low), least=0.25)
    p.dye(DEEPER, 0.94, low, least=0.25)
    p.taken(ramp(CLASP, 0.9 * CLASP, np.abs(q[..., 0])) * ramp(0.376, 0.384, y) * ramp(0.488, 0.480, y) * ramp(0.10, 0.11, q[..., 2]), _beside)


def _clouds(at, per_height, seed):
    """Smooth noise over the body, 0..1."""
    return 0.67 * _value_noise(at * per_height, seed) + 0.33 * _value_noise(at * 2.0 * per_height, seed + 17)


def _arm(p, light=0.92, ashen=0.0, spots=0.0):
    """Swart to the finger ends: his face is a warm brown, and the arm had come redder, with a cold rose sheen down it that by the moon was a white man's skin.
    It has the face's brown, and its sheen the same brown in the light. The last form's hands are “dark, all of the one brown skin” (its sheet),
    so each is darker than the Pharaoh's own (by the lantern his would be rose on a thing so near), and no two that are side by side of one shade: brown, darker,
    lighter, and an old man's, dull and spotted."""
    p.dye(SWART, 0.72, least=0.35)
    p.ab = p.ab * (1.0 - ashen)
    p.light(light, about=0.60 if light < 1.0 else None)
    if spots:
        q = p.at[0]
        on = ramp(0.60, 0.74, _clouds(q, 90.0, 11)) * ramp(0.35, 0.55, q[..., 1]) * spots
        p.light(0.66, on).dye(SPOT, 0.5, on)


def _robe(p):
    """“linen gone grey and wet” (its sheet): it came a dry light grey, and in the game stood as white as the Pharaoh's own. Soaked, a cloth's folds are black
    and its ridges glint: the two are drawn apart about a darker middle, the highest lights left where they were; and it is the darkest where it drags."""
    q = p.at[0]
    cloth = ramp(0.12, 0.22, p.L)  # (not the hollow, which is black as it is)
    wet = 0.63 * (np.maximum(p.L, 0.02) / DRY) ** SOAKED
    p.L = p.L + (np.minimum(wet, 1.06 * p.L) - p.L) * cloth
    drags = ramp(0.36, 0.03, q[..., 1] + 0.10 * (_clouds(q, 9.0, 3) - 0.5)) * cloth
    p.light(0.66, drags, about=0.62)


MENDED = {'nyarlathotep_crown': _crown, 'nyarlathotep_arm': _arm, 'nyarlathotep_arm_brown': partial(_arm, light=0.66), 'nyarlathotep_arm_dark': partial(_arm, light=0.52),
          'nyarlathotep_arm_young': partial(_arm, light=0.76), 'nyarlathotep_arm_old': partial(_arm, light=0.62, ashen=0.30, spots=0.7), 'nyarlathotep_robe2': _robe}
COPIES = {f'nyarlathotep_arm_{shade}': 'nyarlathotep_arm' for shade in ('brown', 'dark', 'young', 'old')}
