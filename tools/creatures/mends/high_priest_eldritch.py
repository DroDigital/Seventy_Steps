"""
The High-Priest's own hide (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

from wear_retouch import ramp


def _priest_hide(p):
    """“one of the greyish-white paws” (The Dream-Quest of Unknown Kadath): the paws came dark, the breast brown, and what the generator hid under a veil that
    is not worn here all but black."""
    q, _ = p.at
    hide = ramp(0.060, 0.045, p.strength) * ramp(0.19, 0.23, q[..., 1])
    p.evened(0.62, 0.85, hide).dye((196, 194, 182), 0.80, hide)


MENDED = {'high_priest_eldritch': _priest_hide}
