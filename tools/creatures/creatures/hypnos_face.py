"""
Hypnos's face, hair and flowers as they change (docs/creature_models/hypnos.md), each a shape of his skin (morphs.py) made in the head's own
units (hypnos_body: 0 at the neck's cut, 1 at the top of the locks), from measures of the head as Tripo made it:

    hollow   the hunted man: his cheeks, his temples and what lies under his eyes sunk ("deep lines in the face, wan and hollow-cheeked")
    lids     the upper lids let down over the great black eyes: at one they are shut, at rest in his sleeper's phase they stand half way
    wide     the eyes start open past their own opening ("wildly luminous black eyes")
    whiten   the locks and the beard drawn in and thinned, while the page behind them turns white (`TURN`): "the thinning hair and beard"
    fear     the fixed smile gone: the mouth's corners in and down, the upper lip off the lower
    round    the lips brought forward and together, for his speech
    brow     the brows drawn up and together in the middle
    furl     the poppies closed
    breath   the coat's breast lifted by a breath

An eye's opening is held by two curves (LOWER, UPPER: heights by how far across), its ball by a square fit (BALL). A lid is no row of
points, the edge between lid and ball runs through triangles: so a lid's fall is a stretching of the whole socket, evenly, up to the brow.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import hypnos_body as made
import hypnos_crown as crown
import hypnos_hair as hair
import hypnos_mouth

smooth = made.smooth

ACROSS = (0.075, 0.0875, 0.1, 0.1125, 0.125, 0.1375, 0.15, 0.1625, 0.175, 0.1875)
LOWER = (0.540, 0.538, 0.536, 0.533, 0.529, 0.5287, 0.529, 0.531, 0.535, 0.545)  # the lower lid's edge
UPPER = (0.5556, 0.573, 0.582, 0.587, 0.590, 0.590, 0.589, 0.586, 0.580, 0.571)  # the upper's
BALL = (0.30244, -0.09273, 0.01922, -9.48096, -7.49203, -0.26011)  # the ball's face about (0.135, 0.56): 1, x, y, xx, yy, xy
ABOVE, BELOW = 0.628, 0.500  # the socket's bounds: the bone of the brow, the top of the cheek
SHUT = 0.10  # what is left of the opening when the lids are down
THICK = 0.0065  # how far a lid stands over the ball
MOUTH = hypnos_mouth.LINE
CORNER = hypnos_mouth.CORNER
_KEPT = {}


def _ball(x, y):
    a, b = x - 0.135, y - 0.56
    return BALL[0] + BALL[1] * a + BALL[2] * b + BALL[3] * a * a + BALL[4] * b * b + BALL[5] * a * b


def _front(x, y):
    """How far ahead the face's foremost skin stands at (x across, y up), read off the drawn head: a lid's front, not the ball under it."""
    from scipy import ndimage
    if 'front' not in _KEPT:
        P, _ = made.head_dense()
        u = made._own(P)
        m = (u[:, 2] > 0.18) & (np.abs(u[:, 0]) < 0.24) & (u[:, 1] > 0.46) & (u[:, 1] < 0.70)
        u = u[m]
        table = np.full((49, 49), -1.0)
        i, j = np.round(np.abs(u[:, 0]) / 0.005).astype(int), np.round((u[:, 1] - 0.46) / 0.005).astype(int)
        np.maximum.at(table, (i, j), u[:, 2])
        gaps = table < 0
        near = ndimage.distance_transform_edt(gaps, return_distances=False, return_indices=True)
        _KEPT['front'] = ndimage.gaussian_filter(table[tuple(near)], 0.6)
    return ndimage.map_coordinates(_KEPT['front'], [x / 0.005, (y - 0.46) / 0.005], order=1, mode='nearest')


def _mine(bones, w, names):
    """How much of each point is held by bones whose name begins with one of `names`."""
    held = np.zeros(np.asarray(bones).shape)
    for n in names:
        held = np.maximum(held, np.char.startswith(np.asarray(bones, str), n))
    return (held * np.asarray(w)).sum(1)


def _face(p, bones, w):
    """The head's units of each point, and how much of it is his face (not the coat, the hands or a poppy)."""
    u = made._own(np.asarray(p, float))
    own = _mine(bones, w, ('head', 'jaw', 'neck', 'lock', 'beard')) * (np.asarray(p)[:, 1] > 1.66)
    return u, own


def _bump(u, x, y, sx, sy):
    """A smooth swelling about (+-x, y), sx wide and sy high."""
    return np.exp(-((np.abs(u[:, 0]) - x) / sx) ** 2 - ((u[:, 1] - y) / sy) ** 2)


def _socket(u):
    """Where the lids move anything: the opening and all about it to the brow's bone, let go at its corners."""
    a = np.abs(u[:, 0])
    return smooth(0.062, 0.084, a) * smooth(0.206, 0.186, a) * (u[:, 2] > 0.2) * (u[:, 1] > BELOW) * (u[:, 1] < ABOVE)


def _lidded(u, low, high):
    """The socket's points moved so that the opening's edges stand at `low` and `high` (functions of the edges as they are):
    their new heights and how far ahead they stand."""
    a, y = np.abs(u[:, 0]), u[:, 1]
    yl, yu = np.interp(a, ACROSS, LOWER), np.interp(a, ACROSS, UPPER)
    to_l, to_u = low(yl, yu), high(yl, yu)
    above = to_u + (y - yu) * (ABOVE - to_u) / (ABOVE - yu)
    between = to_l + (y - yl) * (to_u - to_l) / (yu - yl)
    under = BELOW + (y - BELOW) * (to_l - BELOW) / (yl - BELOW)
    new = np.where(y > yu, above, np.where(y > yl, between, under))
    lid = np.maximum(smooth(yu - 0.004, yu + 0.006, y), smooth(yl + 0.002, yl - 0.006, y))  # (0 the ball, 1 the skin about it)
    over = _ball(a, new)
    kept = _front(a, new) + np.minimum(u[:, 2] - _front(a, y), 0.0)
    rejoin = np.maximum(smooth(yu - 0.002, yu + 0.02, new), smooth(yl + 0.002, yl - 0.012, new))
    skin = np.maximum(over + THICK, kept) * rejoin + (over + THICK) * (1.0 - rejoin)
    return new, over + (skin - over) * lid


def lids(p, n, bones, w):
    u, own = _face(p, bones, w)
    y, z = _lidded(u, lambda yl, yu: yl + 0.003, lambda yl, yu: yl + 0.003 + SHUT * (yu - yl))
    k = own * _socket(u)
    return made.SIZE * np.stack([np.zeros(len(u)), (y - u[:, 1]) * k, (z - u[:, 2]) * k], 1)


def wide(p, n, bones, w):
    u, own = _face(p, bones, w)
    y, z = _lidded(u, lambda yl, yu: yl - 0.008, lambda yl, yu: yu + 0.013)
    k = own * _socket(u)
    return made.SIZE * np.stack([np.zeros(len(u)), (y - u[:, 1]) * k, (z - u[:, 2]) * k], 1)


def hollow(p, n, bones, w):
    u, own = _face(p, bones, w)
    ahead = smooth(0.02, 0.12, u[:, 2])
    deep = 0.031 * _bump(u, 0.168, 0.375, 0.045, 0.070) + 0.012 * _bump(u, 0.215, 0.655, 0.040, 0.055)
    deep += 0.011 * _bump(u, 0.125, 0.497, 0.050, 0.020)
    into = -np.stack([u[:, 0], np.zeros(len(u)), u[:, 2] + 0.05], 1)
    into /= np.maximum(np.linalg.norm(into, axis=1, keepdims=True), 1e-9)
    return made.SIZE * into * (deep * ahead * own)[:, None]


def whiten(p, n, bones, w):
    p = np.asarray(p, float)
    q = p - hair.MIDDLE
    r = np.maximum(np.linalg.norm(q, axis=1), 1e-9)
    d = q / r[:, None]
    off = np.maximum(r - hair.scalp(d), 0.0)
    locks = _mine(bones, w, ('lock',))
    out = -d * (np.minimum(0.24 * off, 0.016) * smooth(0.05, 0.6, locks))[:, None]
    chin = _mine(bones, w, ('beard',))
    root = np.array(hair.BEARD[0])
    return out + (root - p) * np.array([0.22, 0.30, 0.16]) * chin[:, None]


def fear(p, n, bones, w):
    u, own = _face(p, bones, w)
    ahead = smooth(0.22, 0.29, u[:, 2]) * own
    side = np.sign(u[:, 0])
    corner = _bump(u, CORNER, MOUTH, 0.034, 0.034) * ahead
    upper = _bump(u, 0.0, MOUTH + 0.022, 0.060, 0.016) * ahead * (u[:, 1] > MOUTH)
    lower = _bump(u, 0.0, MOUTH - 0.024, 0.060, 0.020) * ahead * (u[:, 1] <= MOUTH)
    cheek = _bump(u, 0.125, 0.35, 0.035, 0.035) * ahead
    x = side * (-0.010 * corner)
    y = -0.017 * corner + 0.0075 * upper - 0.0045 * lower - 0.006 * cheek
    return made.SIZE * np.stack([x, y, -0.004 * corner - 0.003 * upper], 1)


def round_(p, n, bones, w):
    u, own = _face(p, bones, w)
    g = _bump(u, 0.0, MOUTH, 0.105, 0.045) * smooth(0.22, 0.29, u[:, 2]) * own
    return made.SIZE * np.stack([-0.30 * u[:, 0] * g, 0.06 * (u[:, 1] - MOUTH) * g, 0.020 * g], 1)


def brow(p, n, bones, w):
    u, own = _face(p, bones, w)
    ahead = smooth(0.2, 0.27, u[:, 2]) * own
    inner, outer = _bump(u, 0.045, 0.632, 0.045, 0.030) * ahead, _bump(u, 0.165, 0.628, 0.040, 0.026) * ahead
    x = -np.sign(u[:, 0]) * 0.006 * inner
    return made.SIZE * np.stack([x, 0.017 * inner - 0.004 * outer, 0.004 * inner], 1)


def furl(p, n, bones, w):
    p = np.asarray(p, float)
    out = np.zeros(p.shape)
    first = np.asarray(bones)[np.arange(len(p)), np.asarray(w).argmax(1)]
    for i, name in enumerate(crown.BONES):
        m = first == name
        if m.any():
            worn = crown.placed(i)
            out[m] = (crown.placed(i, 1.0) - worn)[cKDTree(worn).query(p[m])[1]]
    return out


def breath(p, n, bones, w):
    p = np.asarray(p, float)
    trunk = _mine(bones, w, ('chest', 'spine', 'clav'))
    up = np.exp(-((p[:, 1] - 1.42) / 0.105) ** 2)
    ahead = smooth(-0.03, 0.06, p[:, 2])
    k = trunk * up * ahead
    return np.stack([0.022 * p[:, 0] * k, 0.0022 * k, 0.0075 * k], 1)


MORPHS = {'hollow': hollow, 'lids': lids, 'wide': wide, 'whiten': whiten, 'fear': fear, 'round': round_, 'brow': brow, 'furl': furl, 'breath': breath}
SHADES = {'hollow': 0.34}  # how dark the sunk skin goes at its deepest
