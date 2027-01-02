"""
What Ephraim's original has of its own (tools/creatures/wear.py): "Haven't you seen old Ephraim's soul glaring out of that she-devil's eyes dozens of times"
(The Thing on the Doorstep). The eyes are the generator's (mends/ephraim_waite.py), and their whites and the light in each iris are lit of themselves, not the
lids about them, so that the glare is found in the dark; the pale marks her painter laid had blotted them out. The other skin, "Asenath's rotting carcass", is
her painter's (creatures/ephraim_waite_paint.py), who lays it on the original as it is.
"""

import numpy as np

from wear_lit import eyeballs

LEFT, RIGHT = (0.0357, 1.4618, 0.1315), (-0.0310, 1.4605, 0.1300)  # the middle of each eye, as the generator set it
_BALLS = eyeballs([(LEFT, 0.0170), (RIGHT, 0.0170)], 1.0)


def _glare(rgb, pos, way):
    light = rgb @ np.array([0.299, 0.587, 0.114])
    return _BALLS(rgb, pos, way) * np.clip((light - 0.40) / 0.18, 0.0, 1.0)


DROPPED = {'base': ..., 'eldritch': ...}
LIT = {'base': _glare, 'eldritch': _glare}
