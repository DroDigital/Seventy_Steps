"""
The Great One's face as it changes (docs/creature_models/great_ones.md): shapes of its skin (morphs.py), in metres of the rest pose.

    lids     the eyelids let down: at one they are shut
    stern    "Stern and terrible shone that face": the brows drawn down and together, the lids narrowed, the mouth's corners down and the
             lips pressed
    round    the lips brought forward and together, for its speech and its howl
    mirth    "antique mirth": the corners of the mouth up and out, the cheeks lifted, the eyes narrowed from beneath
    breath   the breast lifted by a breath

The two eyes were measured on the drawn head each by itself: Tripo's face is not the same on both sides.
"""

from __future__ import annotations

import numpy as np

import great_ones_body as body
import great_ones_mouth as mouth
from lids import Eye

smooth = body.smooth

ACROSS = (0.036, 0.042, 0.048, 0.054, 0.060, 0.066, 0.072, 0.078, 0.084, 0.090, 0.096, 0.102, 0.108, 0.114)
EDGES = {  # each eye's lower lid's edge and its upper's, by how far across
    'L': ((3.9735, 3.9750, 3.9755, 3.9755, 3.9755, 3.9755, 3.9760, 3.9765, 3.9780, 3.9800, 3.9825, 3.9850, 3.9870, 3.9880),
          (3.9815, 3.9865, 3.9920, 3.9955, 3.9980, 4.0000, 4.0010, 4.0010, 4.0000, 3.9975, 3.9950, 3.9930, 3.9905, 3.9890)),
    'R': ((3.9780, 3.9780, 3.9775, 3.9765, 3.9755, 3.9755, 3.9760, 3.9770, 3.9780, 3.9800, 3.9820, 3.9840, 3.9860, 3.9865),
          (3.9815, 3.9860, 3.9915, 3.9940, 3.9965, 3.9985, 3.9985, 3.9985, 3.9980, 3.9970, 3.9960, 3.9940, 3.9915, 3.9880)),
}
MIDDLE = (0.072, 3.987)
BALLS = {'L': (0.23058, -0.17381, -0.06895, -13.21, -11.65, -0.466), 'R': (0.22936, -0.24609, -0.05685, -12.94, -6.29, 0.262)}
ABOVE, BELOW = 4.028, 3.956  # the socket's bounds: the brow's bone, the top of the cheek
THICK = 0.0036  # how far a lid stands over the ball
SHUT = 0.05  # what is left of the opening when the lids are down
MOUTH, CORNER = mouth.LINE, mouth.CORNER
STEP = 0.0022
_KEPT = {}


def _front(side):
    """How far ahead the foremost skin of one half of the face stands at (across, up), read off the drawn head."""
    def at(x, y):
        from scipy import ndimage
        if side not in _KEPT:
            P, _ = body._drawn()
            q = P * [1.0 if side == 'L' else -1.0, 1.0, 1.0]
            q = q[(q[:, 0] > 0.0) & (q[:, 0] < 0.154) & (q[:, 1] > 3.92) & (q[:, 1] < 4.074) & (q[:, 2] > 0.10)]
            table = np.full((71, 71), -1.0)
            np.maximum.at(table, (np.round(q[:, 0] / STEP).astype(int), np.round((q[:, 1] - 3.92) / STEP).astype(int)), q[:, 2])
            near = ndimage.distance_transform_edt(table < 0, return_distances=False, return_indices=True)
            _KEPT[side] = ndimage.gaussian_filter(table[tuple(near)], 0.6)
        return ndimage.map_coordinates(_KEPT[side], [x / STEP, (y - 3.92) / STEP], order=1, mode='nearest')
    return at


EYES = {s: Eye(ACROSS, *EDGES[s], BALLS[s], MIDDLE, ABOVE, BELOW, _front(s), THICK, rim=(0.0022, 0.0008, 0.0006, 0.0014), back=(0.001, 0.009, 0.001, 0.005))
        for s in 'LR'}


def _mine(bones, w, names):
    """How much of each point is held by bones whose name begins with one of `names`."""
    held = np.zeros(np.asarray(bones).shape)
    for n in names:
        held = np.maximum(held, np.char.startswith(np.asarray(bones, str), n))
    return (held * np.asarray(w)).sum(1)


def _own(p, bones, w):
    """How much of each point is of the face (not of the hair, the crown or the ears)."""
    return _mine(bones, w, ('head', 'jaw')) * (p[:, 2] > 0.13)


def _bump(p, x, y, sx, sy):
    """A smooth swelling about (+-x, y), sx wide and sy high."""
    return np.exp(-((np.abs(p[:, 0]) - x) / sx) ** 2 - ((p[:, 1] - y) / sy) ** 2)


def _lidded(p, bones, w, low, high):
    """The offsets that bring both eyes' edges to low(lower, upper) and high(lower, upper)."""
    a, out = np.abs(p[:, 0]), np.zeros(p.shape)
    k = _own(p, bones, w) * smooth(0.031, 0.042, a) * smooth(0.127, 0.112, a) * (p[:, 1] > BELOW) * (p[:, 1] < ABOVE) * (p[:, 2] > 0.17)
    for s, eye in EYES.items():
        m = (k > 0.0) & ((p[:, 0] > 0.0) == (s == 'L'))
        if m.any():
            y, z = eye.lidded(a[m], p[m, 1], p[m, 2], low, high)
            out[m, 1], out[m, 2] = (y - p[m, 1]) * k[m], (z - p[m, 2]) * k[m]
    return out


def lids(p, n, bones, w):
    p = np.asarray(p, float)
    return _lidded(p, bones, w, lambda yl, yu: yl + 0.0025, lambda yl, yu: yl + 0.0025 + SHUT * (yu - yl))


def stern(p, n, bones, w):
    p = np.asarray(p, float)
    own = _own(p, bones, w)
    out = _lidded(p, bones, w, lambda yl, yu: yl + 0.05 * (yu - yl), lambda yl, yu: yu - 0.30 * (yu - yl))
    brow = own * smooth(0.13, 0.19, p[:, 2])
    inner, outer = _bump(p, 0.026, 4.044, 0.030, 0.021) * brow, _bump(p, 0.100, 4.046, 0.024, 0.020) * brow
    side = np.sign(p[:, 0])
    out += np.stack([-0.0060 * side * inner, -0.0135 * inner + 0.0025 * outer, 0.0060 * inner], 1)
    ahead = own * smooth(0.17, 0.225, p[:, 2])
    corner = _bump(p, CORNER, MOUTH, 0.021, 0.019) * ahead
    pressed = _bump(p, 0.0, MOUTH, 0.046, 0.022) * ahead
    out[:, 0] -= 0.0020 * side * corner
    out[:, 1] += -0.0075 * corner - 0.22 * (p[:, 1] - MOUTH) * pressed
    out[:, 2] += -0.0030 * pressed
    return out


def round_(p, n, bones, w):
    p = np.asarray(p, float)
    g = _bump(p, 0.0, MOUTH, 0.066, 0.031) * smooth(0.17, 0.235, p[:, 2]) * _own(p, bones, w)
    return np.stack([-0.32 * p[:, 0] * g, 0.10 * (p[:, 1] - MOUTH) * g, 0.012 * g], 1)


def mirth(p, n, bones, w):
    p = np.asarray(p, float)
    own = _own(p, bones, w)
    out = _lidded(p, bones, w, lambda yl, yu: yl + 0.16 * (yu - yl), lambda yl, yu: yu - 0.10 * (yu - yl))
    ahead, side = own * smooth(0.15, 0.21, p[:, 2]), np.sign(p[:, 0])
    corner = _bump(p, CORNER + 0.003, MOUTH, 0.021, 0.021) * ahead
    cheek = _bump(p, 0.068, 3.878, 0.026, 0.030) * ahead
    return out + np.stack([side * (0.0060 * corner + 0.0015 * cheek), 0.0085 * corner + 0.0060 * cheek, -0.0035 * corner + 0.0050 * cheek], 1)


def breath(p, n, bones, w):
    p = np.asarray(p, float)
    k = _mine(bones, w, ('chest', 'spine', 'clav')) * np.exp(-((p[:, 1] - 3.09) / 0.19) ** 2) * smooth(-0.10, 0.06, p[:, 2])
    return np.stack([0.028 * p[:, 0] * k, 0.0060 * k, 0.0165 * k], 1)


MORPHS = {'stern': stern, 'lids': lids, 'mirth': mirth, 'round': round_, 'breath': breath}
SHADES = {'stern': 0.30}  # how dark the skin goes where the brows are drawn down on it
