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
TALONS = (((-0.634, 0.08, -0.198), (0.055, 0.105, 0.055)), ((-0.687, 0.30, 0.05), (0.068, 0.100, 0.048)),  # each one's middle, and how far it reaches from there
          ((-0.510, 0.11, 0.317), (0.085, 0.095, 0.055)), ((-0.715, 0.337, -0.109), (0.098, 0.066, 0.048)))
TILT = (-0.35, 0.30, 0.20, 0.10, -0.24, 0.16, -0.10)  # how the land lies in each plate of the box, and how high: no two alike
HIGH = (0.38, -0.22, 0.0, 0.0, 0.12, 0.10, 0.35)
MIDDLE, AHEAD = (0.0019, 0.9138, 0.021), (0.010, 0.413, 0.911)  # of its face as generated, looking up: where it is, and the way it looks
HOLE = (-0.0020, -0.0040)  # the orifice's own middle on it: to its left, and up
COMB = (64, 50, 66)  # the comb's own purple, and duller: where it is light the game gives it back twice as strong
HIDE, CREASE = (168, 166, 164), (178, 150, 148)  # its pale grey, and what lies in the folds of it
FLESH, RIM, LIP, THROAT = (190, 164, 165), (124, 98, 122), (72, 52, 66), (26, 17, 26)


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


def _face(p):
    """“a disc-like, apparently eyeless, cilia-fringed head bearing a purple central orifice”: the orifice came an even violet to its very floor, and in the game
    lay on the disc like the iris of an eye. It is a throat now: wet dark purple at the lip, black down in it. And the disc came as pale as porcelain, and
    burnt white by a lantern: flesh, pinker and duller than the hide, its rim a dull purple; its folds are a little deeper and its wet gleams are as they came.
    And the foot of the “curious purple comb” is the comb's purple, not ink blue;
    with it goes the blue there was in the hide, which is “pale-grey” (its light is not touched).
    The hide itself was lavender: it is “pale-grey”, a little pink where it creases, every fold and wet gleam of it as they came."""
    q, n = p.at
    ahead = np.array(AHEAD, np.float32) / np.linalg.norm(AHEAD)
    up = np.cross(ahead, [1.0, 0.0, 0.0])
    off = q - np.array(MIDDLE, np.float32)
    high, left, above = off @ ahead, off[..., 0] - HOLE[0], off @ up - HOLE[1]
    far = np.hypot(left, above)
    disc = ramp(-0.060, -0.030, high) * ramp(0.125, 0.115, far) * ramp(-0.45, 0.0, n @ ahead)
    throat = ramp(0.041, 0.033, far) * ramp(-0.13, -0.12, high)
    round_ = np.arctan2(above, left)
    ragged = far + 0.0045 * np.sin(9.0 * round_ + 1.7 * np.sin(2.0 * round_)) + 0.0030 * np.sin(17.0 * round_ + 2.0)  # (it runs out in the folds: an even ring is an iris)
    lip = np.maximum(disc, throat) * np.maximum(ramp(0.050, 0.030, ragged), ramp(0.036, 0.031, far))
    came = p.L.copy()
    gleam = ramp(0.88, 0.96, came)
    p.evened(0.66, 0.5, disc, wide=0.07)  # (it was painted lit from one side: that side was the white one)
    p.light(0.84, disc * (1.0 - 0.55 * gleam) * (1.0 - 0.15 * ramp(0.06, 0.09, far)))
    crease = ramp(0.80, 0.55, came) * disc
    p.light(0.82, crease)
    p.dye(FLESH, 0.85, disc)
    rim = disc * ramp(0.080, 0.098, far)
    p.light(0.74, rim * (1.0 - 0.5 * gleam)).dye(RIM, 0.9, rim)
    p.light(0.43, lip * (1.0 - 0.6 * ramp(0.86, 0.95, came) * (1.0 - throat))).dye(LIP, 0.95, lip, least=0.6)
    hide = (1.0 - np.maximum(disc, throat)) * (1.0 - ramp(0.030, 0.046, p.strength)) * p.hue(288, 70)  # (the comb's foot and the red spikes' roots are of a stronger colour)
    p.dye(HIDE, 0.88, hide).dye(CREASE, 0.75, hide * ramp(0.52, 0.36, p.L))
    foot = ramp(0.024, 0.040, p.strength) * p.hue(288, 40) * ramp(0.13, 0.15, np.linalg.norm(off, axis=-1))
    p.dye(COMB, 0.9, foot)
    deep = throat * ramp(0.006, -0.030, high)
    p.L = p.L + (0.34 + 0.5 * (p.L - 0.34) - p.L) * throat * (1.0 - deep)
    p.L = p.L + (0.09 + 0.10 * came - p.L) * deep
    p.dye(THROAT, 0.9, deep, least=0.5)


def _arm(p):
    """Its fore legs, held as arms: the generator carved them of bone, with deep black hollows between the joints. A worm's limb has none, and on its slighter
    joints they lay as black splinters: they are the limb's own shade now. The talons are black, as they came. And they were bone white on a grey worm, as if
    another beast had lent them: they are of the hide's own pale grey, a tenth less light."""
    talon = np.maximum.reduce([p.ball(at, wide, 0.25) for at, wide in TALONS])
    hollow = (1.0 - talon) * ramp(0.60, 0.34, p.L)
    p.L = p.L + 0.70 * (0.54 - p.L) * hollow
    p.dye(HIDE, 0.9, 1.0 - talon).light(0.90, 1.0 - talon)


MENDED = {'yekubian': _face, 'yekubian_box': _box, 'yekubian_arm': _arm}
