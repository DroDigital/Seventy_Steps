"""
Wilbur Whateley's pictures (tools/creatures/wear_retouch.py; The Dunwich Horror). The generator made him a pale pink man with grey eyes, bald to the crown; and
of the tentacle his feelers and his trunk are both cut from, one plain grey-green limb.
"""

from __future__ import annotations

import numpy as np

from paint import _value_noise
from wear_retouch import ramp

SALLOW = (196, 170, 104)
EYES = ((0.0650, 0.8890), (0.0035, 0.8893))  # the middle of each iris, across and up
PURPLE = (104, 54, 110)
RING = 0.085  # from one ring to the next, of the tentacle's height: nine to the trunk
AXIS = np.array([0.0, 0.764, 0.644], np.float32)  # the way the straight of the tentacle goes


def _wilbur(p):
    """“large-pored, yellowish skin, coarse crinkly hair”, and “large, dark, almost Latin eyes”: his face, his ears and his hands turned sallow, as light as they
    came; the crinkled hair of the back of his head brought over his scalp to the brow; the eyes dark from lid to lid, their wet glints kept."""
    q, n = p.at
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    fine = _value_noise(q * 90.0, 7) - 0.5
    wide = 0.075 + 0.030 * ramp(0.835, 0.845, y)  # (as far as his ears, and lower down no further than his jaw)
    head = ramp(0.765, 0.785, y) * ramp(0.10, 0.12, z) * ramp(wide + 0.006, wide, np.abs(x - 0.03))
    hand = ramp(0.590, 0.575, y) * ramp(0.30, 0.32, y) * ramp(0.290, 0.305, np.abs(x)) * np.maximum(ramp(0.550, 0.535, y), ramp(0.40, 0.48, p.L))
    flesh = np.maximum(head * np.maximum(ramp(0.036, 0.046, p.strength), ramp(0.55, 0.62, p.L)), hand * ramp(0.24, 0.30, p.L) * ramp(0.018, 0.028, p.strength))
    line = 0.948 + 0.10 * (x - 0.030) ** 2 / 0.05 ** 2 * -0.12 + 0.010 * fine  # (where his hair begins: lower at the temples)
    scalp = head * ramp(line - 0.004, line + 0.004, y) * ramp(0.030, 0.040, p.strength)
    p.dye(SALLOW, 0.66, flesh)
    p.taken(scalp, _behind)
    for eye in EYES:
        d = np.hypot((x - eye[0]) / 0.0110, (y - eye[1]) / 0.0085)
        ball = ramp(1.0, 0.70, d) * ramp(0.19, 0.20, z) * ramp(0.0, 0.2, n[..., 2])
        glint = ramp(1.0, 0.4, np.hypot(x - eye[0] - 0.0022, y - eye[1] - 0.0026) / 0.0019) * ball
        p.dye((60, 44, 34), 0.9, ball)
        p.L = p.L + (np.minimum(p.L, 0.10 + 0.22 * p.L) - p.L) * ball
        p.L = p.L + (0.78 - p.L) * glint


def _behind(q, n):
    """The place at the back of his head whose hair is laid at a place of his scalp: down it and up again, as often as the way from his crown to his brow is
    longer than that hair is seen to hang."""
    down = np.abs(np.mod((0.26 - q[:, 2]) + 0.6 * (0.99 - q[:, 1]), 0.072) - 0.036)
    across, high = -(q[:, 0] - 0.030), 0.953 + down
    at = np.stack([0.030 + across, high, 0.070 + 1.15 * (high - 0.95) + 7.0 * across ** 2], 1)
    return at, np.broadcast_to(np.array([0.0, 0.2, -0.98], np.float32), q.shape)


def _trunk(p):
    """“a kind of trunk or feeler with purple annular markings”: the rings go round it as its own wrinkles do, and what is wet on it stays wet."""
    q = p.at[0]
    broad, fine = _value_noise(q * 9.0, 3) - 0.5, _value_noise(q * 45.0, 5) - 0.5
    along = q @ AXIS + 0.030 * broad + 0.014 * fine
    ring = ramp(-0.05, 0.75, np.sin(along * 2.0 * np.pi / RING) + 0.7 * (_value_noise(q * 14.0, 11) - 0.5) + 0.5 * fine)
    skin = ring * (1.0 - p.hue(5, 75) * ramp(0.030, 0.055, p.strength))  # (not its red mouth)
    p.dye(PURPLE, 0.94, skin, least=0.70).light(0.84, skin, about=0.52)


MENDED = {'wilbur_whateley': _wilbur, 'wilbur_whateley_trunk': _trunk}
COPIES = {'wilbur_whateley_trunk': 'wilbur_whateley_feeler'}  # the trunk is ringed, the feelers are not
