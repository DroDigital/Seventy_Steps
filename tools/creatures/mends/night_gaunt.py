"""
The night-gaunt's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations


def _night_gaunt(p):
    """“shocking and uncouth black beings with smooth, oily, whale-like surfaces” (The Dream-Quest of Unknown Kadath): its back and its tail came pale grey."""
    p.evened(0.27, 0.55, wide=0.05)
    p.blackened(0.86, 0.9)


MENDED = {'night_gaunt': _night_gaunt}
