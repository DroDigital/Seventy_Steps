"""
What the original of the Horror at Martin's Beach has of its own (tools/creatures/wear.py): "a single eye, equally alight". It is one of the generator's own two,
set in the socket of its brow by mends/martins_beach_horror.py; its iris is lit from within, dimly. The marks its painter laid there are left away.
"""

from __future__ import annotations

import numpy as np

import martins_beach_horror_body as made_by

IRIS = 0.24  # how far from the socket's axis it may lie (m)


def _alight(rgb, pos, way):
    off = pos - made_by.BROW
    across = np.linalg.norm(off - (off @ made_by.BROW_N)[:, None] * made_by.BROW_N, axis=1)
    here = (across < IRIS) & (np.abs(off @ made_by.BROW_N) < 0.40)
    pale = np.clip((rgb[:, 1] - 0.16) / 0.24, 0.0, 1.0) * np.clip((rgb[:, 1] - rgb[:, 2] - 0.03) / 0.10, 0.0, 1.0)  # (yellow-green: the hide about it is blue)
    return 0.85 * pale * here


DROPPED = {'base': ...}
LIT = {'base': _alight}
