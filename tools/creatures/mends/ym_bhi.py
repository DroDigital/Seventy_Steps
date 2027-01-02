"""
The Y'm-bhi's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SEAM = np.array([-0.3213, 0.6130, -0.0110], np.float32)  # the middle of the stitched ring about its right forearm
ALONG = np.array([-0.45, -0.75, 0.48], np.float32)  # and which way the forearm goes on from it to the hand
GREY = (146, 147, 152)


def _ym_bhi(p):
    """"an old graft seam round one forearm": the stitched ring was there, about the right one, and the skin of one colour on both sides of it. "The graft reads by a slight
    change of grey on either side of the seam" (docs/creature_models/ym_bhi.md): past it forearm and hand are a colder, greyer dead man's."""
    q = p.at[0]
    down = (q - SEAM) @ (ALONG / np.linalg.norm(ALONG))
    hand = ramp(0.002, 0.009, down) * (q[..., 0] < -0.20) * ramp(0.70, 0.66, q[..., 1])
    rag = ramp(0.22, 0.20, np.abs(q[..., 0]))
    p.dye(GREY, 0.62, hand * (1.0 - rag))


MENDED = {'ym_bhi': _ym_bhi}
