"""
Edward Hutchinson's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

EYES = ((-0.0155, 0.9128), 1.0), ((0.0138, 0.9139), -1.0)  # the middle of each of his eyes seen from ahead, and which way the nose lies
OPEN = 0.0070, 0.0016, 0.0025  # how far his lids stand open about it: to a side, up and down
IRIS = 0.0026, 0.0011  # and his pupil
WHITE, PALE = (182, 174, 152), (138, 146, 146)  # the ball, yellowed, and the iris, filmed over


def _edward_hutchinson(p):
    """“a career already so long as to antedate all common memory” (The Case of Charles Dexter Ward): the deep sockets under his hood held two smears of the flesh
    about them. In each is an old man's eye, the white yellowed and the iris filmed. Nothing else of him is touched."""
    for middle, nose in EYES:
        p.eye(middle, nose, OPEN, IRIS, WHITE, PALE, clear=0.7)


MENDED = {'edward_hutchinson': _edward_hutchinson}
