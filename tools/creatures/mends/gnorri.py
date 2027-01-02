"""
The gnorri's two pictures (tools/creatures/wear_retouch.py): the brute, and the fan it wears on both forearms.
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

SEA = (70, 116, 86)  # greener than it should read: the moon lays its own blue over it
BONE = (196, 186, 146)
# the plate's two great sockets, the body one high: the middle of what fills each, how far that reaches, and where the eye in it lies
SOCKETS = (((0.048, 0.628, 0.200), (0.021, 0.040, 0.040), (0.052, 0.631, 0.203)), ((-0.068, 0.606, 0.212), (0.018, 0.028, 0.036), (-0.072, 0.610, 0.213)))


def _bone(p):
    """How far each texel is of the plate of bone, its spikes and the pale patches of its back: what came yellow."""
    return p.hue(98, 62) * ramp(0.026, 0.050, p.strength) * ramp(0.24, 0.42, p.L)


def _plate(p):
    """And how far of the plate over its face alone."""
    x, y, z = np.moveaxis(p.at[0], -1, 0)
    return ramp(0.159, 0.206, z) * ramp(0.670, 0.610, y) * ramp(0.118, 0.088, np.abs(x)) * ramp(0.445, 0.460, y)


def _eyes(p):
    """The plate's sockets came filled with rubble, blind; the sheet has “two dark sockets” in it, and a small wet eye in each: black, one pale glint on it."""
    black = np.zeros(2, np.float32)
    for middle, wide, eye in SOCKETS:
        dark = p.ball(middle, wide, 0.4)
        p.over(0.30 * p.L, 0.5 * p.ab, dark)
        p.over(0.13, black, p.ball(eye, 0.017, 0.3))
        p.over(0.80, np.array([-0.030, 0.010], np.float32), p.ball(np.add(eye, (0.0, 0.006, 0.004)), 0.0062, 0.5))


def _body(p):
    """“the bearded and finny Gnorri” of “the twilight sea” (Through the Gates of the Silver Key): the generator had painted it slate blue and as if the light came
    from its left alone, so that by moon one half of it went into the ground's own blue and the other, with the arm that strikes, into the night. The dark of it is
    brought up to the light of the rest, its gleams stay as they came, and it is sea-green; the bone stays the bone it came, and the plate over the face, which
    went half blue on the brow and brown on its right, is bone all over: the pale face it is known by from afar."""
    plate = _plate(p)
    bone, came = np.maximum(_bone(p), plate), p.L
    p.evened(0.52, 0.80, 1.0 - bone, wide=0.20, most=2.0)
    p.L = came + np.maximum(p.L - came, 0.0) * ramp(0.95, 0.60, came)
    p.dye(SEA, 0.60, 1.0 - bone)
    p.evened(0.66, 0.6, plate, wide=0.07, most=1.6).dye(BONE, 0.7, plate)
    _eyes(p)


def _fin(p):
    """The same hide."""
    p.light(1.25, about=0.5).dye(SEA, 0.60, 1.0 - _bone(p))


MENDED = {'gnorri': _body, 'gnorri_fin': _fin}
