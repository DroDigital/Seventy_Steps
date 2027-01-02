"""
The pictures of Yeb's pod and of the limb its tendrils are dressed in (tools/creatures/wear_retouch.py). No tale says how Yeb looks: the words are those of its
sheet, docs/creature_models/yeb.md.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter1d

from wear_retouch import ramp

EMBER, EDGE, HORN = (204, 46, 24), (186, 84, 46), (150, 130, 105)


def _pod(p):
    """“Keep the opening visible between the two casting limbs”, "preserving a thin warm edge where each plate opens onto the red interior": in the dark the
    generator's cleft was one black line more on a black thing. Its wet flesh goes from the red of old blood to that of an ember, twice as light, with every
    vein, tooth and gleam it has; and the inner edge of either plate has caught the glow."""
    q, n = p.at
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    cleft = ramp(0.060, 0.048, x) * ramp(0.395, 0.415, y) * ramp(0.830, 0.810, y) * ramp(0.030, 0.050, z)
    flesh = cleft * p.hue(24, 45) * ramp(0.030, 0.060, p.strength)
    p.light(2.0, flesh, about=0.50).dye(EMBER, 0.85, flesh, least=0.5)
    edge = cleft * (1.0 - flesh) * _lips(q, flesh * p.laid) * ramp(-0.1, 0.4, n[..., 2])
    p.L = p.L + 0.22 * edge * ramp(0.60, 0.30, p.L)
    p.dye(EDGE, 0.80, edge, least=0.5)


def _lips(q, flesh):
    """The narrow band along either side of the wet flesh, where the plates part on it (0..1): how wide it lies open is told height by height."""
    side, high = q[..., 0], q[..., 1]
    steps = np.linspace(0.41, 0.81, 41)
    out = np.zeros(side.shape, np.float32)
    for m in (1.0, -1.0):
        on = (flesh > 0.5) & (side * m > 0.0)
        near = [side[on & (np.abs(high - y) < 0.012)] * m for y in steps]
        rim = np.interp(high, steps, gaussian_filter1d([np.percentile(v, 96) if len(v) else 0.0 for v in near], 1.5))
        past = side * m - rim
        out = np.maximum(out, ramp(-0.002, 0.001, past) * ramp(0.0080, 0.0035, past))
    return out


def _tendril(p):
    """It came as a piece of its own, olive and gold under its plates, on a body that is blue-black all over: that underside is turned to the pod's own colour,
    and it is let up by a fifth, for a limb that strikes is to be seen; its gleams are left as they are. Its hooks are "horn", so that "the tip of each working limb" is "readable against the floor"."""
    hook = ramp(1.41, 1.53, p.at[0][..., 2])  # (it lies along its length, more than three times as long as it is high)
    p.dye((58, 65, 76), 0.88, p.hue(95, 70)).light(1.22, 1.0 - hook, about=0.60)
    p.evened(0.56, 0.90, hook, wide=0.12, most=3.2).dye(HORN, 0.85, hook, least=0.6)


MENDED = {'yeb': _pod, 'yeb_tendril': _tendril}
