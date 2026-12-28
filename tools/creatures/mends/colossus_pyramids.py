"""
The three originals of the Colossus beneath the Pyramids brought to one beast (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

COAT = (176, 136, 70)  # the yellowish of its hair, wherever it grows


def _body(p):
    """“Something yellowish and hairy”, and “that of which it is the merest fore paw” (Imprisoned with the Pharaohs): a red mane and a grey hide came with it, and
    the hands of a golden beast. Its locks are yellowish now, its hide the grey yellow of old sandstone; no wrinkle or tuft is evened."""
    red = ramp(0.018, 0.036, p.strength) * p.hue(50.0, 60.0)  # the hair, and where it is matted into the hide
    teeth = ramp(0.60, 0.72, p.L) * ramp(70.0, 82.0, np.degrees(np.arctan2(p.ab[..., 1], p.ab[..., 0])))
    p.dye(COAT, 1.0, red * (1.0 - teeth), 0.4)
    p.evened(0.56, 0.45, red * (1.0 - teeth), 0.10)
    p.light(1.14, red * (1.0 - teeth), about=0.62)
    p.dye((154, 131, 90), 0.62, (1.0 - red) * (1.0 - teeth), 0.2)


def _gold(p):
    """The hands and their feeding heads came as yellow as brass: the same dull yellow as its mane, their lights and their dark roots left."""
    gold = ramp(0.048, 0.080, p.strength + 0.03 * (1.0 - ramp(0.45, 0.65, p.L))) * p.hue(76.0, 50.0)  # (not the teeth)
    p.dye(COAT, 0.88, gold, 0.3)
    p.ab = p.ab * (1.0 - 0.12 * gold[..., None])


MENDED = {'colossus_source3': _body, 'colossus_source2': _gold, 'colossus_feeder': _gold}
