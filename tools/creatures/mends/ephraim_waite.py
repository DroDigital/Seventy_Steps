"""
Asenath Waite's picture, whose body Ephraim has (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import os

import numpy as np
from scipy.ndimage import map_coordinates

from wear_retouch import HERE, ramp

LEFT, RIGHT = np.array([0.0223, 0.9136], np.float32), np.array([-0.0194, 0.9128], np.float32)  # the middle of each eye, across and up
EYE = np.array([0.0115, 0.0072], np.float32)  # how far an eye and its lids reach from there


def _near(tri, middle):
    """The triangles of the face about a place, from the hindmost to the foremost."""
    mid = tri.mean(1)
    some = np.flatnonzero((np.abs(mid[:, :2] - middle) < EYE * 2.2).all(1) & (mid[:, 2] > 0.05))
    return some[np.argsort(mid[some, 2])]


def _ephraim(p):
    """“old Ephraim's soul glaring out of that she-devil's eyes” (The Thing on the Doorstep): one soul, one glare. Her right eye came a pale milky blue and
    her left one dark and set: the left one, turned about, is on both, and their whites, which lay in a painted shade, are lifted out of it, for the glare is
    what is seen of her across a dark room. All else is as it came."""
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
        p.light(1.22, p.ball((*middle, 0.082), (0.0085, 0.0052, 0.02), 0.3) * ramp(0.45, 0.62, p.L))


MENDED = {'ephraim_waite': _ephraim}
