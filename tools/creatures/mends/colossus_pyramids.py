"""
The three originals of the Colossus beneath the Pyramids brought to one beast (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import maximum_filter
from scipy.spatial import cKDTree

from wear_retouch import ramp

COAT = (178, 134, 64)  # the yellowish of its hair, wherever it grows
HAIR = ('colossus_source2', 180, (-0.30, 0.05, 0.12, 0.60), -60)  # the back of a hand, where nothing but hair is


def _grown(q):
    """Where his locks grow in the game, 0..1: the mane, the back and the outer side of his limbs, as his painted page has it (colossus_pyramids_paint.py)."""
    x, up, ahead = 9.72 * q[..., 0], 11.72 * q[..., 1] + 2.46 * q[..., 2] + 1.22, 6.73 * q[..., 2] - 0.53 * q[..., 1] + 0.30  # (metres on him, as he crouches)
    mane = ramp(7.2, 9.6, up) * ramp(5.0, 3.6, ahead)
    outer = ramp(1.95, 3.0, np.abs(x)) * ramp(0.7, 1.9, up)
    back = ramp(6.0, 7.9, up) * ramp(1.2, 0.0, ahead)
    return np.maximum(np.maximum(mane, outer), back)


def _gape(q):
    """Where the generator's muzzle has sunk in between the cheeks and behind the jaws, 0..1, and where its horns are laid back on the brow
    (colossus_pyramids_body.py, `_crouch`)."""
    x, up, ahead = q[..., 0] - np.interp(q[..., 2], [0.44, 0.60, 0.75, 0.90], [0.0, 0.038, 0.098, 0.138]), q[..., 1], q[..., 2]
    laid = np.minimum(up, np.interp(ahead, [0.61, 0.71, 0.80, 0.89, 1.0], [0.87, 0.68, 0.64, 0.585, 0.55]))
    sunk = ramp(0.645, 0.75, ahead) * ramp(0.42, 0.455, up) * ramp(0.69, 0.60, laid) * ramp(0.100, 0.066, np.abs(x))
    return sunk, ramp(0.58, 0.64, ahead) * ramp(0.60, 0.66, up)


def _body(p):
    """“Something yellowish and hairy”, and “that of which it is the merest fore paw” (Imprisoned with the Pharaohs): a red mane and a grey hide came with
    it, and the hands of a golden beast. Its locks are yellow now, and so is its hide where they grow out of it; what is bare is the yellow grey of old
    sandstone. No wrinkle or tuft is evened. And “the Unknown God of the Dead, which licks its colossal chops”: the great gape behind its jaws is dark."""
    sunk, horn = _gape(p.at[0])
    red = ramp(0.018, 0.036, p.strength) * p.hue(50.0, 60.0) * (1.0 - horn)  # the hair, and where it is matted into the hide
    teeth = ramp(0.60, 0.72, p.L) * ramp(70.0, 82.0, np.degrees(np.arctan2(p.ab[..., 1], p.ab[..., 0]))) * (1.0 - horn)
    grown = np.maximum(red, _grown(p.at[0])) * (1.0 - teeth)
    p.evened(0.58, 0.45, grown, 0.10)
    p.evened(0.46, 0.8, horn, 0.05)
    p.light(1.14, grown, about=0.66)
    p.dye((160, 126, 68), 0.85, (1.0 - grown) * (1.0 - teeth), 0.3)
    p.dye(COAT, 1.0, grown, 0.4)
    sunk = sunk * (1.0 - teeth)
    p.dye((84, 50, 42), 0.9, sunk, 0.4)
    p.light(0.22, sunk)


def _yellow(p):
    """How far each place is of the hair, 0..1: not of a tooth, a nose, a claw, or what is within a mouth."""
    return ramp(0.048, 0.080, p.strength + 0.03 * (1.0 - ramp(0.45, 0.65, p.L))) * p.hue(76.0, 50.0)


def _gold(p):
    """The hands came as yellow as brass: the same dull yellow as its mane, their lights and their dark roots left."""
    p.dye(COAT, 0.95, _yellow(p), 0.4)


def _feeder(p):
    """“five separate shaggy heads springing in a row” (Imprisoned with the Pharaohs), “yellowish and hairy”: in the very yellow of the hand they stand on they
    were lost upon it. The hand's hair still, but a brighter tuft of it to each head, with something left of the gold it came in."""
    hair = _yellow(p)
    p.light(1.15, hair, about=0.72).dye((214, 162, 62), 0.75, hair, 0.4)


def _hand(p):
    """“five separate shaggy heads springing in a row” (Imprisoned with the Pharaohs): the five are made and stand on the hand, but the generator had set faces
    of its own all round it, a dozen, and claws below. They are hair, as the back of the hand is; found by their noses and their mouths, which are not."""
    q, n = p.at
    bare = (_yellow(p) < 0.3) & p.laid
    face = bare & (q[..., 1] > 0.36)
    claw = bare & (q[..., 1] < 0.16) & (q[..., 1] > 0.015) & (p.L > 0.35)

    def about(which, near, far, up):
        """How near each place is to one of `which`, 1 to 0 from `near` to `far` of the hand's height; what is above it nearer, `up` times as far."""
        out = np.zeros(p.L.shape, np.float32)
        some = q[which][::9]
        on = np.flatnonzero(((q > some.min(0) - far / up) & (q < some.max(0) + far / up)).all(-1))
        away = np.full(len(on), np.inf, np.float32)
        points = q.reshape(-1, 3)[on]
        for step in (-1.0, 1.0):  # (what is below a place, and what is above it)
            by = np.array([1.0, up if step > 0 else 1.0, 1.0])
            off, who = cKDTree(some * by).query(points * by, distance_upper_bound=far, workers=2)
            held = who < len(some)
            right = np.zeros(len(on), bool)
            right[held] = (points[held, 1] - some[who[held], 1]) * step >= 0.0
            away[right] = np.minimum(away[right], off[right])
        out.reshape(-1)[on] = ramp(far, near, away)
        return out

    where = np.maximum(about(face, 0.085, 0.150, 0.5), about(claw, 0.020, 0.045, 1.0))
    where = maximum_filter(where, 7)  # (the edges of the picture's islands with it: they are drawn from between two places)
    light, colour = p.covered(where > 0.0, HAIR, np.array([0.0, -1.0, 0.0]))
    p.over(light * (0.80 + 0.18 * ramp(0.32, 0.62, q[..., 1])), colour, where)
    _gold(p)


MENDED = {'colossus_source3': _body, 'colossus_source2': _hand, 'colossus_feeder': _feeder}
