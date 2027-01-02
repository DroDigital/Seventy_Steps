"""
Cthulhu's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import lab, ramp, shown

EYES = (((0.0595, 0.7500, 0.2475), 0.0175), ((0.0440, 0.7310, 0.2700), 0.0135), ((0.0710, 0.7335, 0.2215), 0.0135))  # cthulhu_source.py, `EYES`: his left's
GREEN, BONE = (86, 112, 78), (206, 194, 152)
PALE, OLIVE = (126, 156, 106), (112, 106, 50)  # his belly and his face, the paler of the generator's two tones; the moss
CLAWS = (  # his left's, the body one high: from its last knuckle to its tip, and at what share of it the horn begins (cthulhu_source.py, `DIGITS`, `TOES`)
    ((0.248, 0.255, 0.200), (0.262, 0.170, 0.205), 0.24),
    ((0.338, 0.225, 0.236), (0.301, 0.108, 0.221), 0.18),
    ((0.386, 0.215, 0.192), (0.335, 0.090, 0.163), 0.18),
    ((0.417, 0.215, 0.129), (0.392, 0.125, 0.128), 0.18),
    ((0.400, 0.215, 0.094), (0.374, 0.150, 0.087), 0.24),
    ((0.112, 0.050, -0.085), (0.078, 0.008, -0.022), 0.40),
    ((0.160, 0.050, 0.010), (0.153, 0.008, 0.112), 0.40),
    ((0.225, 0.050, 0.005), (0.269, 0.008, 0.112), 0.40),
    ((0.272, 0.045, -0.030), (0.343, 0.008, 0.042), 0.40),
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
    ok[..., 1:] += 0.60 * (green[1:] * k - ok[..., 1:])  # (that grey was warm: so much makes the same of it as the picture has beside it)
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
    """“the green, sticky spawn of the stars”, “its gelatinous green immensity” (The Call of Cthulhu): it came grey, and dull. The generator's two tones stay
    two, a paler green on belly and face and a darker on the hide, and the broken lights on them are let up. What the sea has grown on him is none of his hide:
    olive moss on shoulders and forearms and bone-pale barnacles (his sheet), these a little lighter: broken lights on the dark of him; and the “prodigious
    claws” are horn from root to tip."""
    eyes = [((side * x, y, z), r) for (x, y, z), r in EYES for side in (1.0, -1.0)]
    slits = np.max([p.ball(at, 2.6 * r, 0.3) for at, r in eyes], 0) * np.maximum(ramp(0.52, 0.60, p.L), ramp(0.030, 0.045, p.strength))
    slits = np.maximum(slits, ramp(0.05, 0.35, gaussian_filter(slits, 6)))  # (no rag of them left at the rim)
    soft = _soft(p) * ramp(0.36, 0.46, gaussian_filter(p.L, 25)) * (1.0 - slits)  # (his thighs and the back of his head are hide)
    moss = p.hue(95, 45) * ramp(0.022, 0.038, p.strength) * (1.0 - slits) * (1.0 - soft)
    crust = p.hue(85, 45) * ramp(0.45, 0.53, p.L) * ramp(0.016, 0.026, p.strength) * (1.0 - soft) * (1.0 - slits)
    horn = _horn(p)
    crust = crust * (1.0 - horn)
    grown = ramp(0.10, 0.45, gaussian_filter(np.maximum(crust, moss), 11)) * (1.0 - soft) * (1.0 - horn)  # (the moss grows between the barnacles)
    p.dye(GREEN, 0.72, 1.0 - np.max([soft, 0.7 * grown, moss, crust, horn], 0)).dye(PALE, 0.72, soft)
    p.dye(OLIVE, 0.62, np.maximum(0.8 * grown, moss) * (1.0 - crust), least=0.5)
    p.L = np.maximum(0.40 + (p.L - 0.385) * 1.50, 0.35 * p.L)
    broken = np.clip(p.L - gaussian_filter(p.L, 45), -0.12, 0.16) * (1.0 - horn)
    p.L = p.L + broken * np.where(broken > 0.0, 0.75, 0.35)
    p.light(1.08, soft, about=0.66).light(1.14, moss, about=0.62).light(1.20, crust, about=0.72).light(1.12, horn, about=0.72)
    p.dye(BONE, 0.5, np.maximum(crust, horn))
    # his six eyes are balls set in here: the slits that were painted for them go out, and it is darker and wet close about each
    p.L = p.L + (np.minimum(p.L, 0.32) - p.L) * slits
    p.dye(GREEN, 1.0, slits)
    about = np.max([p.ball(at, 1.6 * r, 0.8) for at, r in eyes], 0)
    p.L = p.L * (1.0 - 0.45 * about)


MENDED = {'cthulhu': _cthulhu}
