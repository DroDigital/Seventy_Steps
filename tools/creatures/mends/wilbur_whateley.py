"""
Wilbur Whateley's pictures (tools/creatures/wear_retouch.py; The Dunwich Horror). The generator made him a pale pink man with grey eyes, bald to the crown; and
of the tentacle his feelers and his trunk are both cut from, one plain grey-green limb.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from paint import _value_noise
from wear_retouch import ramp

SALLOW = (196, 170, 104)
EYES = ((0.0650, 0.8890), (0.0035, 0.8893))  # the middle of each iris, across and up
HAIR = ('wilbur_whateley', 180, (-0.090, 0.050, 0.938, 0.980), -90)  # (wear_swatch.py: the back of his head as it is seen from behind, the locks hanging)
PURPLE = (104, 54, 110)
RING = 0.085  # from one ring to the next, of the tentacle's height: nine to the trunk
AXIS = np.array([0.0, 0.764, 0.644], np.float32)  # the way the straight of the tentacle goes


def _wilbur(p):
    """“large-pored, yellowish skin, coarse crinkly hair”, and “large, dark, almost Latin eyes”: his face, his ears and his hands turned sallow, as light as they
    came and the lights on brow, nose, cheekbones and knuckles stronger, for by the moon's blue light yellow is a dull colour; the crinkled hair of the back
    of his head brought over his scalp to the brow; the eyes dark from lid to lid, their wet glints kept."""
    q, n = p.at
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    fine = _value_noise(q * 90.0, 7) - 0.5
    wide = 0.075 + 0.030 * ramp(0.835, 0.845, y)  # (as far as his ears, and lower down no further than his jaw)
    head = ramp(0.765, 0.785, y) * ramp(0.10, 0.12, z) * ramp(wide + 0.006, wide, np.abs(x - 0.03))
    hand = ramp(0.590, 0.575, y) * ramp(0.30, 0.32, y) * ramp(0.290, 0.305, np.abs(x)) * np.maximum(ramp(0.550, 0.535, y), ramp(0.40, 0.48, p.L))
    flesh = np.maximum(head * np.maximum(ramp(0.036, 0.046, p.strength), ramp(0.55, 0.62, p.L)), hand * ramp(0.24, 0.30, p.L) * ramp(0.018, 0.028, p.strength))
    line = 0.948 + 0.10 * (x - 0.030) ** 2 / 0.05 ** 2 * -0.12 + 0.010 * fine  # (where his hair begins: lower at the temples)
    bald = head * ramp(0.030, 0.040, p.strength)
    high = ramp(0.42, 0.66, gaussian_filter(p.L, 2.0))
    p.light(1.22, flesh * head * high, about=0.76).light(1.11, flesh * hand * high)
    p.dye(SALLOW, 0.62, flesh)
    light, colour = p.covered((bald > 0.0) & (y > line - 0.02), HAIR, _combed, seed=4, wide=0.030, even=0.4)
    lock = gaussian_filter(light, 0.8) - gaussian_filter(light, 7)
    p.over(light, colour, bald * ramp(line - 0.006, line + 0.004, y + 0.004 * np.clip(lock / max(float(lock[bald > 0.0].std()), 1e-6), -1.5, 1.5)))
    for eye in EYES:
        d = np.hypot((x - eye[0]) / 0.0110, (y - eye[1]) / 0.0085)
        ball = ramp(1.0, 0.70, d) * ramp(0.19, 0.20, z) * ramp(0.0, 0.2, n[..., 2])
        glint = ramp(1.0, 0.4, np.hypot(x - eye[0] - 0.0022, y - eye[1] - 0.0026) / 0.0019) * ball
        p.dye((60, 44, 34), 0.9, ball)
        p.L = p.L + (np.minimum(p.L, 0.10 + 0.22 * p.L) - p.L) * ball
        p.L = p.L + (0.78 - p.L) * glint


def _combed(q, n):
    """The way his hair lies on his scalp: from the crown forward to the brow, and out over the temples."""
    return np.stack([1.6 * (q[:, 0] - 0.030) / 0.06, np.full(len(q), -0.5), np.full(len(q), 1.0)], 1).astype(np.float32)


def _trunk(p):
    """“a kind of trunk or feeler with purple annular markings”: the rings go round it as its own wrinkles do, and what is wet on it stays wet."""
    q = p.at[0]
    broad, fine = _value_noise(q * 9.0, 3) - 0.5, _value_noise(q * 45.0, 5) - 0.5
    along = q @ AXIS + 0.030 * broad + 0.014 * fine
    ring = ramp(-0.05, 0.75, np.sin(along * 2.0 * np.pi / RING) + 0.7 * (_value_noise(q * 14.0, 11) - 0.5) + 0.5 * fine)
    skin = ring * (1.0 - p.hue(5, 75) * ramp(0.030, 0.055, p.strength))  # (not its red mouth)
    p.dye(PURPLE, 0.94, skin, least=0.70).light(0.84, skin, about=0.52)


def _leg(p):
    """“Below the waist, though, it was the worst; for here all human resemblance left off and sheer phantasy began. The skin was thickly covered with coarse black
    fur”: it came a slate blue. It is black, and only the tips of its locks catch the light."""
    fur = ramp(0.20, 0.27, p.at[0][..., 1]) * (1.0 - p.hue(125, 60) * ramp(0.012, 0.024, p.strength))
    p.dye((92, 88, 84), 0.75, fur).light(0.72, fur, about=0.44)


MENDED = {'wilbur_whateley': _wilbur, 'wilbur_whateley_trunk': _trunk, 'wilbur_whateley_leg': _leg}
COPIES = {'wilbur_whateley_trunk': 'wilbur_whateley_feeler'}  # the trunk is ringed, the feelers are not
