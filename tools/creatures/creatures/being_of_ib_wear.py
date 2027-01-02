"""
The being of Ib's originals where they lie on it (tools/creatures/wear.py): the body, the scallop ear of the other take on either side of its head, and the
platter it bears. The flames are the repository's own. "They had bulging eyes" (The Doom That Came to Sarnath): the generator's balls between their
wrinkled lids, pale and clouded over (mends/being_of_ib.py) and lit of themselves, for by them it is found at night; the flat ones its painter drew hid them.
"""

from __future__ import annotations

import numpy as np

import being_of_ib_body as body
import being_of_ib_platter as platter
from wear_bodies import Body, whole
from wear_laid import laid_by, original
from wear_lit import eyeballs
from wear_retouch import ramp

ABOUT = 0.012  # metres round the piece cut out whose texture is still the ear's (its cut edge is rounded over)


def ear(side):
    """The ear cut from the other take, on the head's side (1: its left)."""
    return laid_by(original('being_of_ib_ears', body.GROWN), lambda p: (body._turned((p - body.EAR_ROOT) * body.EAR_GROWN) + body.EAR_AT) * [side, 1.0, 1.0],
                   keep=lambda p: body._ear_box(p) < ABOUT)


def laid(mod, sk):
    return Body([whole(body.made()), ear(1.0), ear(-1.0), laid_by(original('being_of_ib_platter'), platter.laid)], mod.HEIGHT, apart=True,
                sides={'being_of_ib_ears': 1024})  # (of that whole body only the ears are worn)


BALLS = [((0.107, 1.485, 0.362), 0.075), ((-0.105, 1.483, 0.362), 0.075)]
_near = eyeballs(BALLS, 0.75)


def _pale(rgb, pos, way):
    """The balls, and not the lids about them."""
    return _near(rgb, pos, way) * ramp(0.42, 0.62, rgb @ np.array([0.299, 0.587, 0.114]))


DROPPED = {'base': BALLS}
LIT = {'base': _pale}
