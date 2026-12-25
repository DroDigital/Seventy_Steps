"""
The light round an Ancient One's head (docs/creature_models/ancient_ones.md: "a light round its head that has no name, one of the tale's
'nimbuses'"): two rings that share a middle, there at the middle and nothing at either edge, behind the hood and the foot of the mitre. It rides one
bone, which draws it in to nothing when it goes out (`scale_nimbus`: creatures/ancient_ones_rite.py). Metres.
"""

from __future__ import annotations

import numpy as np

from ancient_ones_rig import CROWN
from formkit import Ribbon

PAGE = 128
FORM = {'light': []}
MIDDLE, IN, MID, OUT = CROWN + [0.0, 0.02, -0.10], 0.20, 0.35, 0.54
PARTS, ROWS = 4, 8


def ribbons(sk):
    out = []
    for ring, a, b in (('in', MID, IN), ('out', MID, OUT)):
        for k in range(PARTS):  # (in lengths, so that their page is not one long strip)
            rows = []
            for i in range(ROWS):
                t = (k + i / (ROWS - 1)) / PARTS
                w = np.array([np.sin(2 * np.pi * t), np.cos(2 * np.pi * t), 0.0])
                there = 0.62 + 0.10 * np.sin(6 * np.pi * t + 0.7)
                rows.append(tuple((MIDDLE + w * r * (1.0 + 0.04 * np.sin(10 * np.pi * t)), {'nimbus': 1.0}, there if r == MID else 0.0, 0.5) for r in (a, b)))
            out.append(Ribbon(f'nimbus_{ring}{k}', 'nimbus', rows, light=True))
    return out


def capsules(sk):
    return {'nimbus': (tuple(MIDDLE), tuple(MIDDLE + [0.0, 0.40, 0.0]), 0.05)}
