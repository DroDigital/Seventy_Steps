"""
The pictures of the worm of Yekub and of what it carries (tools/creatures/wear_retouch.py; The Challenge from Beyond).
"""

from __future__ import annotations

import numpy as np

from paint import _value_noise
from wear_retouch import lab, ramp

NIGHT, CLOUD, LAND, STEEL = (44, 56, 78), (196, 208, 220), (14, 17, 24), (126, 138, 152)  # what stands in the metal: a sky, what drifts in it, the dark under it
PLATE = np.array([0.0, 0.26, 0.965], np.float32)  # the way the bright plate looks, the upper one ahead
FACES = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1], [0.0, -0.05, 1.0], PLATE], np.float32)
IVORY = (196, 190, 178)
TALONS = (((-0.634, 0.08, -0.198), (0.055, 0.105, 0.055)), ((-0.687, 0.30, 0.05), (0.068, 0.100, 0.048)),  # each one's middle, and how far it reaches from there
          ((-0.510, 0.11, 0.317), (0.085, 0.095, 0.055)), ((-0.715, 0.337, -0.109), (0.098, 0.066, 0.048)))
TILT = (-0.35, 0.30, 0.20, 0.10, -0.24, 0.16, -0.10)  # how the land lies in each plate of the box, and how high: no two alike
HIGH = (0.38, -0.22, 0.0, 0.0, 0.12, 0.10, 0.35)


def _box(p):
    """“a metal box of bizarre proportions and glassy, mirror-like surfaces”: it came a flat grey, as card is, but for the one bright plate. A mirror has no
    colour of its own, it has what stands before it: in each plate a night sky, torn cloud over dark land, no two alike, and the hard slanting lights that
    glass has. The seams and the lit edges are the generator's, and so is the brightest plate, a little less burnt."""
    q, n = p.at
    came = p.L.copy()
    which = np.argmax(n @ (FACES / np.linalg.norm(FACES, axis=1, keepdims=True)).T + np.where(np.arange(7) == 6, 0.002, 0.0) - 0.4 * ((np.arange(7) == 6) & (q[..., 1:2] < 0.62)), -1)
    night, cloud, land, steel = (lab(np.array(c, np.float32)) for c in (NIGHT, CLOUD, LAND, STEEL))
    broad, fine = _value_noise(q * 3.2, 21) - 0.5, _value_noise(q * 11.0, 23) - 0.5
    out = np.zeros((*p.L.shape, 3), np.float32)
    for k, m in enumerate(FACES):
        on = which == k
        m = m / np.linalg.norm(m)
        x = np.cross([0.0, 1.0, 0.0] if abs(m[1]) < 0.85 else [0.0, 0.0, 1.0], m)
        x = x / np.linalg.norm(x)
        y = np.cross(m, x)
        u, v = q[on] @ x, q[on] @ y
        (a, b), (c, d) = np.percentile(u, (1, 99)), np.percentile(v, (1, 99))
        u, v = 2.0 * (u - a) / (b - a) - 1.0, 2.0 * (v - c) / (d - c) - 1.0
        far = _value_noise(np.stack([1.1 * u + 5.0 * k, 4.6 * v, 0.0 * u], 1).astype(np.float32), 29) - 0.5  # (a cloud is long and lies level)
        tall = v + TILT[k] * u + 0.50 * broad[on] + 0.10 * fine[on] + HIGH[k]
        sky = night + (cloud - night) * (0.95 * ramp(0.95, -0.22, tall) ** 1.6)[..., None]
        torn = ramp(0.06, 0.30, far) * ramp(-0.1, 0.4, tall)
        sky = sky + (cloud - sky) * (0.55 * torn)[..., None]
        ground = land + (steel - land) * (0.55 * ramp(-0.55, -1.15, tall))[..., None]
        sky = ground + (sky - ground) * ramp(-0.30, -0.26, tall)[..., None]
        slant = u * np.cos(0.7 + 0.13 * k) + v * np.sin(0.7 + 0.13 * k)
        glass = np.maximum(ramp(0.30, 0.33, slant) * ramp(0.62, 0.55, slant), 0.7 * ramp(0.70, 0.72, slant) * ramp(0.80, 0.77, slant))
        sky = sky + (cloud - sky) * (0.34 * glass)[..., None]
        out[on] = sky
    plate = (which == 6) * ramp(0.60, 0.64, q[..., 1])
    was = p.evened(0.60, 1.0, wide=0.10, most=6.0).L / 0.60  # the lit edges and the seams: what is finer than a plate
    edge = np.clip(was, 0.25, 1.5)
    p.L = np.clip(out[..., 0] * edge, 0.0, 1.0)
    p.ab = out[..., 1:].copy()
    bright = np.clip(0.90 * came, 0.0, 0.97) - 0.20 * ramp(0.62, 0.20, out[..., 0])
    p.L = p.L + (np.maximum(bright, 0.42) * np.clip(edge, 0.25, 1.1) - p.L) * plate


def _arm(p):
    """Its fore legs, held as arms: the generator carved them of bone, with deep black hollows between the joints. A worm's limb has none, and on its slighter
    joints they lay as black splinters: they are the bone's own shade now. The talons are black, as they came."""
    talon = np.maximum.reduce([p.ball(at, wide, 0.25) for at, wide in TALONS])
    hollow = (1.0 - talon) * ramp(0.60, 0.34, p.L)
    p.L = p.L + 0.70 * (0.54 - p.L) * hollow
    p.dye(IVORY, 0.7, hollow)


MENDED = {'yekubian_box': _box, 'yekubian_arm': _arm}
