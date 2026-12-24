"""
The screen in the Pharaoh's robe (docs/creature_models/nyarlathotep.md, "He shows the pictures"): a sheet of light behind the curtain of his skirt, that
is nothing till he draws it, on a bone of its own (`screen`). Its page is creatures/nyarlathotep_screen.py's: this hall, and somebody in it.
"""

from __future__ import annotations

import numpy as np

from formkit import Ribbon
from nyarlathotep_rig import SCREEN

PAGE = 256
FORM = {'light': [{'anchor': 'crown', 'colour': '#ffc65a', 'size': 1.15}]}
TOP, FOOT, ROWS = 1.09, 0.05, 9
# how far out and how far forward it stands, by its height: before the robe's inner cloth, behind the curtain's leaves, and no wider than he is
OUT = ((FOOT, 0.250), (1.0, 0.125), (TOP, 0.070))
FORE = ((FOOT, 0.170), (0.30, 0.145), (1.0, 0.130), (TOP, 0.130))


def _by(table, y):
    return float(np.interp(y, [k for k, _ in table], [v for _, v in table]))


def ribbons(sk):
    rows = []
    for i in range(ROWS):
        t = i / (ROWS - 1)
        y = TOP + (FOOT - TOP) * t
        rows.append(tuple(((side * _by(OUT, y), y, _by(FORE, y)), {'screen': 1.0}, 1.0, t) for side in (-1.0, 1.0)))
    return [Ribbon('screen', 'screen', rows, light=True)]


def capsules(sk):
    return {'screen': (tuple(float(v) for v in SCREEN - [0.0, 0.3, 0.0]), tuple(float(v) for v in SCREEN + [0.0, 0.3, 0.0]), 0.2)}
