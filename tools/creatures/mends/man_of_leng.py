"""
The Man of Leng's picture (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

HUMPS = ((-0.0495, 0.9780, 0.0440), (0.0560, 0.9785, 0.0430))  # the two points of his turban: each one's middle,
WIDE = (0.0200, 0.0215, 0.0260)  # and how far about it the brown rim and the hollow reach
CLOTH = ('man_of_leng', 0, (-0.030, 0.030, 0.9615, 0.9780), 0.0)  # the turban's own, the fold that runs between them
MOUTH = (0.0020, 0.8622)  # its middle, seen from ahead
CORNER, CHEEK = 0.0135, 0.0245  # how far to either side its opening reaches, and its line


def _man_of_leng(p):
    """“the way their turbans were humped up in two points above their foreheads” (The Dream-Quest of Unknown Kadath): each point came as a dark hollow in a brown rim, a
    pipe's mouth; over both lies the turban's own cloth, taken from the fold between them. “The mouths of the men who came from it to trade were too wide”: it came a small
    opening, and is drawn on by half at either corner, a dark fold that goes to nothing in the cheek."""
    _humps(p)
    _mouth(p)


def _humps(p):
    for at in HUMPS:
        on = p.ball(at, WIDE, 0.22)
        about = p.ball(at, 0.046, 0.3) * (on < 0.01) * ramp(0.024, 0.012, p.strength) * p.laid
        like = float((p.L * about).sum() / about.sum())
        light, colour = p.covered(on > 0.0, CLOTH, np.array([1.0, 0.35, 0.0]), wide=0.0085, even=0.9)
        up = p.at[0][..., 1] - at[1]
        shape = 0.94 + 0.16 * ramp(-0.012, 0.018, up) - 0.34 * ramp(-0.009, -0.019, up)  # (lit on its top, and dark where it goes into the fold beneath it)
        p.over(np.clip(like * shape + 1.1 * (light - light[on > 0.5].mean()), 0.12, 0.75), colour, on)


def _mouth(p):
    q, n = p.at
    off = np.abs(q[..., 0] - MOUTH[0])
    along = (off - CORNER) / (CHEEK - CORNER)
    line = MOUTH[1] + 0.0030 * np.clip(along, 0.0, 1.2) ** 1.5
    half = 0.0012 - 0.0005 * np.clip(along, 0.0, 1.0)
    there = ramp(-0.12, 0.02, along) * ramp(1.0, 0.86, along) * ramp(-0.10, 0.10, n[..., 2]) * (q[..., 2] > 0.02)
    down = np.abs(q[..., 1] - line)
    fades = 1.0 - 0.75 * np.clip(along, 0.0, 1.0)
    p.light(0.82, there * fades * ramp(half * 5.0, half, down))  # (the lips drawn in to it)
    slit = there * fades * ramp(half * 2.2, half * 0.2, down)
    p.light(0.46, slit).dye((74, 42, 36), 0.5, slit, least=0.5)


MENDED = {'man_of_leng': _man_of_leng}
