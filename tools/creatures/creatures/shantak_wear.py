"""
What the dressing is told of the shantak (tools/creatures/wear.py): "a noxious horde of leering shantaks" (The Dream-Quest of Unknown Kadath). The cold light
caught in each of its eyes is in the generator's picture as it is mended (mends/shantak.py), and is lit of itself, so that the leer is seen out of the dark;
the squares its painter laid there are not.
"""

from __future__ import annotations

import numpy as np

from wear_lit import eyeballs
from wear_retouch import ramp

BALLS = [((0.128, 2.905, 1.452), 0.075), ((-0.115, 2.902, 1.462), 0.075)]
_near = eyeballs(BALLS, 0.75)


def _caught(rgb, pos, way):
    """The glint alone, not the dark ball about it."""
    return _near(rgb, pos, way) * ramp(0.35, 0.60, rgb @ np.array([0.299, 0.587, 0.114]))


DROPPED = {'base': ...}
LIT = {'base': _caught}
