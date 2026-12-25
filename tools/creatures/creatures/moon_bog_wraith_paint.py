"""
The moon-bog wraith's page (docs/creature_models/moon_bog_wraith.md). The tale's "strange airy beings in white", their "waving
translucent arms", and nothing of a face: the gown is a pale cloth of long threads, greyer and thinner toward its hems and edges (how
much of it is there is the ribbon's own veil; the page only greys it); the arms are paler and thinner still. Nothing of it is lit of
itself: the tale gives them no light, and the sprite's cold green and its light where a face would be are gone (2026-12-04, the
author: "don't invent anything"). Each ribbon has its rectangle of the page (formkit.layout): across it is x, along it (from where it
hangs to its tip) is y.
"""

from __future__ import annotations

import numpy as np

CLOTH = np.array([224, 223, 218], float) / 255  # white ("white-clad"): the sprite's lightest (#d4d2d0) lifted toward it, its green taken out
FOLD = np.array([146, 145, 137], float) / 255  # its mid (#929189)
SHADOW = np.array([88, 88, 84], float) / 255  # its shadow (#565a4a), its green taken out
SKIN = np.array([226, 228, 222], float) / 255


def _threads(rng, w, n=24):
    """A cloth's long threads: a brightness for each column, a few strands lighter or darker."""
    cols = rng.normal(0.0, 1.0, n)
    x = np.linspace(0, n - 1, w)
    return np.interp(x, np.arange(n), cols)


def paint(ribs, page, skin='base', seed=7):
    """The page's colour (S, S, 3) in 0..1, how far each texel is lit of itself (S, S), and which texels any ribbon covers."""
    rgb = np.zeros((page, page, 3))
    glow = np.zeros((page, page))
    mask = np.zeros((page, page), bool)
    rng = np.random.default_rng(seed)
    for r in ribs:
        u0, v0, u1, v1 = r.uv
        x0, y0 = int(round(u0 * page - 0.5)), int(round(v0 * page - 0.5))
        x1, y1 = int(round(u1 * page + 0.5)), int(round(v1 * page + 0.5))
        w, h = x1 - x0, y1 - y0
        across = (np.arange(w) + 0.5) / w
        along = (np.arange(h) + 0.5) / h
        X, Y = np.meshgrid(across, along)
        edge = 1.0 - np.abs(X - 0.5) * 2  # 1 in the middle of the strip, 0 at its sides
        threads = _threads(rng, w, max(8, w // 2))[None, :] * 0.06 + rng.normal(0, 0.025, (h, w))
        base = SKIN if r.part.startswith('arm') and r.name.startswith('arm') else CLOTH
        fold = np.clip(0.85 * (1 - edge) ** 1.6 + 0.4 * Y ** 1.5, 0, 1)  # greyer toward its edges and its hem: its folds (look pass 1)
        col = base[None, None] * (1 - fold[..., None]) + FOLD[None, None] * fold[..., None]
        col = col + threads[..., None]
        col = col * (1 - 0.35 * np.clip(Y - 0.75, 0, 1)[..., None]) + SHADOW[None, None] * 0.35 * np.clip(Y - 0.75, 0, 1)[..., None]
        g = np.zeros((h, w))  # nothing of it is lit of itself
        rgb[y0:y1, x0:x1] = np.clip(col, 0, 1)
        glow[y0:y1, x0:x1] = g
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
