"""
The Whisperer in his chair (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

WAX = (206, 200, 184)
BAD, GOOD = (-0.019, 0.851, 0.038), (0.0274, 0.851, 0.038)  # his right eye, torn into squares, and his left


def _whisperer(p):
    """“the white blur of a man's face and hands”; “damnably abnormal and corpselike”; the narrator hopes they were wax (The Whisperer in Darkness). They came
    a healthy man's, ruddy: pale as wax now, every crease as deep as it was; the grizzled beard, the vivid yellow scarf, the gown and the chair as they came."""
    q, n = p.at
    middle = GOOD[0] + BAD[0]
    p.taken(p.ball(BAD, (0.0125, 0.0085, 0.03), 0.35), lambda at, way: (at * [-1.0, 1.0, 1.0] + [middle, 0.0, 0.0], way * [-1.0, 1.0, 1.0]))
    p.L = p.L + (0.72 - p.L) * 0.75 * p.ball(BAD, (0.0080, 0.0048, 0.03), 0.6)
    face = p.ball((0.004, 0.845, 0.04), (0.062, 0.095, 0.08), 0.25)
    hands = np.maximum(p.ball((-0.082, 0.430, 0.18), (0.075, 0.095, 0.15), 0.2), p.ball((0.082, 0.430, 0.18), (0.075, 0.095, 0.15), 0.2))
    skin = p.hue(48.0, 44.0) * ramp(0.026, 0.044, p.strength) * ramp(0.16, 0.30, p.L) * np.maximum(face, hands)
    skin = skin * (1.0 - ramp(75.0, 90.0, np.degrees(np.arctan2(p.ab[..., 1], p.ab[..., 0]))))  # (not the scarf's lining)
    p.dye(WAX, 0.85, skin)
    p.L = p.L + (np.minimum(0.80 + 1.05 * (p.L - 0.66), 0.95) - p.L) * 0.75 * skin * ramp(0.30, 0.50, p.L)


MENDED = {'whisperer': _whisperer}
