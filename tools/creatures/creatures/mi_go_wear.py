"""
The Mi-Go's originals where they lie on it (tools/creatures/wear.py): the body, and the wings of the first take set on its back in place of its own. Its
module has them as one mesh, their two textures side by side: here each is told apart again.
"""

import numpy as np

from wear_bodies import Body
from wear_source import Source


def laid(mod, sk):
    b = mod.made_by.made()
    wing = b.wing[b.T[:, 0]] != 0
    out = [Source('mi_go', b.P, b.T[~wing], b.UV[~wing] * [2.0, 1.0]), Source('mi_go_wings', b.P, b.T[wing], b.UV[wing] * [2.0, 1.0] - [1.0, 0.0])]
    assert all(0.0 <= np.min(s.UV) and np.max(s.UV) <= 1.0 for s in out)
    return Body(out, mod.HEIGHT, apart=True)
