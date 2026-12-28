"""
Keziah Mason's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SALLOW = (122, 84, 62)  # her face's brown
SLEEVE = 0.262, 0.285  # how far to either side her bare wrists begin


def _keziah_mason(p):
    """“the crone's withered claws” (The Dreams in the Witch House): the generator gave her an old woman's brown and furrowed face and a young one's clean pink
    hands. They have the face's sallow brown, a little darker, and what lies deep between the knuckles and in the creases deeper."""
    q, _ = p.at
    bare = ramp(*SLEEVE, np.abs(q[..., 0])) * ramp(0.62, 0.60, q[..., 1]) * ramp(0.24, 0.27, q[..., 1])
    skin = bare * p.hue(42, 60) * ramp(0.022, 0.040, p.strength) * ramp(0.25, 0.36, p.L)
    p.light(0.92, skin).light(0.80, skin * ramp(0.62, 0.44, p.L))
    p.dye(SALLOW, 0.62, skin)


MENDED = {'keziah_mason': _keziah_mason}
