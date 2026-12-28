"""
The star-spawn's pictures (tools/creatures/wear_retouch.py): the body, and the one arm it wears eight times over. They came of two hides, a grey one that goes
to pink under its face and a blue-green one: they are one.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

GREEN, CREAM = (88, 102, 78), (198, 182, 140)
CROWN = 0.72  # of its height: from here up the pale stripe runs, about its middle


def _body(p):
    """“the green, sticky spawn of the stars” (The Call of Cthulhu), of whose kin it is: every fold as light and as wet as it came, the stripe down its crown
    cream."""
    q = p.at[0]
    stripe = ramp(CROWN, CROWN + 0.03, q[..., 1]) * ramp(0.10, 0.07, np.abs(q[..., 0] - 0.0125)) * p.hue(75, 45) * ramp(0.42, 0.56, p.L)
    p.dye(GREEN, 0.68, 1.0 - stripe)
    p.dye(CREAM, 0.70, stripe)


def _arm(p):
    """The same: its back came a sea blue. Its underside stays brown and its suckers cream."""
    p.dye(GREEN, 0.60, p.hue(185, 80))


MENDED = {'star_spawn': _body, 'star_spawn_arm': _arm}
