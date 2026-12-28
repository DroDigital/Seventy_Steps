"""
Charles Le Sorcier's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

from wear_retouch import ramp


def _charles(p):
    """“his hands, long, claw-like, and gnarled, were of such a deathly, marble-like whiteness as I have never elsewhere seen in man” (The Alchemist)."""
    flesh = p.hue(45, 48) * ramp(0.40, 0.55, p.L) * ramp(0.018, 0.035, p.strength)
    p.dye((214, 217, 220), 0.92, flesh).light(1.10, flesh)


MENDED = {'charles_le_sorcier': _charles}
