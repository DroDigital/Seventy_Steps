"""
The Gorgon's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp


def _medusa_gorgon(p):
    """“her complexion was a deep olive—like old ivory—and her eyes were large and very dark”; “the most singular head of jet black hair that I ever saw”
    (Medusa's Coil). Her face and hands came a rosy white, the left cheek mauve; the iris of her left eye pale grey, beside a dark right one; her hair brown
    in its lights, the wisps of it at her ears green or of the colour of her skin."""
    q, _ = p.at
    head, hands = ramp(0.835, 0.845, q[..., 1]), ramp(0.27, 0.29, np.abs(q[..., 0])) * ramp(0.50, 0.52, q[..., 1])
    light = ramp(0.36, 0.50, p.L)
    skin = np.maximum(head, hands) * light
    wisp = head * p.hue(125, 45) * ramp(0.03, 0.05, p.strength) * ramp(-0.030, -0.036, q[..., 0])
    wisp = np.maximum.reduce([wisp, p.ball((0.0312, 0.896, 0.017), (0.0028, 0.008, 0.006)), p.ball((0.0375, 0.908, 0.008), (0.0026, 0.011, 0.005))])
    hair = np.maximum(head * (1.0 - light), wisp)
    p.dye((201, 182, 138), 0.72, skin * (1.0 - wisp)).light(0.95, skin * (1.0 - wisp), about=0.72)
    p.ab = p.ab * (1.0 - 0.65 * hair[..., None])
    p.light(0.86, hair, about=0.45).light(0.45, wisp)
    p.light(0.42, p.ball((0.0159, 0.8566, 0.052), (0.0033, 0.0034, 0.01), 0.35) * ramp(0.25, 0.35, p.L))


MENDED = {'medusa_gorgon': _medusa_gorgon}
