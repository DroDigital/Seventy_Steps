"""
Pieces Tripo AI made apart brought to one look (the author, 2026-12-24: "Ensure color consistency across components, particularly for models comprising
multiple parts"): each piece keeps its own texture, and what differs from piece to piece for no reason of the body's, the colour of the light each was
generated under, is balanced out, as a photographer balances the white of pictures taken in different rooms. `cast` tells a piece's own; `matched`
brings colours from one cast toward another, their lights and darks kept and every hue in them turned alike, so a red stays the red it was beside a grey.
"""

from __future__ import annotations

import numpy as np

from tripo_colours import luma


def cast(colours, low=0.15, high=0.9):
    """The colour a piece leans to: the median of its points' colours each at one brightness (its darkest and its lightest told little by, left out)."""
    c = np.asarray(colours, float)
    lum = luma(c)
    a, b = np.quantile(lum, [low, high])
    on = (lum >= a) & (lum <= b) & (lum > 0.02)
    c = np.median(c[on] / lum[on, None], axis=0)
    return c / luma(c)


def matched(c, have, want, share=1.0):
    """Colours of a piece that leans to `have` brought `share` of the way to lean to `want`, each as light as it was."""
    c = np.asarray(c, float)
    out = c * (np.asarray(want, float) / np.maximum(have, 0.05)) ** share
    return out * (luma(c) / np.maximum(luma(out), 1e-4))[:, None]
