"""
Erich Zann's sheets as they blow about his window (tools/creatures/wear_retouch.py): the gust “caught up the manuscript and bore it toward the window”, written
that same night. They came as brown and gold as a treasure map, and going round the window by lantern they were taken for gold leaf.
"""

from __future__ import annotations

from wear_retouch import ramp

PAPER = (226, 212, 182)  # cheap paper, a little yellow


def _sheet(p):
    """The paper lighter and hardly yellow; the ink on it as black as it was."""
    paper = ramp(0.40, 0.58, p.L)
    p.light(1.16, paper, about=0.86).dye(PAPER, 0.75, paper)


MENDED = {'zann_sheet': _sheet}
