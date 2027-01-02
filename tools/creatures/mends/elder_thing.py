"""
The Elder Thing's two pictures (tools/creatures/wear_retouch.py), of which it wears the pieces cut out of them (creatures/elder_thing_pieces.py): of the first
the starfish head, the neck, the arms, the wings and the legs; of the second the barrel, the webbed foot and the mouth-tubes.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

HIGH = 2.38  # metres to one of a generated body (elder_thing_pieces.py)
GREEN = (44, 76, 64)  # its legs', in their own shade
SEA = (58, 104, 76)  # and in the light: "greenish five-pointed starfish-arrangement", "greenish five-veined membraneous triangle"
GOLD = (222, 176, 92)  # the lit face of the first one's own starfish
SHIN = ((0.120, 0.260), (0.160, 0.165), (0.220, 0.100), (0.300, 0.066), (0.420, 0.056), (0.587, 0.042))  # the middle of its hind leg: metres back, and up
SOLE = ((0.40, 0.072), (0.50, 0.070), (0.60, 0.050), (0.70, 0.034), (0.80, 0.026), (0.92, 0.020))  # and of the second one's foot: metres ahead, and up


def _within(q, low, high):
    """Which places lie in a box, metres on the body as generated."""
    return ((q > np.asarray(low) / HIGH) & (q < np.asarray(high) / HIGH)).all(-1)


def _over(p, leg, middle, along):
    """A leg that lay on the ground when it was made, whose under side the generator left black: it wears there what is over it, up to the edge the black runs
    in slits and flakes along. `middle`: the leg's middle, how far (`along` -1 behind the body, 1 ahead) and how high."""
    far, high = np.transpose(middle) / HIGH

    def place(q, way):
        up = np.interp(along * q[:, 2], far, high)
        return np.stack([q[:, 0], up + np.abs(q[:, 1] - up), q[:, 2]], 1), np.stack([way[:, 0], np.abs(way[:, 1]), way[:, 2]], 1)
    under = ramp(0.20, -0.05, p.at[1][..., 1])
    black = ramp(0.20, 0.13, p.L)
    p.taken(leg * np.maximum(under, black * (p.at[1][..., 1] < 0.6)), place)
    dark = ramp(0.25, 0.15, p.L) * ramp(0.265, 0.235, p.at[0][..., 1] * HIGH)  # (and what of any leg is still black, where it runs into the next)
    p.L = p.L + (0.25 - p.L) * dark
    p.dye(GREEN, 0.7, dark)
    p.dye(SEA, 0.45, p.hue(185, 65) * ramp(0.265, 0.235, p.at[0][..., 1] * HIGH))  # (they came a blue green, and the moon made it a blue)


def _first(p):
    """Its head is a “yellowish five-pointed starfish-shaped apparent head”, on it “three-inch flexible yellowish tubes” (At the Mountains of Madness): the
    starfish is gold where the light fell on its face and a pale cream on its back and its sides, which are what the crown and the stalks of the eyes are made
    of, and under the moon and the lantern that was a white. They go most of the way to its own gold, as light as they are. Its legs' under sides came black
    (`_over`), and so did what of its “five systems of light grey flexible arms” hung in shadow: there they are a darker grey."""
    q = p.at[0]
    star = ramp(0.795, 0.815, q[..., 1]) * ramp(0.36, 0.50, p.L) * (1.0 - p.hue(20, 45)) * (1.0 - p.hue(240, 80))
    star = star * np.where(np.abs(q[..., 0]) < 0.12, 1.0, p.hue(85, 55))  # (and not the tips of the wings behind it)
    p.dye(GOLD, 0.62, star)
    _over(p, _within(q, (-0.100, -0.02, -0.62), (0.110, 0.26, -0.140)), SHIN, -1.0)
    arm = _within(q, (-0.62, 1.00, 0.08), (-0.02, 1.48, 0.69))
    p.L = p.L + (0.30 - p.L) * 0.6 * ramp(0.28, 0.12, p.L) * arm


def _second(p):
    """Its webbed foot lay on the ground, and is black beneath (`_over`). The hide its “six-foot five-ridged barrel torso”, “dark grey, flexible, and infinitely
    tough”, is made of came nearer black than grey: by night the ridges and the warts were lost in it."""
    high = p.at[0][..., 1] * HIGH
    p.light(1.22, ramp(0.26, 0.32, high) * ramp(1.72, 1.66, high))
    _over(p, _within(p.at[0], (-0.25, -0.02, 0.370), (0.200, 0.17, 0.960)), SOLE, 1.0)


MENDED = {'elder_thing_a1': _first, 'elder_thing': _second}
