"""
Asenath Waite's picture, whose body Ephraim has (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import os

import numpy as np
from scipy.ndimage import map_coordinates

from wear_retouch import HERE, lab, ramp

LEFT, RIGHT = np.array([0.0223, 0.9136], np.float32), np.array([-0.0194, 0.9128], np.float32)  # the middle of each eye, across and up
EYE = np.array([0.0115, 0.0072], np.float32)  # how far an eye and its lids reach from there
WHITE = (240, 232, 206)  # of her eyes: old ivory, no pink in it
CATCH = np.array([-0.0013, 0.0013], np.float32), 0.0013  # the light each iris has caught: where on it, and how large
SALLOW = (148, 118, 98)  # her skin


def _near(tri, middle):
    """The triangles of the face about a place, from the hindmost to the foremost."""
    mid = tri.mean(1)
    some = np.flatnonzero((np.abs(mid[:, :2] - middle) < EYE * 2.2).all(1) & (mid[:, 2] > 0.05))
    return some[np.argsort(mid[some, 2])]


def _ephraim(p):
    """“old Ephraim's soul glaring out of that she-devil's eyes”, “the same blazing vision” (The Thing on the Doorstep): one soul, one glare. Her right eye came a
    pale milky blue and her left one dark and set: the left one, turned about, is on both, and their whites, which lay pink in a painted shade, are lifted
    out of it, and each iris has caught a light, for the glare is what is seen of her across a dark room. And she came as ruddy as a farmer's wife who was
    never “quite human”: a third of the red is out of her face, her neck and her hands, which came redder still. Every line and light of them is as it was."""
    from wear_anew import raster  # (it asks for wear_retouch.py itself)

    h, w = p.L.shape
    body = np.load(os.path.join(HERE, 'build', p.piece, 'body.npz'))
    P, T, uv = body['P'].astype(float) / float(body['P'][:, 1].max()), body['T'], body['UV'].astype(float)
    tri, uv = P[T], uv if uv.ndim == 3 else uv[T]
    texel = np.stack([uv[..., 0] * w, (1.0 - uv[..., 1]) * h], -1)
    left, right = _near(tri, LEFT), _near(tri, RIGHT)

    grain = 6000  # the left eye as it is seen from before it: where in the picture each spot of it lies
    size = np.ceil(EYE * 3.0 * grain).astype(int)
    on, share = raster((tri[left][..., :2] - LEFT) * grain + size / 2, tuple(size))
    seen = np.einsum('hwk,hwkd->hwd', share, texel[left][on])

    low = np.floor(texel[right].min((0, 1))).astype(int)
    wide = np.ceil(texel[right].max((0, 1))).astype(int) - low
    on, share = raster(texel[right] - low, tuple(wide))
    at = np.einsum('hwk,hwkd->hwd', share, tri[right][on])
    much = ramp(1.0, 0.7, np.linalg.norm((at[..., :2] - RIGHT) / EYE, axis=-1)) * (on >= 0)
    y, x = np.nonzero(much > 0.004)
    spot = (at[y, x, :2] - RIGHT) * np.array([-1.0, 1.0]) * grain + size / 2 - 0.5
    from_ = np.stack([map_coordinates(seen[..., k], spot.T[::-1], order=1, mode='nearest') for k in (1, 0)]) - 0.5
    much, y, x = much[y, x], y + low[1], x + low[0]
    for band in (p.L[..., None], p.ab):
        for k in range(band.shape[-1]):
            band[y, x, k] += (map_coordinates(band[..., k], from_, order=1) - band[y, x, k]) * much
    for middle in (LEFT, RIGHT):  # (and what is white of them is white)
        white = p.ball((*middle, 0.082), (0.0085, 0.0052, 0.02), 0.3) * ramp(0.42, 0.58, p.L)
        p.light(1.36, white).dye(WHITE, 0.9, white)
        gleam = p.ball((*(middle + CATCH[0]), 0.083), (CATCH[1], CATCH[1], 0.02), 0.5)
        p.over(0.95, lab(np.array(WHITE, np.float32))[1:], gleam)

    q = p.at[0]
    bare = np.maximum(ramp(0.792, 0.800, q[..., 1]) * (np.abs(q[..., 0]) < 0.075), ramp(0.262, 0.270, np.abs(q[..., 0])))
    skin = bare * p.hue(36, 52) * ramp(0.018, 0.035, p.strength) * ramp(0.26, 0.40, p.L)
    for middle in (LEFT, RIGHT):
        skin = skin * (1.0 - p.ball((*middle, 0.082), (0.0095, 0.0058, 0.02), 0.3))
    p.dye(SALLOW, 0.50 + 0.18 * ramp(0.15, 0.20, np.abs(q[..., 0])), skin)


MENDED = {'ephraim_waite': _ephraim}
