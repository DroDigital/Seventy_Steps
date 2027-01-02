"""
The ghast's picture (tools/creatures/wear_retouch.py): its pale hide, its black horn and the red of its eyes are worn as they came. Two places denied the tale: a
pair of nostrils, and forehooves painted finger by finger.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

NOSTRILS = ((0.0068, 0.8835, 0.110), (-0.0062, 0.8835, 0.110))  # (each a slit, higher than it is wide)
LIFT = np.array([0.0, 0.020, -0.008])  # up the ridge above them: the skin they are grown over with
HORN = (51, 50, 49)  # its hooves' own black


def _picture(p):
    _face(p)
    _hooves(p)


def _face(p):
    """“curiously human despite the absence of a nose”: the two holes are grown over with the skin of the ridge above them."""
    holes = np.maximum(*(p.ball(at, (0.0095, 0.0140, 0.022), 0.45) for at in NOSTRILS))
    p.healed(holes * (p.at[0][..., 2] > 0.08), lambda at, way: (at + LIFT, way), fine=0.002)


def _hooves(p):
    """“hard pointed hooves”: the forehooves are cleft to the wrist, and a light along every ridge with a black line beside it made four fingers of them. The
    lines and the lights are let go into one black horn, paler toward the coronet as horn is; its grain and its pointed ends stay."""
    q = p.at[0]
    dark = ramp(0.52, 0.40, gaussian_filter(p.L, 8.0))
    horn = ramp(0.094, 0.106, q[..., 2]) * ramp(0.685, 0.675, q[..., 1]) * ramp(0.540, 0.546, q[..., 1]) * ramp(0.018, 0.026, np.abs(q[..., 0])) * dark
    light = 0.24 + 0.14 * ramp(0.575, 0.655, q[..., 1])
    grain = np.clip(p.L - gaussian_filter(p.L, 5.0), -0.03, 0.05)
    p.over(light + 0.6 * grain, p.ab, horn).dye(HORN, 0.85, horn)


MENDED = {'ghast': _picture}
