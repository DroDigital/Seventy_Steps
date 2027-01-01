"""
What was made over from the Studio's sculpts to stand somewhere else (asked: "you might edit some in blender and reuse them somewhere else"; docs/HORIZON.md): a
sculpt cut up (recut.py), its pieces put together another way or with another's, so that no two places show the same thing. What of them is made by hand
wears their own colours.
"""

from __future__ import annotations

import numpy as np

from mesh import MAT, evened, join, occlude
from recut import centred, cut, darkest, side_by_side, without_crumbs
from registry import form
from forms.sculpts import GALLEY_MASTS, lamps, rags, streamers
from rigging import spar
from stone import lathe
from studio_sculpt import bare, colours, loosen, nearest_colour, sculpt, wears

BACK = np.radians(-90)  # what was to its left, turned away behind


@form('monolith', sides=(0, 40, 90))
def monolith():
    """'A mere chaos of monoliths... Cyclopean': the stone alone, out of its worshipper's arms, its bands of carvings one over another; 'a well-shaped monolith whose massive bulk had known the workmanship and perhaps the worship of living and thinking creatures'."""
    m, page = sculpt('embracing', 1.0, mat='basalt')
    foot = centred(cut(m, ((0.1, 0, 0), (-1, 0, 0)), ((0, 0.2, 0), (0, 1, 0))))
    above = centred(cut(m, ((0.132, 0, 0), (-1, 0, 0)), ((0, 0.6, 0), (0, -1, 0)))).moved(yaw=BACK)
    below = cut(above, ((0, 0.93, 0), (0, 1, 0)))
    whole = join([foot, below.moved((0, 0.2 - 0.6, 0), scale=(1.03, 1, 1.03)), above.moved((0, 0.53 - 0.6, 0))])
    return occlude(whole.moved((0, -8, 0), scale=300), 4, 60, 40, 0.2), {'page': page, 'wears': 'embracing'}


@form('wreck', sides=(70, 25, 200))
def wreck():
    """What Devil Reef took: a three-master that broke her back on it, her after part lying over on the rocks with two of her masts, her bow beyond it, and the sea going in and out of her."""
    m, page = sculpt('derelict', 1.0, yaw=-90, mat='roof', stray=0.0006)
    m = bare(m, 0.014, 0.34)
    dark = darkest(page)
    after = cut(m, ((0, 0, 0.13), (0, -0.25, 1)), dark=dark)
    bow = cut(m, ((0, 0, 0.17), (0, -0.35, -1)), dark=dark)
    parts = [after.moved((0, 0.02, -0.03), pitch=-0.09, roll=-0.38), bow.moved((0.13, -0.09, 0.2), yaw=0.5, pitch=0.3, roll=0.62)]
    for k, one in enumerate(parts):
        c = colours(one, page)
        loosen(one, rags(one, (c.mean(1) > 0.5) & (one.pos[:, 1] > np.quantile(one.pos[:, 1], 0.35))))
        one.bone = np.tile([k + 1, 0, 255, 0], (len(one.pos), 1))
    m = evened(occlude(join(parts).moved((0, -5, 0), scale=52), 0.8, 12, 40, 0.3), 1.6)
    return m, {'page': page, 'wears': 'derelict', 'bones': [{'name': 'root', 'parent': -1, 'at': [0.0, 0.0, 0.0]}, {'name': 'after', 'parent': 0, 'at': [0.0, 1.0, -16.0]}, {'name': 'bow', 'parent': 0, 'at': [6.0, -2.0, 18.0]}]}


@form('galley_moored', sides=(70, 25))
def galley_moored():
    """'The harbour where the galleys lie': one of Celephaïs's, at anchor, her sails taken in along their yards and her lamps lit."""
    tall, water = 45, 2.4
    m, page = sculpt('galley', tall, yaw=90, mat='roof', stray=0.0005)
    p = m.pos / tall
    streamers(m, tall, 0)
    c = colours(m, page)
    canvas = (c.min(1) > 0.3) & (c[:, 0] - c[:, 2] < 0.32)
    fore = (p[:, 1] > 0.27) & (p[:, 1] < 0.722) & (p[:, 2] > 0.262) & (p[:, 2] < 0.4)
    main = (p[:, 1] > 0.285) & (p[:, 1] < 0.68) & (p[:, 2] > -0.208) & (p[:, 2] < -0.08)
    dyed = canvas & (c[:, 0] - c[:, 2] > 0.045)
    sail = (fore | main) & (dyed | (np.abs(p[:, 0]) > 0.05)) & (np.abs(p[:, 0]) < 0.3)
    sail |= dyed & (np.abs(p[:, 0]) > 0.16) & (p[:, 1] > 0.24) & (p[:, 1] < 0.722) & ((np.abs(p[:, 2] - 0.25) < 0.17) | (np.abs(p[:, 2] + 0.2) < 0.13))  # (and where it swings aft)
    m.mat[(p[:, 1] > 0.83) & (np.abs(p[:, 0]) < 0.05), 0] = MAT['cloth']  # her streamers
    gilt = (c[:, 0] - c[:, 2] > 0.13) & (c[:, 0] - c[:, 1] < 0.3) & ~sail
    lit = lamps(m.moved((0, -water, 0)), tall, water, gilt)
    hull = without_crumbs(m.kept(~sail[m.tri].any(1))).moved((0, -water, 0))
    hull = bare(hull, 0.75, 0.26 * tall - water, held=(hull.pos[:, 1] + water > 0.83 * tall) & (np.abs(hull.pos[:, 0]) < 0.05 * tall))
    parts = [hull, *[wears(spar(np.array(a) * tall - (0, water, 0), np.array(b) * tall - (0, water, 0), r * tall, r * tall * 0.6, 7, mat='roof'), page, nearest_colour(m, page, (0.3, 0.2, 0.13))) for a, b, r in GALLEY_MASTS]]
    rose, white = nearest_colour(m, page, (0.78, 0.5, 0.5)), nearest_colour(m, page, (0.8, 0.76, 0.7))
    for z, y, half in ((0.262, 0.708, 0.275), (-0.208, 0.664, 0.225)):  # rolled up under each yard, and tied
        for k in range(10):
            a, b = -half + 2 * half * k / 10, -half + 2 * half * (k + 1) / 10
            fat = lambda x: 0.95 - 0.35 * abs(x / half)  # noqa: E731
            parts.append(wears(spar((a * tall, y * tall - water - 0.5 * fat(a), z * tall), (b * tall, y * tall - water - 0.5 * fat(b), z * tall), fat(a), fat(b), 7, mat='cloth'), page, rose if k % 4 < 2 else white))
    parts = [evened(occlude(join(parts), 0.8, 12, 40, 0.3), 2)]
    parts += [wears(lathe([(0, -1), (0.9, -0.5), (0.9, 0.5), (0, 1)], 6, mat='glow').moved(at, scale=0.85), page, (0.5, 0.5)) for at in lit]
    whole = join(parts)
    whole.bone = np.tile([1, 0, 255, 0], (len(whole.pos), 1))
    return whole, {'page': page, 'wears': 'galley', 'bones': [{'name': 'root', 'parent': -1, 'at': [0.0, 0.0, 0.0]}, {'name': 'hull', 'parent': 0, 'at': [0.0, 1.0, 34.0]}]}  # (she swings about where her cable goes down)


@form('tulu', sides=(0, -45, 90))
def tulu():
    """What is left of K'n-yan's image of a god it keeps 'only as a habit': broken off over the knees and fallen away, so that no one sees of whom it was; the claws of its feet are over the edge of the many-sided pillar, which is written all round."""
    god, skin = sculpt('sleeper', 1.0, mat='basalt')
    god = without_crumbs(cut(god, ((0, 0.37, 0.0), (0.16, 1, 0.24)), ((0.16, 0.36, 0), (0.7, 1, -0.25)), ((-0.2, 0.35, 0), (-0.55, 1, 0.1)), ((0, 0.36, -0.1), (0.05, 1, -0.5))))
    seat, page = sculpt('seated', 1.0, mat='basalt')
    seat = cut(seat, ((0, 0.285, 0), (0, 1, 0)))
    seat = seat.moved(scale=(2.15, 1.5, 2.1))
    (god, seat), both = side_by_side((god.moved((0, 0.412, 0.0)), skin), (seat, page))
    return occlude(join([god, seat]).moved((0, -6, 0), scale=260), 4, 50, 40, 0.2), {'page': both}
