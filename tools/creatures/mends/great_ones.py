"""
The Great Ones' pictures (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from scipy import ndimage

from wear_retouch import lab, ramp

GOLD = (150, 120, 74)  # her girdle's, and the sash's
DUSK = (112, 101, 121)  # what the cloth goes to at its hem: a violet at nightfall, with more grey in it than it seems to want (the moon adds blue, and a clear one came out lilac)
WAIST = -0.0023, 0.0290  # what the girdle goes about (x, z), and where its lower and its upper edge lie, by the bearing: on her left the gown's band is laid over it
GIRDLE = ((0, 60, 100, 180, 270, 360), (0.6435, 0.6415, 0.6405, 0.6390, 0.6420, 0.6435)), (
    (0, 30, 45, 54, 66, 78, 90, 110, 120, 132, 144, 155, 164, 200, 300, 360), (0.6745, 0.6735, 0.6690, 0.6675, 0.6640, 0.6600, 0.6575, 0.6580, 0.6595, 0.6625, 0.6665, 0.6710, 0.6740, 0.6740, 0.6750, 0.6745))
RINGS = (1, 0.071, 0.7145, 0.16), (-1, 0.078, 0.7205, 0.20)  # the ring on each arm: the side, how far out its inner end lies, how high it is there, and how it rises outward
THICK = 0.0245  # how high the roll is at the most, where the cloth runs out over it without a crease
STEP = 3  # degrees
MIDDLE = -0.0020, 0.0212  # what the gown hangs about (x, z), the body one high
CLOTH = (186, 178, 162), 0.66  # the gown's, and how light
HIDDEN, SHADED = (136, 122, 124), 0.58  # her legs under it: the gown's own colour between its waist and its hem, and how light that is
STONE, PALE = (176, 167, 150), 0.70  # her skin, and how light it is in the mean (0 black, 1 white)
HAIRLINE = ((0.746, 0.778, 0.810, 0.826, 0.842, 0.857, 0.873, 0.889, 0.905, 0.921, 0.937, 0.960),
            (-0.023, -0.005, 0.009, 0.015, 0.030, 0.044, 0.062, 0.078, 0.090, 0.100, 0.107, 0.117))  # heights on the head, it being one high, and how far ahead its hair begins there
NAPE = (0.835, 0.875), (0.70, 0.63)  # how light her neck is from its foot up to the jaw, that gown one high: the face throws its shade on it
CHEEK = ('great_ones_head', 45, (0.005, 0.062, 0.700, 0.775), 0)  # clean skin of hers: where it is seen, and how its grain lies
LINE, CORNER = 0.6762, 0.0372  # the line the lips are parted along (creatures/great_ones_mouth.py), the head one high, and how far to a side they end
IRIS, LOOKS = 0.0098, (0.0590, 0.8166)  # how wide an iris is, and where: how far to a side, and how high
BALL, DARK = (132, 124, 110), (30, 26, 23)  # an eye's ball and its iris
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
    neck = ramp(0.828, 0.838, y) * ramp(0.046, 0.040, np.abs(x))
    out = np.interp(y, (0.30, 0.36, 0.45, 0.52, 0.60, 0.682, 0.706, 0.741, 0.776, 0.812), (1.0, 0.130, 0.115, 0.098, 0.079, 0.062, 0.065, 0.068, 0.074, 0.079))
    out = out + np.where(x < 0.0, np.interp(y, (0.729, 0.758, 0.776, 0.800), (0.0, 0.005, 0.007, 0.009)), 0.0)  # (on her right the gown's shoulder comes further out)
    arm = ramp(-0.001, 0.001, np.abs(x) - out)
    breast = ramp(-0.001, 0.001, y - np.where(z > -0.005, 0.784 + 11.5 * x ** 2, 0.814 + 7.0 * x ** 2)) * ramp(0.056, 0.054, np.abs(x))
    return np.maximum(np.maximum(arm, breast) * ramp(0.060, 0.045, p.strength), neck)


def _gold(p):
    """Her girdle, and the two rings on her arms."""
    q, _ = p.at
    x, y, arm = q[..., 0], q[..., 1], _bare(p)
    bearing = np.degrees(np.arctan2(x - WAIST[0], q[..., 2] - WAIST[1])) % 360.0
    low, top = (np.interp(bearing, *edge) for edge in GIRDLE)
    girdle = ramp(-0.0008, 0.0008, y - low) * ramp(0.0008, -0.0008, y - top) * (np.abs(x) < 0.072) * (1.0 - arm)
    beside = np.abs(x) - np.interp(y, (0.700, 0.706, 0.741), (0.062, 0.065, 0.068)) - 0.0085 * (x < 0.0)  # (the gown's side is as high as the rings are)
    rings = [ramp(0.0062, 0.0050, np.abs(y - high - rise * (x * side - out))) * (x * side > 0.0) for side, out, high, rise in RINGS]
    return girdle, np.maximum(*rings) * ramp(0.0005, 0.0025, beside) * (np.abs(x) < 0.13)


def _great_one(p):
    """Her gown is "pale grey-white, going to a dusk violet at its hem", as the vapours are they dance in (docs/creature_models/great_ones.md): it came brown
    there with dust. Its border, "a faint dull gold", was gold before and grey behind: it is gold all round. Her arms and her breast are of the face's stone.
    And it was painted lit from her left and ahead: on her right and behind it hung in a brown shade, half as light, and by moon near black beside the white mantle. It is one
    cloth all round, each pleat as deep as it came. Her girdle and the rings on her arms are gold all round as well: behind they had come as brown as the cloth."""
    q, _ = p.at
    _, top = rim(q[p.laid], MIDDLE)
    border = ramp(0.0015, -0.0005, q[..., 1] - at_bearing(top, q[..., 0] - MIDDLE[0], q[..., 2] - MIDDLE[1]))
    girdle, rings = _gold(p)
    cloth = (1.0 - border) * (1.0 - _bare(p)) * ramp(0.085, 0.065, p.strength) * (1.0 - girdle)
    was = p.L.copy()
    p.evened(CLOTH[1], 0.75, cloth, wide=0.05, most=1.9).dye(CLOTH[0], 0.6, cloth * ramp(1.05, 1.35, p.L / np.maximum(was, 1e-3)))
    down = ramp(0.50, 0.02, q[..., 1]) * ramp(0.158, 0.146, np.abs(q[..., 0])) * (1.0 - border)
    p.dye(DUSK, 0.85, down).light(0.68, down)
    p.evened(0.52, 0.50, border, wide=0.03, most=1.5).dye(GOLD, 0.85, border)
    skin = _bare(p) * (1.0 - rings)
    p.evened(PALE, 0.55, skin, wide=0.02, most=1.5).dye(STONE, 0.55, skin)
    neck = skin * ramp(0.815, 0.835, q[..., 1]) * ramp(0.046, 0.040, np.abs(q[..., 0]))  # (it goes up to the other's jaw: one stone with that, and with the breast)
    p.evened(np.interp(q[..., 1], *NAPE), 0.85, neck, wide=0.016, most=1.8).dye(STONE, 0.6, neck)
    gold = np.maximum(girdle, rings)
    p.evened(0.57, 0.50, gold, wide=0.03, most=1.6).dye(GOLD, 0.75, gold)


def _great_mantle(p):
    """It goes to the gown's dusk at its torn ends. On her right shoulder one fold lies over another, and the edge between the lit one and the shaded came ragged on her:
    there alone the two are brought nearer one another."""
    q, _ = p.at
    bearing = np.degrees(np.arctan2(q[..., 0], q[..., 2])) % 360.0
    p.evened(0.82, 0.8, ramp(229.0, 235.0, bearing) * ramp(258.0, 252.0, bearing) * ramp(0.40, 0.55, q[..., 1]), wide=0.016, most=1.8)
    down = ramp(0.45, 0.04, q[..., 1])
    p.dye(DUSK, 0.85, down).light(0.64, down)


def _great_sash(p):
    """The sash's two hanging ends were cut from the mantle's cloth; they are of the girdle's dull gold, as light as that, and their folds as deep as its."""
    p.L = np.clip(0.57 + 1.35 * (p.L - np.median(p.L[p.laid])), 0.05, 1.0).astype(np.float32)
    p.dye(GOLD, 0.9)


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


def _eyes(p):
    """Her "long narrow eyes" came as two black slits. They are "dark and unlit" still: a ball of dull stone under the shade of its lid, a black iris that looks
    down from under it, and one small wet gleam, without which they were two holes. The lids are the generator's."""
    q, _ = p.at
    x, y = q[..., 0], q[..., 1]
    a, side = np.abs(x), np.sign(x)
    slit = ramp(0.33, 0.20, p.L) * (q[..., 2] > 0.07) * (a > 0.026) * (a < 0.094) * (np.abs(y - 0.815) < 0.017)
    ring = np.hypot(a - LOOKS[0], (y - LOOKS[1]) * 0.94)
    white, black = lab(np.array(BALL, np.float32)), lab(np.array(DARK, np.float32))
    iris = ramp(IRIS * 1.08, IRIS * 0.86, ring)
    shade = (0.42 + 0.58 * ramp(0.8255, 0.8120, y)) * (0.62 + 0.38 * ramp(0.088, 0.070, a) * ramp(0.030, 0.044, a))
    light = white[0] * shade * (1.0 - iris) + iris * (black[0] + 0.09 * ramp(IRIS * 0.35, IRIS * 0.85, ring) * ramp(0.821, 0.810, y))
    gleam = ramp(0.0026, 0.0012, np.hypot(a - LOOKS[0] + 0.0036 * side, y - LOOKS[1] - 0.0024))
    light = light + (0.93 - light) * gleam
    colour = (white[1:] + (black[1:] - white[1:]) * iris[..., None]) * (1.0 - gleam)[..., None]
    p.over(light.astype(np.float32), colour.astype(np.float32), slit)


def _great_head(p):
    """Its hair is "all but black"; it came grey behind. The skin is "pale grey like stone with a warm cast": the left half of the face came in a blue shade, half
    as light as the other, and the rest so white that by a lantern nothing of the face was left but its eyes. And it has "straight severe brows", which were
    carved and had no colour: "stern and terrible shone that face". Behind and under the jaw, where strands of its hair had hung and left their shade, it has the
    skin of its own cheek."""
    q, _ = p.at
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    skin = _face(q)
    behind = ramp(-0.060, -0.068, z) * (1.0 - skin) * (1.0 - (y > 0.70) * (x > 0.094) * (z > -0.100))  # (but for the ears: there the strands' gleams are hair too)
    hair = np.maximum(ramp(0.020, 0.013, p.strength) * ramp(0.68, 0.56, p.L) * (1.0 - skin), behind)
    p.light(0.52, hair, about=0.50)
    p.L = np.maximum(p.L, 0.13 * hair.astype(np.float32))  # (between the strands: no hole was blacker than the hair)
    skin = np.maximum(skin, 1.0 - hair) * ramp(0.24, 0.34, p.L)  # (not the slits of its eyes, nor its nostrils)
    came = p.L
    p.evened(PALE, 0.62, skin, wide=0.09, most=2.1).dye(STONE, 0.55, skin)
    ear = ramp(0.088, 0.094, x) * ramp(0.004, -0.004, z) * (1.0 - hair) * (y > 0.55) * ramp(0.30, 0.45, p.L)
    p.L = p.L + (0.90 * came - p.L) * ear  # (an ear and its long lobe stand in black hair, and were taken for a dark place)
    lobe = ramp(0.085, 0.090, x) * ramp(0.722, 0.708, y) * (y > 0.55) * ramp(-0.060, -0.054, z) * ramp(0.002, -0.006, z)
    p.L = p.L + (np.interp(came, (0.15, 0.50, 0.90), (0.62, 0.71, 0.82)).astype(np.float32) - p.L) * lobe
    p.dye(STONE, 0.8, lobe)  # (drawn in two thin strands, of which one was hair: they are one lobe now)
    crease = ramp(0.068, 0.076, x) * ramp(0.612, 0.626, y) * ramp(0.735, 0.715, y) * ramp(-0.034, -0.026, z) * ramp(0.034, 0.022, z)
    p.L = p.L + (np.maximum(np.interp(came, (0.10, 0.45), (0.50, 0.57)), p.L).astype(np.float32) - p.L) * crease
    p.dye(STONE, 0.8, crease)  # (behind the jaw, where strands hung before her throat)
    cheek = ramp(0.060, 0.075, x) * ramp(-0.030, -0.018, z) * ramp(0.085, 0.015, z) * ramp(0.62, 0.64, y) * ramp(0.87, 0.83, y) * (1.0 - hair) * ramp(0.24, 0.34, p.L)
    p.evened(0.67, 0.9, cheek, wide=0.03, most=1.7).dye(STONE, 0.6, cheek)  # (before the ears: its left one is the right one's likeness)
    under = ramp(0.640, 0.618, y) * (1.0 - hair) * ramp(0.24, 0.34, p.L) * ramp(0.078, 0.070, x)
    jaw = under * np.maximum(ramp(-0.35, -0.75, p.at[1][..., 1]), ramp(0.630, 0.606, y))
    p.evened(NAPE[1][1], 0.9, jaw, wide=0.02, most=1.7).dye(STONE, 0.6, jaw)  # (and under the jaw, where the neck begins that the gown came with)
    throat = ramp(0.030, 0.045, x) * ramp(0.088, 0.082, x) * ramp(0.665, 0.650, y) * ramp(0.560, 0.570, y) * ramp(-0.056, -0.046, z) * ramp(0.060, 0.045, z)
    hung = np.maximum(throat * ramp(0.60, 0.50, p.L), crease)
    light, colour = p.covered(hung > 0.0, CHEEK, np.array([0.0, -1.0, 0.0]), seed=3, wide=0.040, even=0.5)
    light = light * (np.interp(y, (0.57, 0.63, 0.70), (0.58, 0.61, 0.67)) / max(float(light[hung > 0.5].mean()), 1e-3)).astype(np.float32)
    p.over(light, colour, hung).dye(STONE, 0.6, hung)  # (the strands' shade was on all of it)
    _eyes(p)
    parted = ramp(0.0030, 0.0008, np.abs(y - LINE)) * ramp(CORNER + 0.004, CORNER - 0.004, x) * (z > 0.07)
    p.light(0.42, parted, about=0.9)
    brows = _brows(q)
    p.light(0.50, brows).dye((64, 56, 54), 0.6, brows)


def _great_legs(p):
    """Her feet are of the same stone as her hands: they came whiter. Above the bands the shade of the tunic's hem lay on her legs, nearly black: a knee that the
    gown's folds let through stood in it as a slit. There they are of the gown's own colour."""
    y = p.at[0][..., 1]
    under = ramp(0.236, 0.250, y) * ramp(0.345, 0.335, y)
    p.evened(PALE, 0.60, 1.0 - under, wide=0.06, most=1.5).dye(STONE, 0.55, 1.0 - under)
    p.evened(SHADED, 0.92, under, wide=0.014, most=6.0).dye(HIDDEN, 0.9, under)


MENDED = {'great_ones': _great_one, 'great_ones_head': _great_head, 'great_ones_legs': _great_legs, 'great_ones_mantle': _great_mantle, 'great_ones_sash': _great_sash}
COPIES = {'great_ones_sash': 'great_ones_mantle'}
