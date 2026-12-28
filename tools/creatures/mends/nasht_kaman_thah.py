"""
The pictures of “the bearded priests Nasht and Kaman-Thah” (tools/creatures/wear_retouch.py; The Dream-Quest of Unknown Kadath). They are one people and one
temple: Kaman-Thah came a pale friar in a violet-black habit beside a brown Nasht, and the two takes their crowns are made of came in two reds.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SKIN = (98, 60, 40)  # Nasht's own, as it came
HABIT = (112, 80, 54)  # a brown wool
BRICK = (138, 72, 58)  # the red of the cap


def _kaman(p):
    """His face, his hands and his feet as brown as the other's, every line of them kept; his habit let up out of the black to a brown, its folds as they came."""
    q = p.at[0]
    y, wide = q[..., 1], np.abs(np.abs(q[..., 0]) - 0.25)  # (he was generated twice, side by side)
    bare = np.maximum(ramp(0.840, 0.858, y), ramp(0.055, 0.040, y))
    hand = ramp(0.60, 0.58, y) * ramp(0.34, 0.36, y) * ramp(0.120, 0.135, wide) * np.maximum(ramp(0.034, 0.044, p.strength), ramp(0.50, 0.58, p.L))
    flesh = np.maximum(bare, hand)
    skin = flesh * np.maximum(ramp(0.018, 0.030, p.strength), hand)  # (not his beard, his brows or the whites of his eyes)
    cloth = (1.0 - flesh) * ramp(0.055, 0.036, p.strength)  # (nor the hem the fire has singed)
    p.dye(SKIN, 0.85, skin).light(0.76, skin, about=0.72)
    under = cloth * ramp(0.60, 0.62, y) * ramp(0.86, 0.84, y) * ramp(0.02, -0.02, q[..., 2]) * ramp(0.18, 0.12, p.L)
    p.evened(0.20, 0.8, under, wide=0.03)  # (the black under his cowl, of which the back he was given shows the edges)
    p.dye(HABIT, 0.90, cloth, least=0.55).light(1.42, cloth, about=0.42)


def _high_back(p):
    """“their pshent-bearing heads”: the high back of the crown in the cap's own red, not a crimson beside it."""
    red = p.hue(22, 40) * ramp(0.05, 0.08, p.strength)
    p.dye(BRICK, 0.92, red)


MENDED = {'kaman': _kaman, 'pshent2': _high_back}
