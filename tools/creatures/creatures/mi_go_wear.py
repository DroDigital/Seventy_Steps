"""
The Mi-Go's originals where they lie on it (tools/creatures/wear.py): the body, and the wings of the first take set on its back in place of its own. Its
module has them as one mesh, their two textures side by side: here each is told apart again. On the other skin the head speaks in colours, and they are lights.
"""

import numpy as np

from wear_bodies import Body
from wear_retouch import ramp
from wear_source import Source


def _said(rgb, pos, way):
    """How far the head is lit: what is violet, blue or rose on it, the cords and not the hollows."""
    light = rgb @ np.array([0.299, 0.587, 0.114])
    return 0.62 * ramp(0.06, 0.30, (rgb[:, 2] - rgb[:, 1]) / (rgb.mean(1) + 0.05)) * ramp(0.10, 0.50, light) * ramp(0.86, 0.98, pos[:, 1])


DROPPED = {'eldritch': ...}
LIT = {'eldritch': _said}


def laid(mod, sk):
    b = mod.made_by.made()
    wing = b.wing[b.T[:, 0]] != 0
    out = [Source('mi_go', b.P, b.T[~wing], b.UV[~wing] * [2.0, 1.0]), Source('mi_go_wings', b.P, b.T[wing], b.UV[wing] * [2.0, 1.0] - [1.0, 0.0])]
    assert all(0.0 <= np.min(s.UV) and np.max(s.UV) <= 1.0 for s in out)
    return Body(out, mod.HEIGHT, apart=True)
