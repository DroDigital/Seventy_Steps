"""
The High-Priest's own hide (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import distance_transform_edt

from wear_retouch import ramp

HIDE = (198, 191, 180)  # greyish-white, and no colder than the generator had it
CLEAN = ('high_priest_eldritch', 180, (-0.14, 0.14, 0.28, 0.54), 0)  # its broad back, on which no shade was painted


def _broad(p, on, wide=0.03):
    """The light of the body about each texel of `on`; between the islands of the picture that of the nearest edge."""
    out = np.ones(p.L.shape, np.float32)
    some = np.flatnonzero((on & p.laid).ravel())
    out.ravel()[some] = p._about(p._bands()[0], some, wide)[:, 0]
    return out[tuple(distance_transform_edt(~p.laid, return_distances=False, return_indices=True))]


def _priest_hide(p):
    """“one of the greyish-white paws” (The Dream-Quest of Unknown Kadath): the paws came dark and the belly a reddish brown. And between the breast and the forelimbs, that lay
    close on it and stand well out from it here, the generator had painted their shade all but black: its back's hide is laid on there."""
    q, _ = p.at
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    hue = np.degrees(np.arctan2(p.ab[..., 1], p.ab[..., 0]))
    silk = ramp(82, 88, hue) * ramp(0.026, 0.036, p.strength)
    robe = ramp(0.060, 0.080, p.strength) * ramp(0.30, 0.25, y)
    hide = (1.0 - silk) * (1.0 - robe) * ramp(0.20, 0.23, y) * ramp(0.68, 0.60, y)
    paws = hide * ramp(0.13, 0.18, z) * ramp(0.14, 0.18, x) * ramp(0.50, 0.44, y)
    broad = _broad(p, hide > 0.01)
    skin = hide * (1.0 - paws)
    black = skin * ramp(0.44, 0.30, broad)
    p.evened(0.60, 0.80, paws, wide=0.05, most=2.8)
    p.evened(0.62, 0.90, skin * ramp(0.58, 0.44, broad), wide=0.05, most=3.5)
    p.evened(0.65, 0.45, skin, wide=0.08, most=1.8)
    p.light(1.06, hide, about=0.62)
    light, colour = p.covered(black > 0.004, CLEAN, np.array([0.0, -1.0, 0.0]), even=0.15)
    p.over(light * (0.62 / 0.70), colour, black)
    p.dye(HIDE, np.clip(0.45 + 0.45 * ramp(0.028, 0.044, p.strength), 0.0, 1.0), hide)


MENDED = {'high_priest_eldritch': _priest_hide}
