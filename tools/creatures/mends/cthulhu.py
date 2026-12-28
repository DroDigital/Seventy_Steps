"""
Cthulhu's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import lab, ramp, shown

EYES = (((0.0595, 0.7500, 0.2475), 0.0175), ((0.0440, 0.7310, 0.2700), 0.0135), ((0.0710, 0.7335, 0.2215), 0.0135))  # cthulhu_source.py, `EYES`: his left's
GREEN, BONE = (86, 112, 78), (206, 194, 152)
CLAWS = (  # his left's, the body one high: from its last knuckle to its tip, and at which share of the way the horn begins (cthulhu_source.py, `DIGITS`, `TOES`)
    ((0.248, 0.255, 0.200), (0.262, 0.170, 0.205), 0.24), ((0.338, 0.225, 0.236), (0.301, 0.108, 0.221), 0.18), ((0.386, 0.215, 0.192), (0.335, 0.090, 0.163), 0.18),
    ((0.417, 0.215, 0.129), (0.392, 0.125, 0.128), 0.18), ((0.400, 0.215, 0.094), (0.374, 0.150, 0.087), 0.24), ((0.112, 0.050, -0.085), (0.078, 0.008, -0.022), 0.40),
    ((0.160, 0.050, 0.010), (0.153, 0.008, 0.112), 0.40), ((0.225, 0.050, 0.005), (0.269, 0.008, 0.112), 0.40), ((0.272, 0.045, -0.030), (0.343, 0.008, 0.042), 0.40),
)


def _soft(p):
    """How far each place is of his belly or his face: pale there, but for being skin."""
    q, n = p.at
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    belly = ramp(0.22, 0.17, x) * ramp(0.71, 0.66, y) * ramp(0.30, 0.36, y) * ramp(-0.1, 0.2, n[..., 2])
    return np.maximum(belly, ramp(0.15, 0.12, x) * ramp(0.62, 0.66, y) * ramp(0.06, 0.12, z))


def greened(rgb):
    """What the repository's code painted as his hide (0..1), when that was grey still: as green as the picture has it now (creatures/cthulhu_wear.py)."""
    ok, green = lab(np.asarray(rgb) * 255.0), lab(np.array(GREEN, np.float32))
    k = np.clip(ok[..., :1] / green[0], 0.0, 1.35)
    ok[..., 1:] += 0.72 * (green[1:] * k - ok[..., 1:])
    return shown(ok) / 255.0


def _horn(p):
    """How far each place is of a claw."""
    q = p.at[0] * np.where(p.at[0][..., :1] < 0.0, [[[-1.0, 1.0, 1.0]]], 1.0)
    out = np.zeros(p.L.shape)
    for a, b, begins in CLAWS:
        way = np.subtract(b, a)
        t = (q - np.asarray(a)) @ way / (way @ way)
        far = np.linalg.norm(q - np.asarray(a) - np.clip(t, 0.0, 1.0)[..., None] * way, axis=-1)
        out = np.maximum(out, ramp(begins - 0.06, begins + 0.06, t) * ramp(0.046, 0.036, far))
    return out


def _cthulhu(p):
    """“the green, sticky spawn of the stars”, “its gelatinous green immensity” (The Call of Cthulhu): it came grey, and dull. What the sea has grown on him is
    none of his hide and is left as it came, olive moss and bone-pale barnacles (his sheet), these a little lighter: broken lights on the dark of him; and the
    “prodigious claws” are horn from root to tip."""
    eyes = [((side * x, y, z), r) for (x, y, z), r in EYES for side in (1.0, -1.0)]
    slits = np.max([p.ball(at, 2.6 * r, 0.3) for at, r in eyes], 0) * np.maximum(ramp(0.58, 0.68, p.L), ramp(0.055, 0.075, p.strength))
    moss = p.hue(95, 45) * ramp(0.027, 0.042, p.strength) * (1.0 - slits)
    crust = p.hue(85, 45) * ramp(0.45, 0.53, p.L) * ramp(0.016, 0.026, p.strength) * (1.0 - _soft(p)) * (1.0 - slits)
    horn = _horn(p)
    crust = crust * (1.0 - horn)
    p.dye(GREEN, 0.72, 1.0 - np.max([moss, crust, horn], 0))
    p.L = np.maximum(0.40 + (p.L - 0.385) * 1.42, 0.35 * p.L)
    p.light(1.20, crust, about=0.72).light(1.12, horn, about=0.72).dye(BONE, 0.5, np.maximum(crust, horn))
    # his six eyes are balls set in here: the slits that were painted for them go out, and it is darker and wet close about each
    p.ab = p.ab * (1.0 - 0.7 * slits)[..., None]
    p.L = p.L + (np.minimum(p.L, 0.26) - p.L) * slits
    about = np.max([p.ball(at, 1.5 * r, 0.6) for at, r in eyes], 0)
    p.L = p.L * (1.0 - 0.55 * about)


MENDED = {'cthulhu': _cthulhu}
