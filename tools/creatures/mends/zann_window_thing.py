"""
Erich Zann's window (tools/creatures/wear_retouch.py): its wood, the sheets that blow about it, its curtains, and the old man himself.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

PAPER = (226, 212, 182)  # cheap paper, a little yellow
FADED = (172, 160, 170)  # the curtains' violet-grey, for the moon makes a bluer one a bright violet
TALLOW = (214, 202, 168)  # a dead man's skin


def _wood(p, by=1.30):
    """The “single gable window”, of old grey wood with its paint long gone. It came the grey of wet slate, and by lantern it stood darker than the night about it: the
    raised grain of it is as pale as weathered boards are, and its cracks and worm-holes are as black as they were."""
    p.light(by, ramp(0.16, 0.42, p.L), about=0.48)


def _boards(p):
    """Of the same wood as the window before them (`_wood`), and hardly darker than it as they came."""
    _wood(p, 1.12)


def _sheet(p):
    """The gust “caught up the manuscript and bore it toward the window”, written that same night: the sheets came as brown and gold as a treasure map, and by
    lantern they were taken for gold leaf. The paper is lighter and hardly yellow; the ink on it as black as it was."""
    paper = ramp(0.40, 0.58, p.L)
    p.light(1.16, paper, about=0.86).dye(PAPER, 0.75, paper)


def _curtain(p):
    """“nondescript curtains”, old and faded: they came a clear violet, and dark. Most of the violet is out of them and they are dusty, palest down the ridges of
    their folds."""
    p.dye(FADED, 0.72).light(1.28, about=0.60)


def _man(p):
    """“the ice-cold, stiffened, unbreathing face whose glassy eyes bulged uselessly into the void”: the generator gave a dead man a living one's pink face and
    hands, the palm as red as if he had bled. His skin is tallow, and only about his eyes, in his ears and down the folds of his face does some of the red stay."""
    q = p.at[0]
    hue = np.degrees(np.arctan2(p.ab[..., 1], p.ab[..., 0]))
    head = ramp(0.815, 0.835, q[..., 1]) * ramp(0.13, 0.12, np.abs(q[..., 0]))
    hands = np.maximum(ramp(0.66, 0.68, q[..., 1]) * ramp(0.02, 0.05, q[..., 2]), ramp(0.34, 0.36, q[..., 1]) * ramp(-0.215, -0.230, q[..., 0]) * ramp(-0.10, -0.07, q[..., 2]))
    below = np.maximum(ramp(0.730, 0.745, q[..., 1]) * ramp(0.09, 0.08, np.abs(q[..., 0])), ramp(0.130, 0.145, np.abs(q[..., 0])) * hands)
    flesh = ramp(0.40, 0.50, p.L) * ramp(0.018, 0.030, p.strength) * ramp(95, 85, hue) * ramp(-20, 0, hue)  # (his jaw and his hands, and not the coat about them)
    skin = np.maximum(head * ramp(0.30, 0.45, p.L) * ramp(110, 95, hue) * ramp(-40, -10, hue), below * flesh)
    sore = ramp(0.060, 0.090, p.strength) * ramp(40, 25, hue) * head
    p.dye(TALLOW, 0.80 - 0.35 * sore, skin).light(1.06, skin, about=0.72)


MENDED = {'zann_boards': _boards, 'zann_curtain': _curtain, 'zann_frame': _wood, 'zann_man': _man, 'zann_sheet': _sheet}
