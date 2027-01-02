"""
What is lit of itself on the eldritch ghoul (tools/creatures/wear_lit.py, wear_skins.py): the third eye its painter opens in the brow, and the void green
that seeps from its hide. It comes out of the cracks that are on the generator's own picture: where a narrow place is darker than all about it, in patches
of the hump and the shoulders and about the third eye, as bright as the crack is deep, and a little of it falls on the edges. The ghoul itself is lit by
nothing but its eyes (src/data/eyeLights.ts).
"""

import numpy as np
from scipy.ndimage import gaussian_filter, grey_closing

from wear_retouch import ramp

BROW = np.array([-0.01, 1.31, 0.8])  # the anchor of its module
OWN = (0.094, 1.243, 0.807), (-0.112, 1.230, 0.810)  # the anchors of its own two eyes, about which nothing but their red is seen
VOID_GREEN = np.array([0x2b, 0xff, 0xa0]) / 255
WIDTHS = 11, 25  # texels: what is narrower and darker than what lies to both sides of it is a crack (600 texels to the metre)
DEEP = 0.28, 1.25  # in the logarithm, how much darker than that it is where a crack begins, and where it is at its deepest


def _seeps(q, n):
    """Where on the body the light finds its way out, 0..1: the hump and the shoulders from above, in patches, and about the third eye, but in none of the three."""
    x, y, z = q.T
    patches = 0.5 + (np.sin(9.1 * x + 1.3) * np.sin(7.7 * y + 11.0 * z) + np.sin(17.0 * x - 5.0 * z + 2.1) * np.sin(13.0 * z + 6.0 * y)) / 3.0
    back = ramp(1.22, 1.40, y) * ramp(0.52, 0.40, z) * ramp(-0.25, 0.25, n[:, 1]) * ramp(0.34, 0.52, patches)
    far = np.linalg.norm(q - BROW, axis=1)
    own = np.min([np.linalg.norm(q - eye, axis=1) for eye in np.array(OWN)], axis=0)
    return np.maximum(back, ramp(0.24, 0.08, far) * ramp(0.050, 0.080, own)) * ramp(0.036, 0.046, far)


def _cracked(rgb, on, q, n):
    """The picture with the light in its cracks."""
    light = gaussian_filter(rgb @ np.array([0.299, 0.587, 0.114]), 0.8) + 0.015
    deep = np.max([ramp(*DEEP, np.log(grey_closing(light, (w, w)) / light)) for w in WIDTHS], axis=0)
    where = np.zeros(on.shape)
    where[on] = _seeps(q, n)
    deep = deep * where
    fallen = np.minimum(1.0, gaussian_filter(deep, 5.0) * 2.2) * where
    out = rgb + (rgb * (0.55 + 0.9 * VOID_GREEN) + 0.10 * VOID_GREEN - rgb) * (0.75 * fallen)[..., None]
    return np.clip(out + (VOID_GREEN * (0.24 + 0.76 * deep)[..., None] - out) * ramp(0.05, 0.45, deep)[..., None], 0.0, 1.0)


def _seeping(rgb, pos, way):
    """How far a crack is lit: by how much greener it is than any hide."""
    return 0.66 * ramp(0.06, 0.34, rgb[:, 1] - rgb[:, 0]) * ramp(0.0, 0.10, rgb[:, 1] - rgb[:, 2])


EYES = {'eldritch': [(BROW, 0.036)]}
DROPPED = {'eldritch': ...}  # (the straight lines of light on the shipped page)
OVER = {'eldritch': _cracked}
LIT = {'eldritch': _seeping}
