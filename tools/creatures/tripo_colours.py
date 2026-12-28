"""
A Tripo piece's own colours on a body's page (the author, 2026-12-24: "why are you never using the original tripo-made textures and just decimate/bake
them?"): each texel takes the colour the piece was generated with where it lies, and three things alone are put right, none of them a hue: the light the
generator painted in, one flank lit and the other in shade, is evened (`evened`); its highlights are held down, so that no lamp burns them white; and the
piece is brought to the brightness asked, so that pieces made apart lie on one body. What a creature's tale asks beyond that is its own module's to lay over.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

LUMA = np.array([0.299, 0.587, 0.114])


def luma(c):
    return np.asarray(c, float) @ LUMA


def evened(cloud, reach, share, seed=5, most=4000, k=32):
    """The cloud's colours with `share` of their broad light and dark taken out: each point against the mean of what lies within about `reach` metres
    of it and faces its way."""
    p, n, c = np.asarray(cloud[0], float), np.asarray(cloud[1], float), np.asarray(cloud[2], float)
    if not len(p):  # (a patch of a page with nothing of this on it: wear_paint.py)
        return c
    lum = luma(c)
    pick = np.random.default_rng(seed).permutation(len(p))[:most]
    d, i = cKDTree(np.concatenate([p[pick], n[pick] * reach], 1)).query(np.concatenate([p, n * reach], 1), k=min(k, len(pick)))
    w = np.exp(-(d / reach) ** 2) + 1e-6
    broad = (lum[pick][i] * w).sum(1) / w.sum(1)
    return c * ((np.median(broad) / np.maximum(broad, 0.02)) ** share)[:, None]


def held(c, knee, top):
    """Colours whose brightness is bent over above `knee`, so that it never passes `top`; their hues kept."""
    lum = luma(c)
    room = top - knee
    bent = np.where(lum > knee, knee + room * (1.0 - np.exp(-(lum - knee) / room)), lum)
    return c * (bent / np.maximum(lum, 1e-4))[:, None]


def own(p, n, cloud, middle, reach=0.35, share=0.8, knee=1.5, top=2.2, rich=1.0, facing=0.03, k=3):
    """The generated colour at each texel, its middle brightness brought to `middle`, its highlights bent over from `knee` to `top` times that; `rich`
    times as strong in colour. Also how light it is against its middle (about one), and where on the piece as generated it lies."""
    even = evened(cloud, reach, share)
    d, i = cKDTree(np.concatenate([cloud[0], cloud[1] * facing], 1)).query(np.concatenate([p, n * facing], 1), k=k)
    w = 1.0 / (d + 0.0015) ** 2
    w /= w.sum(1, keepdims=True)
    c = (even[i] * w[:, :, None]).sum(1) * (middle / max(float(np.median(luma(even))), 1e-3))
    grey = luma(c)[:, None]
    c = np.clip(grey + (c - grey) * rich, 0.0, None)
    c = held(c, knee * middle, top * middle)
    return c, luma(c) / middle, (np.asarray(cloud[3])[i] * w[:, :, None]).sum(1)
