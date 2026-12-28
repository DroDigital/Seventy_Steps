"""
The gug's pictures (tools/creatures/wear_retouch.py): the ape its trunk was cut from, the one forearm it wears four times, and its head. The generator lit each
from another side: the ape's left is brown and its right and its back a blue near to nothing, and the forearm came brown and grey. They are one black pelt.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

FUR = (40, 35, 31)  # “a great black-furred arm” (The Dream-Quest of Unknown Kadath): the black of its chest, where the ape's was the best lit
PELT = 0.285  # how light that fur is in the large, all over it
YELLOW = (218, 176, 78)  # “great yellow fangs”: as its talons came
# the ape's own elbow, and the way its forearm went from it (gug_body.py; its left)
ELBOW, FORE = np.array([0.2964, 0.5929, -0.0857]), np.array([0.443, -0.457, 0.771])


def _furred(p, fur, join, light=PELT, pull=0.55):
    """Fur brought to the one pelt: as light in the large on every side, and at a `join`, where one picture ends in another, the same to a hair; the tips of its
    locks brighter by more than the hollows between them, and all of it as black as the chest."""
    p.evened(light, 0.62 + 0.36 * join, fur, wide=0.035, most=1.9)
    tips = np.clip(p.L - gaussian_filter(p.L, 6.0), 0.0, 0.12)
    p.L = p.L + 0.35 * tips * fur * (1.0 - join)
    p.dye(FUR, pull + (0.95 - pull) * join, fur)


def _trunk(p):
    """“hairy and gigantic”, and met in the dark of the Vaults of Zin: its pelt stays black, but no side of it is lost in the night. Its toes' talons stay."""
    q = p.at[0]
    horn = p.hue(85, 30) * ramp(0.05, 0.08, p.strength) * ramp(0.12, 0.08, q[..., 1])
    along = (np.abs(q[..., :1]) * [1.0, 0.0, 0.0] + q * [0.0, 1.0, 1.0] - ELBOW) @ FORE  # how far down its own forearm: the fork is at 0.09
    arm = ramp(0.215, 0.235, np.abs(q[..., 0]))
    _furred(p, 1.0 - horn, ramp(0.02, 0.07, along) * arm)


def _paw(p):
    """“both of the paws were attached by short forearms” to that arm, and are of the same black fur. The palms, the bare thumb and the talons are
    as they came."""
    y = p.at[0][..., 1]
    bare = np.maximum(ramp(0.022, 0.034, gaussian_filter(p.strength, 4.0)), ramp(0.36, 0.46, gaussian_filter(p.L, 6.0))) * ramp(0.52, 0.46, y)
    bare = np.maximum(bare, ramp(0.05, 0.08, p.strength) * p.hue(85, 35))
    _furred(p, 1.0 - bare, ramp(0.74, 0.84, y), 0.262, 0.75)


def _head(p):
    """“That mouth had great yellow fangs”: the yellow of its talons. Its fur, the blackest of it, came next to nothing, and behind quite: it
    is still the blackest."""
    fang = p.hue(80, 40) * ramp(0.030, 0.050, p.strength) * ramp(0.34, 0.50, p.L)
    p.dye(YELLOW, 0.75, fang)
    skin = ramp(0.020, 0.045, p.strength)
    fur = (1.0 - fang) * (1.0 - skin)
    p.evened(0.26, 0.50, fur, wide=0.06, most=1.7).light(1.12, fur, about=0.40).dye(FUR, 0.35, fur)


MENDED = {'gug': _trunk, 'gug_arm': _paw, 'gug_head': _head}
