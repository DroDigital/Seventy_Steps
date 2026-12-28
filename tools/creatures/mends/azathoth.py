"""
Azathoth's pictures (tools/creatures/wear_retouch.py): the mass he is heaped of and the domes that swell out of it. His mouths and his ropes are as they came.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SLATE = (74, 78, 84)  # what the most of him came as


def _cold(p):
    """The heat that was painted into him, orange and rust, gone as grey as the rest of him, each fold and gleam of it as it was."""
    return p.dye(SLATE, 0.92, p.hue(50, 60) * ramp(0.010, 0.028, p.strength))


def _mass(p):
    """“the monstrous nuclear chaos beyond angled space which the Necronomicon had mercifully cloaked under the name of Azathoth” (The Whisperer in Darkness)."""
    _cold(p)


def _dome(p):
    """“black Azathoth” (Fungi from Yuggoth), “the blind idiot god ... amidst the muffled, maddening beating of vile drums” (The Dream-Quest of Unknown
    Kadath): one side of it came the tan of a drum-skin with a fire inside. It is his own black, drawn tight, and has kept its shine and its stains."""
    _cold(p)
    p.dye(SLATE, 0.85, ramp(0.006, 0.016, p.strength))
    p.L = np.minimum(p.L, 0.40 + (p.L - 0.40) * 0.45)


MENDED = {'azathoth_mass': _mass, 'azathoth_dome': _dome}
