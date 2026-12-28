"""
Father Dagon's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations


def _father_dagon(p):
    """“glassy, bulging eyes” (Dagon): two balls of one pale glass; the one on his right lay in the shade the generator painted into the picture."""
    p.light(1.42, p.ball((-0.0604, 0.8356, 0.452), (0.0125, 0.0165, 0.02), 0.25))


MENDED = {'father_dagon': _father_dagon}
