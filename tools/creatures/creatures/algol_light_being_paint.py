"""
The Brother of Light's page (docs/creature_models/algol_light_being.md). "My brother of light", "the luminous one", "a luminous thing":
the tale gives it no colour, so it is white, plain light with nothing added (decided 2026-12-06: the sprite's green is gone). Every texel
of every strand is white and lit of itself; how much of a strand is there is the ribbon's own veil, and a strand is only a little less
bright toward its sides and its tip, so it has a middle. Each ribbon has its rectangle of the page (formkit.layout): across it is x,
along it (from the heart to its tip) is y.
"""

from __future__ import annotations

import numpy as np

WHITE = np.array([255, 255, 255], float) / 255
SOFT = np.array([232, 232, 232], float) / 255  # its sides and tip: still white, a little less of it


def paint(ribs, page, skin='base', seed=3):
    """The page's colour (S, S, 3) in 0..1, how far each texel is lit of itself (S, S), and which texels any ribbon covers."""
    rgb = np.zeros((page, page, 3))
    glow = np.zeros((page, page))
    mask = np.zeros((page, page), bool)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0 = int(round(u0 * page - 0.5)), int(round(v0 * page - 0.5))
        x1, y1 = int(round(u1 * page + 0.5)), int(round(v1 * page + 0.5))
        w, h = x1 - x0, y1 - y0
        X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        middle = np.clip((1.0 - np.abs(X - 0.5) * 2) * 1.6, 0, 1) * (1.0 - 0.5 * Y ** 2)
        rgb[y0:y1, x0:x1] = WHITE[None, None] * middle[..., None] + SOFT[None, None] * (1 - middle[..., None])
        glow[y0:y1, x0:x1] = 0.75 + 0.25 * middle  # all of it lit of itself, its middle the most
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
