"""
The gug's pictures (tools/creatures/wear_retouch.py): the ape its trunk was cut from, the one forearm it wears four times, and its head. The generator lit each
from another side: the ape's left is brown and its right and its back a blue near to nothing, and the forearm came brown and grey. They are one black pelt.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

FUR = (43, 36, 30)  # “a great black-furred arm” (The Dream-Quest of Unknown Kadath): the black of its chest, where the ape's was the best lit
PELT = 0.315  # how light that fur is in the large, all over it
YELLOW = (218, 176, 78)  # “great yellow fangs”: as its talons came
# the ape's own elbow, and the way its forearm went from it (gug_body.py; its left)
ELBOW, FORE = np.array([0.2964, 0.5929, -0.0857]), np.array([0.443, -0.457, 0.771])
BACK = ('gug', 180, (-0.16, 0.16, 0.42, 0.72), -90)  # the long fur of its own back, whose locks hang down (wear_swatch.py)


def _furred(p, fur, join, light=PELT, pull=0.55):
    """Fur brought to the one pelt: as light in the large on every side, and at a `join`, where one picture ends in another, the same to a hair; the tips of its
    locks brighter by more than the hollows between them, and all of it as black as the chest."""
    p.evened(light, 0.62 + 0.36 * join, fur, wide=0.035, most=1.9)
    tips = np.clip(p.L - gaussian_filter(p.L, 6.0), 0.0, 0.12)
    p.L = p.L + 0.35 * tips * fur * (1.0 - join)
    p.dye(FUR, pull + (0.95 - pull) * join, fur)


def _trunk(p):
    """“hairy and gigantic”, and met in the dark of the Vaults of Zin: its pelt stays black, but no side of it is lost in the night. Its toes' talons stay."""
    q = p.at[0]
    horn = p.hue(85, 30) * ramp(0.05, 0.08, p.strength) * ramp(0.12, 0.08, q[..., 1])
    along = (np.abs(q[..., :1]) * [1.0, 0.0, 0.0] + q * [0.0, 1.0, 1.0] - ELBOW) @ FORE  # how far down its own forearm: the fork is at 0.09
    arm = ramp(0.215, 0.235, np.abs(q[..., 0]))
    _furred(p, 1.0 - horn, ramp(0.02, 0.07, along) * arm)
    _hidden(p, q, horn)
    _great_arm(p, q, along, arm)


def _hidden(p, q, horn):
    """Behind the arms, in the fork of the legs and down the sides of them the generator saw little of its ape and smeared its brown over it; he lifts those arms
    over his head, and his thigh is what one stands before. There the long fur of his back goes on, its locks hanging down, as light and as brown as what is
    about them."""
    bare = ramp(0.98, 0.74, p.grain(0.022)) * (1.0 - horn) * ramp(0.03, 0.06, q[..., 1]) * ramp(0.72, 0.66, q[..., 1]) * ramp(-0.95, -0.70, p.at[1][..., 1])
    down = lambda at, _: np.array([0.0, -1.0, 0.0]) + np.stack([0.25 * np.sign(at[:, 0]), 0.0 * at[:, 0], -0.15 * np.sign(at[:, 2])], 1)  # noqa: E731
    light, _ = p.covered(bare > 0.0, BACK, down, wide=0.09, even=0.5, seed=5)
    p.over(light, p.about((1.0 - bare) * (1.0 - horn)), bare)


def _great_arm(p, q, along, arm):
    """“a great black-furred arm to which both of the paws were attached by short forearms”: the ape's own forearm began where its elbow was, brown and sleek,
    with the crook's hard edge over it, and drawn out straight it lay across the middle of the great arm as a bald patch. From above that elbow to the fork the
    arm has the shaggy black of the back, its locks running down it, and comes to the forearms' brown where they begin. The ape's left is the
    browner of its two sides, and so is the arm there."""
    sleek = ramp(-0.045, -0.015, along) * arm * ramp(0.28, 0.34, q[..., 1]) * ramp(0.685, 0.645, q[..., 1])
    down = lambda at, _: np.where(at[:, :1] < 0.0, FORE * [-1.0, 1.0, 1.0], FORE)  # noqa: E731
    light, colour = p.covered(sleek > 0.0, BACK, down, wide=0.09, even=0.5)
    p.over(1.10 * light, colour, sleek).dye(FUR, 0.55, sleek * np.maximum(ramp(0.02, 0.08, along), ramp(-0.01, 0.01, q[..., 0])))


def _paw(p):
    """“both of the paws were attached by short forearms” to that arm, and are of the same black fur. The palms, the bare thumb and the talons are
    as they came."""
    y = p.at[0][..., 1]
    bare = np.maximum(ramp(0.022, 0.034, gaussian_filter(p.strength, 4.0)), ramp(0.36, 0.46, gaussian_filter(p.L, 6.0))) * ramp(0.52, 0.46, y)
    bare = np.maximum(bare, ramp(0.05, 0.08, p.strength) * p.hue(85, 35))
    _furred(p, 1.0 - bare, ramp(0.74, 0.84, y), 0.29, 0.75)


def _head(p):
    """“That mouth had great yellow fangs”: the yellow of its talons. Its fur, the blackest of it, came next to nothing, and behind quite: it
    is still the blackest."""
    fang = p.hue(80, 40) * ramp(0.030, 0.050, p.strength) * ramp(0.34, 0.50, p.L)
    p.dye(YELLOW, 0.75, fang)
    skin = ramp(0.020, 0.045, p.strength)
    fur = (1.0 - fang) * (1.0 - skin)
    p.evened(0.28, 0.50, fur, wide=0.06, most=1.8).light(1.12, fur, about=0.40).dye(FUR, 0.35, fur)


MENDED = {'gug': _trunk, 'gug_arm': _paw, 'gug_head': _head}
