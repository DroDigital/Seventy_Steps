"""
The Great Ones' pictures (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp


def _great_one(p):
    """Her gown is "pale grey-white, going to a dusk violet at its hem", as the vapours are they dance in (docs/creature_models/great_ones.md): it came brown
    there with dust. The gold of its border stays gold."""
    q, _ = p.at
    gold = p.hue(80, 40) * ramp(0.050, 0.064, p.strength)
    foot = ramp(0.034, 0.024, q[..., 1]) * ramp(0.075, 0.066, np.abs(q[..., 0]))
    down = ramp(0.50, 0.02, q[..., 1]) * ramp(0.158, 0.146, np.abs(q[..., 0])) * (1.0 - gold) * (1.0 - foot)
    p.dye((112, 100, 136), 0.80, down).light(0.90, down)


def _great_mantle(p):
    q, _ = p.at
    down = ramp(0.45, 0.04, q[..., 1])
    p.dye((112, 100, 136), 0.80, down).light(0.85, down)


def _great_sash(p):
    """The sash's two hanging ends were cut from the mantle's cloth; they are of the girdle's dull gold."""
    p.dye((150, 120, 74), 1.0).light(0.74)


def _great_head(p):
    """Her hair is "all but black"; it came grey behind."""
    hair = ramp(0.020, 0.013, p.strength) * ramp(0.68, 0.56, p.L)
    p.light(0.52, hair, about=0.50)


MENDED = {'great_ones': _great_one, 'great_ones_head': _great_head, 'great_ones_mantle': _great_mantle, 'great_ones_sash': _great_sash}
COPIES = {'great_ones_sash': 'great_ones_mantle'}
