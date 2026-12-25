"""
The javelin Pickman carries (docs/creature_models/pickman.md): the moon-beasts' iron one that Tripo AI made for the men of Leng (man_of_leng_arms.py:
"the scattered spears and javelins he collected, and with Pickman's approval distributed among the ghouls"), read as it is there and set in his right
hand on a bone of its own (`spear`), across the palm under the closed fingers, its longer head out past the thumb. Left +x, faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import man_of_leng_arms as iron

GRIP = iron.SPEAR_GRIP  # along it from the longer head's point
LONG = iron.SPEAR_LONG
AHEAD, BEHIND = LONG * GRIP, LONG * (1.0 - GRIP)  # from the fist to the longer head's point, and to the shorter's


def _basis(way):
    return np.stack(iron._basis(way))


def laid(grip, way):
    """The javelin in his fist: {points, tris, bones}."""
    p, t = iron._collapsed('spear', iron.SPEAR_TRIS)
    return {'points': np.asarray(grip) + p @ _basis(way), 'tris': np.asarray(t), 'bones': ['spear'] * len(p)}


def colour(points, grip, way):
    """The iron's own colour at places on the javelin as laid."""
    q = (np.asarray(points, float) - grip) @ _basis(way).T  # along it, and across it twice
    a = iron.SPEAR_A + (iron.SPEAR_B - iron.SPEAR_A) * GRIP
    d = (iron.SPEAR_A - iron.SPEAR_B) / np.linalg.norm(iron.SPEAR_A - iron.SPEAR_B)
    k = LONG / np.linalg.norm(iron.SPEAR_A - iron.SPEAR_B)
    sd, su, sv = iron._src_frame(d)
    back = a + np.outer(q[:, 0] / k, sd) + np.outer(q[:, 1] / (k * iron.SPEAR_THIN), su) + np.outer(q[:, 2] / (k * iron.SPEAR_THIN), sv)
    return iron.source('spear').colour(back)
