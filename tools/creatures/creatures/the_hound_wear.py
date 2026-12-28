"""
What the Hound's original has of its own (tools/creatures/wear.py): "leering sentiently at me with phosphorescent sockets". The green light its picture was
given in the depth of both (mends/the_hound.py) shines of itself; the one its painter laid had fallen beside the left socket, on the bone.
"""

from __future__ import annotations

import numpy as np

from wear_lit import in_balls

SOCKETS = [((0.071, 1.247, 0.838), 0.045), ((-0.058, 1.247, 0.838), 0.045)]


def _phosphorescent(rgb, pos, way):
    green = np.clip((rgb[:, 1] - rgb[:, 0]) / 0.45, 0.0, 1.0)
    return 0.95 * np.sqrt(green) * in_balls(SOCKETS, pos)


DROPPED = {'base': ...}
LIT = {'base': _phosphorescent}
