"""
The moon-beast's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

MOUNDS = (0.157, 0.859, 0.199), (-0.157, 0.859, 0.199)  # where the generator had set two eyes, each in its lids
FOLDS = (-0.083, 0.436, 0.199), (-0.013, 0.465, 0.205), (0.045, 0.471, 0.202)  # and a pinhole and a fold like a seam in the smooth of the belly


def _behind(q, n):
    """The hide of the same side a little way round toward the back, and lower: wet, creased, with nothing in it."""
    turn = np.radians(62.0) * np.sign(q[:, 0])
    c, s = np.cos(turn), np.sin(turn)
    at = np.stack([q[:, 0] * c + q[:, 2] * s, q[:, 1] - 0.10, q[:, 2] * c - q[:, 0] * s], 1)
    way = np.stack([n[:, 0] * c + n[:, 2] * s, n[:, 1], n[:, 2] * c - n[:, 0] * s], 1)
    return at, way


def _below(q, n):
    """The round of its belly under that."""
    x = q[:, 0]
    at = np.stack([x, q[:, 1] - 0.14, 0.241 - 2.0 * x * x], 1)
    way = np.stack([4.0 * x, np.zeros(len(q)), np.ones(len(q))], 1)
    return at, way / np.linalg.norm(way, axis=1, keepdims=True)


def _moon_beast(p):
    """“a sort of toad without any eyes” (The Dream-Quest of Unknown Kadath): it came with two, and with a seam on its belly."""
    p.healed(np.maximum(*(p.ball(at, 0.105, 0.35) for at in MOUNDS)), _behind)
    p.healed(np.maximum.reduce([p.ball(at, 0.085, 0.4) for at in FOLDS]), _below)
    p.dye((180, 183, 167), 0.6).light(0.88, about=0.70)  # “great greyish-white slippery things”: by the moon its even grey went a plain blue, and its wet gleams with it


MENDED = {'moon_beast': _moon_beast}
