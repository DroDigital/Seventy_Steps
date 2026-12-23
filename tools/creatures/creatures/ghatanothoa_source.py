"""
Ghatanothoa's flesh as Tripo AI made it (docs/creature_models/ghatanothoa.md, "Tripo"): the mound `a2`, not rigged, a heap of wrinkled hide
with three lidded eyes in a row, a short trunk under the middle one and a fringe of some three dozen root-ends. It is brought here to the
size and the form of the sheet: about 12 m across and 11 m high with its eyes at 6, which is where the game looks from; its fringe
gathered in under the rim, since the sixteen tentacles it goes on are laid in its place (ghatanothoa_limbs.py); its eyes opened to balls
of a size. Its own trunk and the two horn-coloured lumps beside it are named to be cut. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from region_skin import smooth

ID = 'ghatanothoa'
AXIS = (0.004, 0.006)  # its middle, across and through, in the download's own size (0.526 high, 1 across)
ACROSS = 18.4  # metres to that size's unit, across
RISES = ((0.0, 0.12, 0.243, 0.38, 0.526), (0.0, 2.96, 6.0, 8.6, 11.0))  # and up: a height of its own, and where that comes to
RIM = (5.7, 0.30, 0.35)  # past this many metres from its middle what it has is drawn in to this share, and how softly that begins

EYES = {'L': ((0.1325, 0.2421, 0.2348), 0.0407), 'M': ((0.0083, 0.2450, 0.2519), 0.0353), 'R': ((-0.1190, 0.2417, 0.2289), 0.0459)}  # each ball as made
BALL = {'L': 0.98, 'M': 0.86, 'R': 0.98}  # metres: the balls it is given, its lids and brows drawn out about them

TRUNK = [(0.003, 0.212, 0.305), (-0.012, 0.175, 0.325), (-0.015, 0.135, 0.338), (0.0, 0.105, 0.340), (0.035, 0.090, 0.338), (0.065, 0.098, 0.332),
         (0.085, 0.130, 0.322), (0.098, 0.165, 0.310)]  # the middle of its own trunk, from under the middle eye to its tip
WITHIN = [(0.030, 0.130, 0.325), (0.032, 0.165, 0.322), (0.040, 0.198, 0.312)]  # and the flesh in the crook of it, which stood under the middle eye like a nose
CUTS = [(TRUNK, 0.047), (WITHIN, 0.045), ([(0.113, 0.187, 0.305)] * 2, 0.036), ([(-0.055, 0.180, 0.300)] * 2, 0.030)]  # what goes: a line, and how far about it

_MADE = {}


def grown(q):
    """A point of the download where the model has it."""
    from scipy.interpolate import PchipInterpolator
    q = np.asarray(q, float)
    x, z = (q[..., 0] - AXIS[0]) * ACROSS, (q[..., 2] - AXIS[1]) * ACROSS
    r = np.hypot(x, z)
    at, share, soft = RIM
    over = 0.5 * (r - at + np.sqrt((r - at) ** 2 + soft ** 2))
    k = (r - (1.0 - share) * over) / np.maximum(r, 1e-6)
    y = PchipInterpolator(*RISES, extrapolate=True)(q[..., 1])
    return np.stack([x * k, y, z * k], -1)


def eye(s):
    """An eye's centre."""
    return grown(np.array(EYES[s][0]))


def looks(s):
    """The way an eye faces out of the heap, level: outward from its middle, the outer two a little more ahead than that."""
    c = eye(s)
    v = np.array([c[0] * 0.80, 0.0, c[2]])
    return v / np.linalg.norm(v)


def _opened(p):
    """The skin with each eye's ball made round and to its size, what lies about it drawn out with it."""
    out = p.copy()
    rise = float((grown(np.array([0.0, 0.253, 0.0])) - grown(np.array([0.0, 0.233, 0.0])))[1]) / 0.02
    for s, (_, r) in EYES.items():
        c = eye(s)
        ball = r * np.array([ACROSS, rise, ACROSS])  # (stretched as the body was)
        d = p - c
        far = np.linalg.norm(d / ball, axis=1)
        out += d * (BALL[s] / ball - 1.0) * smooth(2.9, 1.3, far)[:, None]
    return out


def made():
    """The download at the model's size, its texture with it (tripo.Body)."""
    if 'body' not in _MADE:
        b = tripo.Body(ID, 1.0)
        b.P = _opened(grown(b.P / b.k))
        b.k = ACROSS
        _MADE['body'] = b
    return _MADE['body']


def cuts():
    """What is cut away: (its middle line, how far about it)."""
    return [(_opened(grown(np.array(line, float))), r * ACROSS) for line, r in CUTS]
