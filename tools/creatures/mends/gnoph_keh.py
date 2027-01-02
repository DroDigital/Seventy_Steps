"""
The Gnoph-keh's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

RIGHT, LEFT = np.array((-0.0205, 0.8012, 0.2590)), np.array((0.0890, 0.7995, 0.2500))  # its eyes, the body one high
LIDS = 0.0150  # how far about an eye all is taken
EAR, FOLD = (0.0985, 0.892, 0.222), (0.040, 0.046, 0.052)
HOAR = (194, 193, 187)  # the fur beside the ear
PIT, BARE = np.array((0.3050, 0.6790, -0.0800)), np.array((0.012, -0.034, 0.010))  # the hole in its left arm; and from there to whole skin


def _other(at, way):
    """The place of the right eye that lies as `at` does about the left one, in the mirror between them."""
    between, across = (RIGHT + LEFT) / 2, (LEFT - RIGHT) / np.linalg.norm(LEFT - RIGHT)
    return at - 2 * ((at - between) @ across)[:, None] * across, way - 2 * (way @ across)[:, None] * across


def _gnoph_keh(p):
    """“the hairy myth-thing of the Greenland ice” (The Horror in the Museum): one beast, hoar from crown to heel. The generator gave it a pale eye and a black
    one, an ear of cream in a grey mane, and a hole as of a nail in the bare skin of the left arm: both eyes are the pale one, the ear is the mane's, and the
    hole is grown over (it is closed in the body too: creatures/gnoph_keh_body.py `_whole`)."""
    p.taken(p.ball(LEFT, LIDS, 0.35), _other)
    ear = p.ball(EAR, FOLD, 0.25) * p.hue(85, 45) * ramp(0.008, 0.020, p.strength)
    p.dye(HOAR, 0.9, ear).light(1.08, ear, about=0.80)
    p.healed(p.ball(PIT, 0.0215, 0.30), lambda at, way: (at + BARE, way), fine=0.006, broad=0.003)


MENDED = {'gnoph_keh': _gnoph_keh}
