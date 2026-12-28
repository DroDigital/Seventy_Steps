"""
The cone of a Yithian, the archivist's too (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations


def _cone(p):
    """“enormous, iridescent cones” (The Shadow Out of Time): the blue, the olive and the violet it has in its folds, each stronger."""
    mean = p.ab.mean((0, 1))
    p.ab = mean + (p.ab - mean) * 2.3


MENDED = {'yithian_cone': _cone}
