"""
Tsathoggua's pictures (tools/creatures/wear_retouch.py): the body as it came, and the bat's ear that was generated alone.
"""

from __future__ import annotations


def _ear(p):
    """“an imitation of short fur, giving somehow a vague suggestion of both the bat and the sloth” (Clark Ashton Smith), sooty black on the sheet: the ear came
    of a blue leather, and is of the hide's own brownish black, each fold as light as it was."""
    p.dye((40, 37, 33), 0.9)


MENDED = {'tsathoggua_ear': _ear}
