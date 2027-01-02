"""
The Terrible Old Man's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

from wear_retouch import ramp


def _terrible_old_man(p):
    """“Mr. Czanek had never before noticed the colour of that man's eyes; now he saw that they were yellow” (The Terrible Old Man). The left came yellow; the right
    all but black, with one gleam of the same gold in it: it is raised to the other's, its lids and its gleam as they were."""
    eye = p.ball((-0.0258, 0.9258, 0.066), (0.0098, 0.0062, 0.03), 0.85)
    p.light(1.0 + 0.80 * ramp(0.60, 0.28, p.L), eye)
    p.dye((200, 132, 32), 0.75, eye, least=0.35)


MENDED = {'terrible_old_man': _terrible_old_man}
