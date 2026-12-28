"""
The Black Man's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations


def _black_man(p):
    """“a tall, lean man of dead black colouration ... a shapeless robe of some heavy black fabric” (The Dreams in the Witch House). It came olive."""
    p.dye((40, 40, 42), 1.0).light(0.72, about=0.48)


MENDED = {'black_man': _black_man}
