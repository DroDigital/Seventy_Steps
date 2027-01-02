"""
What Father Dagon's original has of its own (tools/creatures/wear.py): "glassy, bulging eyes", blind white balls as the generator made them. They are left as
they are and catch what light there is; the marks its painter laid had drawn a ring about the one and missed the other.
"""

from __future__ import annotations

import numpy as np

from wear_lit import eyeballs

_near = eyeballs([((0.495, 9.45, 2.09), 0.20), ((-0.70, 9.46, 2.10), 0.20)], 0.5)


def _glassy(rgb, pos, way):
    return _near(rgb, pos, way) * np.clip((rgb.min(1) - 0.34) / 0.16, 0.0, 1.0)  # (the ball, not the lids about it)


DROPPED = {'base': ...}
LIT = {'base': _glassy}
