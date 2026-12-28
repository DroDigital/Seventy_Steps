"""
Simon Orne's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

EYES = ((-0.0190, 0.8862), 1.0), ((0.0172, 0.8876), -1.0)  # the middle of each of his eyes seen from ahead, and which way the nose lies
OPEN = 0.0078, 0.0019, 0.0029  # how far his lids stand open about it: to a side, up (they are heavy) and down
IRIS = 0.0027, 0.0011  # and his pupil
WHITE, PALE = (186, 180, 170), (108, 120, 124)  # the ball, the iris


def _simon_orne(p):
    """The generator closed the one eye of him upon a pink blank and left the other a smear of four pale blots. He that was “Simon Orne” in Salem and has not aged
    since (The Case of Charles Dexter Ward) looks at whom he meets: under the lids that are there each eye has its white, a cold grey iris and a light in it.
    Nothing else of him is touched."""
    for middle, nose in EYES:
        p.eye(middle, nose, OPEN, IRIS, WHITE, PALE)


MENDED = {'simon_orne': _simon_orne}
