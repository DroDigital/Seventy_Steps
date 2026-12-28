"""
The wamp's two pictures (tools/creatures/wear_retouch.py): the trunk came beige and the leg, of which it wears eight, a darker red-brown gone silver at the ankle.
"""

from __future__ import annotations

from wear_retouch import ramp

EARTH = (112, 80, 48)  # “spawned in dead cities”, at the graveyards' business (The Dream-Quest of Unknown Kadath): the colour of what it digs in
WEB = (158, 92, 44)


def _wamp(p):
    """One beast of one hide with its legs; its warts, its yellow mouth and its eyes as they came."""
    p.dye(EARTH, 0.60, 1.0 - ramp(0.045, 0.065, p.strength)).light(0.94, about=0.60)


def _leg(p):
    """“the web-footed wamps”: its webs are all the tale has of it, and are to be seen: a brighter brown than the leg, and that no darker than the trunk it bears."""
    web = ramp(0.24, 0.13, p.at[0][..., 1])
    p.dye(EARTH, 0.85, 1.0 - web).dye(WEB, 0.85, web)
    p.light(1.0 + 0.20 * (1.0 - web) + 0.34 * web, about=0.38 + 0.20 * web)


MENDED = {'wamp': _wamp, 'wamp_leg': _leg}
