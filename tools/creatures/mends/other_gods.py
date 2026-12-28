"""
The Other Gods' pictures (tools/creatures/wear_retouch.py): “the blind, voiceless, tenebrous, mindless Other Gods” (The Dream-Quest of Unknown Kadath).
"""

from __future__ import annotations

from wear_retouch import ramp


def _flesh(p):
    """The dead pink of soles, palms and the snout's inside, which stays as it is."""
    return p.hue(20, 60) * ramp(0.02, 0.05, p.strength)


def _hide(p):
    """Its left breast came as asked, near black and wet, its back and its right flank the dull grey of a dry elephant: that light is brought down to the
    breast's, and what gleamed still gleams."""
    p.evened(0.27, 0.85, 1.0 - _flesh(p), 0.05)


def _arm(p):
    """The arms, made alone, came blue; they are the trunk's black."""
    p.ab = p.ab * (1.0 - 0.6 * p.hue(250, 70) * (1.0 - _flesh(p)))[..., None]


MENDED = {'other_gods': _hide, 'other_gods_arm': _arm, 'other_gods_paw': _arm}
