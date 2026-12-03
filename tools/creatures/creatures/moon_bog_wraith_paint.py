"""
The moon-bog wraith's page (docs/creature_models/moon_bog_wraith.md). The tale's "strange airy beings in white", their "waving
translucent arms", and nothing of a face: the gown is a pale cloth of long threads, greyer and thinner toward its hems and edges (how
much of it is there is the ribbon's own veil; the page only greys it); the arms are paler and thinner still, their last quarter lit of
itself in the sprite's cold green; where a face would be is that light alone, two hollows in it. Each ribbon has its rectangle of the
page (formkit.layout): across it is x, along it (from where it hangs to its tip) is y.
"""

from __future__ import annotations

import numpy as np

CLOTH = np.array([212, 210, 204], float) / 255  # the sprite's lightest (#d4d2d0), a shade toward grey-green
FOLD = np.array([146, 145, 137], float) / 255  # its mid (#929189)
SHADOW = np.array([86, 90, 74], float) / 255  # its shadow (#565a4a)
SKIN = np.array([226, 228, 222], float) / 255
GREEN = np.array([43, 255, 160], float) / 255  # the art's #2BFFA0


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
        if r.light:  # where a face would be: the cold light, two hollows in it
            hollow = np.exp(-(((X - 0.32) / 0.11) ** 2 + ((Y - 0.42) / 0.10) ** 2)) + np.exp(-(((X - 0.68) / 0.11) ** 2 + ((Y - 0.42) / 0.10) ** 2))
            fade = np.clip(edge * 2.2, 0, 1) * np.clip((1 - Y) * 2.5, 0, 1)
            col = GREEN[None, None] * (0.75 + 0.25 * fade[..., None]) * (1 - 0.65 * hollow[..., None])
            g = np.clip(fade * (1 - 0.8 * hollow), 0, 1) * 0.95
        else:
            threads = _threads(rng, w, max(8, w // 2))[None, :] * 0.06 + rng.normal(0, 0.025, (h, w))
            base = SKIN if r.part.startswith('arm') and r.name.startswith('arm') else CLOTH
            fold = np.clip(0.85 * (1 - edge) ** 1.6 + 0.4 * Y ** 1.5, 0, 1)  # greyer toward its edges and its hem: its folds (look pass 1)
            col = base[None, None] * (1 - fold[..., None]) + FOLD[None, None] * fold[..., None]
            col = col + threads[..., None]
            col = col * (1 - 0.35 * np.clip(Y - 0.75, 0, 1)[..., None]) + SHADOW[None, None] * 0.35 * np.clip(Y - 0.75, 0, 1)[..., None]
            g = np.zeros((h, w))
            if r.glow > 0:  # a hand: its last share lit of itself, brightest at the fingertips
                t = np.clip((Y - (1 - r.glow)) / r.glow, 0, 1)
                col = col * (1 - t[..., None]) + GREEN[None, None] * t[..., None]
                g = t ** 0.8 * 0.85
        rgb[y0:y1, x0:x1] = np.clip(col, 0, 1)
        glow[y0:y1, x0:x1] = g
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
