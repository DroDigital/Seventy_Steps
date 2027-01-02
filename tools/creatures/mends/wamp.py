"""
The wamp's two pictures (tools/creatures/wear_retouch.py): the trunk came beige and the leg, of which it wears eight, a darker red-brown gone silver at the ankle.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

EARTH = (112, 80, 48)  # “spawned in dead cities”, at the graveyards' business (The Dream-Quest of Unknown Kadath): the colour of what it digs in
WEB = (158, 101, 42)  # (as red as the leg's own it came out of the night a flesh pink)
PALE = (190, 143, 80)  # its throat


def _wamp(p):
    """One beast of one hide with its legs; its warts, its yellow mouth and its eyes as they came. Its throat hangs in a shade that was painted into it, where the
    night has shade enough: it is as light as the lips, for it is by the pale throat and the jaws over it that the thing is found, and they are what bites."""
    y, z = p.at[0][..., 1], p.at[0][..., 2]
    eyes = np.maximum(*(p.ball((side * 0.275, 0.89, 1.46), 0.14, 0.3) for side in (1.0, -1.0)))
    p.dye(EARTH, 0.60, (1.0 - ramp(0.045, 0.065, p.strength)) * (1.0 - eyes))
    throat = ramp(0.75, 1.25, z) * ramp(0.80, 0.50, y) * ramp(0.17, 0.27, gaussian_filter(p.L, 6.0))  # (and not the dark in its mouth)
    p.evened(0.50, 0.55, throat, wide=0.22, most=1.7).dye(PALE, 0.55, throat, least=0.4)
    p.light(1.16, 1.0 - eyes, about=0.55).light(1.35, eyes * ramp(0.25, 0.45, p.L), about=0.70)


def _leg(p):
    """“the web-footed wamps”: its webs are all the tale has of it, and are to be seen: a brighter brown than the leg, and that no darker than the trunk it bears."""
    web = ramp(0.36, 0.11, p.at[0][..., 1])
    p.dye(EARTH, 0.85, 1.0 - web).dye(WEB, 0.92, web)
    p.light(1.0 + 0.20 * (1.0 - web) + 0.34 * web, about=0.38 + 0.20 * web)


MENDED = {'wamp': _wamp, 'wamp_leg': _leg}
