"""
Dr Muñoz's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp


def _dr_munoz(p):
    """“his lividly inclined complexion and coldness of touch”, “his bloodless-looking hands” (Cool Air): his face came lilac with red cheeks, his neck and ears and
    above all his hands a raw violet. They take a corpse's grey, a little livid (“grey-mauve, never violet”: his sheet), each wrinkle and spot as light as it was,
    the hands a little lighter. And the glasses, lit deep blue, are “an old-fashioned pince-nez” before “full, dark eyes”: dark glass, a breath of blue left."""
    q, _ = p.at
    head, hands = ramp(0.80, 0.82, q[..., 1]), ramp(0.27, 0.30, np.abs(q[..., 0]))
    bare = np.maximum(head, hands)
    rosy = np.maximum(p.hue(350, 80), p.hue(30, 50)) * ramp(0.014, 0.030, p.strength) * bare
    p.dye((174, 164, 163), 0.84, rosy)
    p.light(1.0 + 0.22 * ramp(0.62, 0.40, p.L), rosy * hands)
    glass = p.hue(268, 55) * ramp(0.03, 0.06, p.strength) * head
    p.ab = p.ab * (1.0 - 0.62 * glass[..., None])


MENDED = {'dr_munoz': _dr_munoz}
