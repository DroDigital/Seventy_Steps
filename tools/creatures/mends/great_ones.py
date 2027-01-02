"""
The Great Ones' pictures (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from scipy import ndimage

from wear_retouch import ramp

GOLD = (150, 120, 74)  # her girdle's, and the sash's
THICK = 0.0245  # how high the roll is at the most, where the cloth runs out over it without a crease
STEP = 3  # degrees
MIDDLE = -0.0020, 0.0212  # what the gown hangs about (x, z), the body one high
STONE, PALE = (176, 167, 150), 0.70  # her skin, and how light it is in the mean (0 black, 1 white)
HAIRLINE = ((0.746, 0.778, 0.810, 0.826, 0.842, 0.857, 0.873, 0.889, 0.905, 0.921, 0.937, 0.960),
            (-0.023, -0.005, 0.009, 0.015, 0.030, 0.044, 0.062, 0.078, 0.090, 0.100, 0.107, 0.117))  # heights on the head, it being one high, and how far ahead its hair begins there
BROW = (0.014, 0.032, 0.052, 0.073, 0.092, 0.103), (0.835, 0.844, 0.850, 0.852, 0.847, 0.839)  # how far to a side, and how high the brow is there


def rim(points, middle):
    """The roll the gown ends in, as the generator made it: for each bearing about `middle` (x, z), in steps of `STEP` degrees round from ahead to its left, the height
    of its lower edge and of the crease over it. `points`: the gown's, its body one high."""
    q = np.asarray(points, float)
    q = q[(q[:, 1] < 0.09) & (q[:, 1] > 0.004)]
    x, z = q[:, 0] - middle[0], q[:, 2] - middle[1]
    turn, rows = np.floor(np.degrees(np.arctan2(x, z)) % 360.0 / STEP).astype(int), np.floor(q[:, 1] / 0.002).astype(int)
    out = np.zeros((45, 360 // STEP))
    np.maximum.at(out, (rows, turn), np.hypot(x, z))
    out = ndimage.maximum_filter1d(out, 3, axis=0)  # (a row that no point fell in)
    low, top = np.zeros(out.shape[1]), np.zeros(out.shape[1])
    for k, far in enumerate(out.T):
        most = 10 + int(np.argmax(far[10:]))  # (a toe reaches as far as the gown in places: under it)
        i = j = most
        while i > 0 and far[i - 1] > far[most] - 0.008:
            i -= 1
        while j < 44 and far[j + 1] > far[most] - 0.009:
            j += 1
        low[k], top[k] = i * 0.002, min((j + 1) * 0.002, i * 0.002 + THICK)
    return tuple(ndimage.gaussian_filter1d(ndimage.median_filter(v, 7, mode='wrap'), 1.5, mode='wrap') for v in (low, top))


def at_bearing(of, x, z):
    """What `rim` says at the bearing of a place from the gown's middle."""
    turn = np.degrees(np.arctan2(x, z)) % 360.0 / STEP - 0.5
    return np.interp(turn, np.arange(-1, len(of) + 1), np.concatenate([of[-1:], of, of[:1]]))


def _bare(p):
    """The gowned dancer's arms, and her breast over the gown's neck; not the gold rings on them."""
    q, _ = p.at
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    out = np.interp(y, (0.30, 0.36, 0.45, 0.52, 0.60, 0.682, 0.706, 0.741, 0.776, 0.812), (1.0, 0.130, 0.115, 0.098, 0.079, 0.062, 0.065, 0.068, 0.074, 0.079))
    out = out + np.where(x < 0.0, np.interp(y, (0.729, 0.758, 0.776, 0.800), (0.0, 0.005, 0.007, 0.009)), 0.0)  # (on her right the gown's shoulder comes further out)
    arm = ramp(-0.001, 0.001, np.abs(x) - out)
    breast = ramp(-0.001, 0.001, y - np.where(z > -0.005, 0.784 + 11.5 * x ** 2, 0.812)) * ramp(0.056, 0.054, np.abs(x))
    return np.maximum(arm, breast) * ramp(0.060, 0.045, p.strength)


def _great_one(p):
    """Her gown is "pale grey-white, going to a dusk violet at its hem", as the vapours are they dance in (docs/creature_models/great_ones.md): it came brown
    there with dust. Its border, "a faint dull gold", was gold before and grey behind: it is gold all round. Her arms and her breast are of the face's stone."""
    q, _ = p.at
    _, top = rim(q[p.laid], MIDDLE)
    border = ramp(0.0015, -0.0005, q[..., 1] - at_bearing(top, q[..., 0] - MIDDLE[0], q[..., 2] - MIDDLE[1]))
    down = ramp(0.50, 0.02, q[..., 1]) * ramp(0.158, 0.146, np.abs(q[..., 0])) * (1.0 - border)
    p.dye((112, 100, 136), 0.80, down).light(0.90, down)
    p.evened(0.52, 0.50, border, wide=0.03, most=1.5).dye(GOLD, 0.85, border)
    skin = _bare(p)
    p.evened(PALE, 0.55, skin, wide=0.02, most=1.5).dye(STONE, 0.55, skin)


def _great_mantle(p):
    q, _ = p.at
    down = ramp(0.45, 0.04, q[..., 1])
    p.dye((112, 100, 136), 0.80, down).light(0.85, down)


def _great_sash(p):
    """The sash's two hanging ends were cut from the mantle's cloth; they are of the girdle's dull gold."""
    p.dye(GOLD, 1.0).light(0.74)


def _face(q):
    """How much each place of the head is surely of its skin: ahead of the hairline, of the jaw under it, or of the long neck between the falls of hair."""
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    neck = ramp(0.078, 0.070, np.abs(x)) * ramp(-0.112, -0.104, z)
    return np.where(y > HAIRLINE[0][0], ramp(-0.002, 0.004, z - np.interp(y, *HAIRLINE)), np.maximum(neck, ramp(-0.022, -0.016, z)))


def _brows(q):
    """Two straight brows, over the ridges carved for them."""
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    line, half = np.interp(x, BROW[0], BROW[1]), np.interp(x, (0.014, 0.024, 0.063, 0.101), (0.0017, 0.0036, 0.0035, 0.0013))
    return ramp(half + 0.0021, half - 0.0008, np.abs(y - line)) * ramp(0.013, 0.017, x) * ramp(0.097, 0.086, x) * (z > 0.076)


def _great_head(p):
    """Its hair is "all but black"; it came grey behind. The skin is "pale grey like stone with a warm cast": the left half of the face came in a blue shade, half
    as light as the other, and the rest so white that by a lantern nothing of the face was left but its eyes. And it has "straight severe brows", which were
    carved and had no colour: "stern and terrible shone that face"."""
    q, _ = p.at
    skin = _face(q)
    hair = ramp(0.020, 0.013, p.strength) * ramp(0.68, 0.56, p.L) * (1.0 - skin)
    p.light(0.52, hair, about=0.50)
    skin = np.maximum(skin, 1.0 - hair) * ramp(0.24, 0.34, p.L)  # (not the slits of its eyes, nor its nostrils)
    p.evened(PALE, 0.62, skin, wide=0.09, most=2.1).dye(STONE, 0.55, skin)
    brows = _brows(q)
    p.light(0.50, brows).dye((64, 56, 54), 0.6, brows)


def _great_legs(p):
    """Her feet are of the same stone as her hands: they came whiter."""
    p.evened(PALE, 0.60, 1.0, wide=0.06, most=1.5).dye(STONE, 0.55)


MENDED = {'great_ones': _great_one, 'great_ones_head': _great_head, 'great_ones_legs': _great_legs, 'great_ones_mantle': _great_mantle, 'great_ones_sash': _great_sash}
COPIES = {'great_ones_sash': 'great_ones_mantle'}
