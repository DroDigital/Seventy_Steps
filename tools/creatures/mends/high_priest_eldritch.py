"""
The High-Priest's own hide (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np
from scipy.ndimage import distance_transform_edt
from scipy.spatial import cKDTree

from wear_retouch import ramp

HIDE = (198, 191, 180)  # greyish-white, and no colder than the generator had it
CLEAN = ('high_priest_eldritch', 180, (-0.14, 0.14, 0.28, 0.54), 0)  # its broad back, on which no shade was painted


def _broad(p, on, wide=0.03):
    """The light of the body about each texel of `on`; between the islands of the picture that of the nearest edge."""
    out = np.ones(p.L.shape, np.float32)
    some = np.flatnonzero((on & p.laid).ravel())
    out.ravel()[some] = p._about(p._bands()[0], some, wide)[:, 0]
    return out[tuple(distance_transform_edt(~p.laid, return_distances=False, return_indices=True))]


def _fringed(p, silk):
    """Where the hem of its own yellow silk hung over its shoulders with a dark fringe: the cloth's corners and what is no farther than the fringe from them."""
    q = p.at[0]
    here = p.laid & (q[..., 1] > 0.40) & (q[..., 1] < 0.60) & (q[..., 2] > 0.02)
    cloth = here & (silk > 0.5)
    far = np.full(p.L.shape, 9.0, np.float32)
    far[here] = cKDTree(q[cloth][::3]).query(q[here], workers=-1)[0]
    near = ramp(0.058, 0.044, far[tuple(distance_transform_edt(~p.laid, return_distances=False, return_indices=True))])
    hem = 0.524 + 0.83 * (q[..., 0] - 0.092)  # (over its left shoulder, which both of them are of, as high as the fringe hangs: threads are not told from hide by their colour)
    return np.maximum(near, ramp(-0.014, -0.004, q[..., 1] - hem) * ramp(0.05, 0.07, q[..., 0]) * ramp(-0.01, 0.01, q[..., 2]) * ramp(0.68, 0.66, q[..., 1]))


def _priest_hide(p):
    """“one of the greyish-white paws” (The Dream-Quest of Unknown Kadath): the paws came dark and the belly a reddish brown. And between the breast and the forelimbs, that lay
    close on it and stand well out from it here, the generator had painted their shade all but black: its back's hide is laid on there, and where the
    fringe of its own silk hung, for it wears the mask of the first body, and its shoulders came out from under it."""
    q, _ = p.at
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    hue = np.degrees(np.arctan2(p.ab[..., 1], p.ab[..., 0]))
    silk = ramp(82, 88, hue) * ramp(0.026, 0.036, p.strength)
    robe = ramp(0.060, 0.080, p.strength) * ramp(0.30, 0.25, y)
    hide = (1.0 - silk) * (1.0 - robe) * ramp(0.20, 0.23, y) * ramp(0.68, 0.60, y)
    paws = hide * ramp(0.13, 0.18, z) * ramp(0.14, 0.18, x) * ramp(0.50, 0.44, y)
    broad = _broad(p, hide > 0.01)
    skin = hide * (1.0 - paws)
    fringe = _fringed(p, ramp(74, 80, hue) * ramp(0.040, 0.055, p.strength))
    fringe = np.maximum(fringe, ramp(0.060, 0.075, p.strength))  # (and all of its own robe, which this body does not wear: corners of the hide's islands lie over the robe's in the picture)
    cold = ramp(0.014, 0.004, p.ab[..., 1])  # (bluish, in what was shade)
    pit = skin * ramp(0.06, 0.08, x) * ramp(0.19, 0.16, x) * ramp(0.44, 0.47, y) * ramp(0.58, 0.55, y) * ramp(0.10, 0.13, z)  # where the forelimb leaves the breast
    gash = skin * np.maximum.reduce([p.ball((0.197, 0.504, 0.153), 0.060, soft=0.4), p.ball((0.232, 0.576, 0.080), 0.058, soft=0.35), p.ball((0.188, 0.566, 0.105), 0.045, soft=0.4)])  # (the lit edge of that crease, and the crease over the forelimb, which the longer limb has in the middle of its shoulder)
    black = np.maximum.reduce([skin * ramp(0.44, 0.30, broad), fringe, pit * ramp(0.018, 0.010, p.ab[..., 1]), gash])
    p.evened(0.60, 0.80, paws, wide=0.05, most=2.8)
    p.evened(0.62, 0.90, skin * ramp(0.58, 0.44, broad), wide=0.05, most=3.5)
    p.evened(0.65, 0.45, skin, wide=0.08, most=1.8)
    p.light(1.06, hide, about=0.62)
    p.L = np.where(hide > 0.0, np.minimum(p.L, 0.80 + 0.3 * (p.L - 0.80)), p.L)  # (the rim of a crease, lifted with it, was a white gash)
    light, colour = p.covered(black > 0.004, CLEAN, np.array([0.0, -1.0, 0.0]), even=0.15)
    p.over(light * (0.62 / 0.70), colour, black)
    p.dye(HIDE, np.clip(0.45 + 0.45 * np.maximum(ramp(0.028, 0.044, p.strength), cold), 0.0, 1.0), np.maximum(hide, fringe))
    _margins(p, hide)


def _margins(p, hide):
    """Beside some of the hide's islands the picture is black where no triangle of the generator's lies, and the corners of a few of this body's do: a black
    tick stood on each of its forelimbs. What lies out there is the hide of the nearest edge."""
    far, beside = distance_transform_edt(~p.laid, return_indices=True)
    edge = tuple(distance_transform_edt(~(p.laid & (hide > 0.9) & (p.L > 0.5)), return_distances=False, return_indices=True))
    bare = ~p.laid & (far < 32) & (hide > 0.9) & (p.L < 0.75 * np.minimum(p.L[edge], p.L[tuple(beside)]))  # (not about what is dark itself)
    p.L = np.where(bare, p.L[edge], p.L)
    p.ab = np.where(bare[..., None], p.ab[edge], p.ab)


MENDED = {'high_priest_eldritch': _priest_hide}
