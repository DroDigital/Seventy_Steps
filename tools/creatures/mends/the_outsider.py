"""
The Outsider's picture (tools/creatures/wear_retouch.py): its bone, its teeth, its coat and every hole in them as they came. What flesh it has left is that of
a thing long dead, where the generator's had been laid open an hour ago.
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import gaussian_filter

from wear_retouch import ramp

ROT = (122, 130, 98)  # its sheet: "grey-green going brown and black where it is eaten"
BROW, CHEEK = (0.0, 0.925, 0.035), (0.030, 0.885, 0.035)  # where "bone shows yellow-white" on the head


def _flesh(p):
    """“the putrid, dripping eidolon” (The Outsider), whose flesh is, by its sheet, "grey-green going brown and black where it is eaten": the rose and the raw red
    of the thighs, the knees, the forearms and the throat are turned to that, each as light and as dark as it was."""
    raw = p.hue(12, 76) * ramp(0.008, 0.019, p.strength) * (1.0 - _teeth(p))
    p.dye(ROT, 0.72, gaussian_filter(raw, 1.5), least=0.35)


def _teeth(p):
    q = p.at[0]
    return ramp(0.032, 0.026, np.abs(q[..., 0])) * ramp(0.842, 0.848, q[..., 1]) * ramp(0.878, 0.872, q[..., 1]) * (q[..., 2] > 0.0)


def _head(p):
    """"Bald, the skull near the skin": the head is not bare bone, and by the moon so white a crown was seen before the man was, a lamp on a dark coat. A breath of
    the grey-green lies over the vault, the temples and the jaw; the brow and the cheekbones are the bone's yellow-white still, and no gleam is lost."""
    q, _ = p.at
    x = np.abs(q[..., 0])
    bald = np.maximum(ramp(0.846, 0.856, q[..., 1]), ramp(0.800, 0.812, q[..., 1]) * ramp(0.060, 0.052, x) * (q[..., 2] > 0.01)) * (1.0 - _teeth(p))
    bone = np.maximum(p.ball(BROW, (0.045, 0.013, 0.050)), np.maximum(*(p.ball((s * CHEEK[0], *CHEEK[1:]), 0.016) for s in (-1, 1))))
    skin = bald * (1.0 - 0.8 * bone)
    p.dye(ROT, 0.34, skin)
    p.light(0.86, skin * ramp(0.50, 0.68, p.L), about=0.84)


def _picture(p):
    """“The putrid, dripping eidolon” (The Outsider), whose flesh is "grey-green going brown and black where it is eaten" (its sheet): it came rose and raw red on
    the thighs, the knees, the forearms and the throat, as if laid open an hour ago, and is turned to that, each place as light and as dark as it was. The head is
    "bald, the skull near the skin", and came as bare white bone, which by the moon was seen before the man was: a breath of the grey-green lies over the vault,
    the temples and the jaw. The brow and the cheekbones are the bone's yellow-white still, and the teeth, the coat and every hole are as they came."""
    _flesh(p)
    _head(p)


MENDED = {'the_outsider': _picture}
