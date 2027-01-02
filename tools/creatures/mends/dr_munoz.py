"""
Dr Muñoz's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import distance_transform_edt

from wear_retouch import ramp


def _dr_munoz(p):
    """“his lividly inclined complexion and coldness of touch”, “his bloodless-looking hands” (Cool Air): his face came lilac with red cheeks, his neck and
    ears and above all his hands a raw violet. They take a corpse's grey, a little livid (“pale, livid in the hollows and at the fingertips; never an
    anomaly hue”: his sheet), each wrinkle and spot as light as it was, the hands a little lighter. And the glasses, lit deep blue, are “an old-fashioned
    pince-nez” before “full, dark eyes”: dark glass, a breath of blue left."""
    q, _ = p.at
    head, hands = ramp(0.80, 0.82, q[..., 1]), ramp(0.27, 0.30, np.abs(q[..., 0]))
    bare = np.maximum(head, hands)
    rosy = np.maximum(p.hue(350, 80), p.hue(30, 50)) * ramp(0.014, 0.030, p.strength) * bare
    p.dye((174, 164, 163), 0.84, rosy)
    p.light(1.0 + 0.22 * ramp(0.62, 0.40, p.L), rosy * hands)
    cloth = ramp(0.80, 0.78, q[..., 1]) * (1.0 - hands) * ramp(0.045, 0.06, q[..., 1])
    p.light(1.18, cloth * ramp(0.20, 0.30, p.L), about=0.62)  # (“a mid-grey worsted”: it came a charcoal, darkest down his back)
    p.light(1.12, head * (1.0 - p.hue(268, 55) * ramp(0.03, 0.06, p.strength)) * ramp(0.25, 0.40, p.L), about=0.80)
    glass = p.hue(268, 55) * ramp(0.03, 0.06, p.strength) * head
    p.ab = p.ab * (1.0 - 0.62 * glass[..., None])
    _behind(p)


def _behind(p):
    """Between his shoulder blades a triangle of the jacket reaches past the end of its cloth in the picture, on to the margin of a scrap of white shirt, and
    stood a white fleck on his back: about that end the margin, which is no part of him, is of the cloth."""
    cloth = (p.ball((0.0, 0.660, -0.090), 0.022) > 0.0) & p.laid
    margin = ~p.laid & (distance_transform_edt(~cloth) < 26.0 * p.L.shape[0] / 2048.0)
    p.L[margin], p.ab[margin] = np.median(p.L[cloth]), np.median(p.ab[cloth], 0)


MENDED = {'dr_munoz': _dr_munoz}
