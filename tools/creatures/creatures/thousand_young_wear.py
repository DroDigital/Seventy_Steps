"""
What the Thousand Young's original has of its own (tools/creatures/wear.py): the row of pale spots across its brow, which catch what light there is
(mends/thousand_young.py); the marks its painter laid stood beside them. And its fangs, which the repository made (thousand_young_maw.py): they lie so near
the lips that they were taken for the hide, and are told here to be its painter's.
"""

from __future__ import annotations

import numpy as np

import thousand_young_maw as maw
from wear_bodies import Body, whole


def laid(mod, sk):
    body = Body([whole(mod.made_by.made())], mod.HEIGHT)

    def parted(lod):
        of = np.full(len(lod['tris']), -1)
        of[-maw.TRIS:] = -2  # (they come after the body's at every level: build.py, `extras`)
        return of
    body.laid.parted = parted
    return body


def _pale(rgb, pos, way):
    brow = (pos[:, 1] > 0.95) & (pos[:, 1] < 1.25) & (np.abs(pos[:, 0]) < 0.32) & (pos[:, 2] > 0.70)
    return 0.6 * np.clip((rgb.min(1) - 0.45) / 0.15, 0.0, 1.0) * brow


DROPPED = {'base': ...}
LIT = {'base': _pale}
