"""
The picture of the limb Yeb's tendrils are dressed in (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations


def _tendril(p):
    """It came as a piece of its own, olive and gold under its plates, on a body that is blue-black all over: that underside is turned to the pod's own colour,
    its light and its gleams left as they are. (No tale says how Yeb looks: docs/creature_models/yeb.md.)"""
    p.dye((58, 65, 76), 0.80, p.hue(95, 70))


MENDED = {'yeb_tendril': _tendril}
