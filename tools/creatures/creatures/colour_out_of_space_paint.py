"""
The Colour's page (docs/creature_models/colour_out_of_space.md). The tale names no hue ("it was only by analogy that they called it
colour at all"), so the hue is the game's own for it, kept (docs/CREATURE_REVIEWS.md, decided 2026-12-06): the magenta of its blows
(data/bossAttackTheme.ts), paler toward the axis where it is densest, deepening to violet where it thins, with threads of the green
accent of its aura (data/bossAuras.ts) run through it: "hectic and prismatic variants of some diseased, underlying primary tone".
All of it is lit of itself: it is "luminous", "a phosphorescent mist". Each ribbon has its rectangle of the page (formkit.layout):
across it is x (a sheet's axis side first), along it (from its foot to its tip) is y.
"""

from __future__ import annotations

import numpy as np

PALE = np.array([0xF0, 0xC0, 0xE0], float) / 255  # the core of its blows
MAGENTA = np.array([0xE0, 0x20, 0x90], float) / 255  # their line
VIOLET = np.array([0x80, 0x20, 0xC0], float) / 255  # what they do to the mind
GREEN = np.array([0.40, 0.76, 0.62])  # its aura's accent


def _threads(rng, w, n):
    cols = rng.normal(0.0, 1.0, n)
    return np.interp(np.linspace(0, n - 1, w), np.arange(n), cols)


def paint(ribs, page, skin='base', seed=11):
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
        X, Y = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
        stream = r.part == 'stream'
        dense = (1.0 - np.abs(X - 0.5) * 2) if stream else (1.0 - X)  # densest along a current's middle, and at a sheet's axis side
        thin = np.clip(0.55 * (1 - dense) + 0.6 * Y ** 1.4, 0, 1)  # thinner outward and toward its tip
        core = np.clip(dense ** 2.2 * (1 - 0.7 * Y), 0, 1)
        col = MAGENTA[None, None] * (1 - thin[..., None]) + VIOLET[None, None] * thin[..., None]
        col = col * (1 - 0.75 * core[..., None]) + PALE[None, None] * 0.75 * core[..., None]
        swirl = np.sin(Y * (9 + 5 * rng.random()) + 4.0 * X + rng.random() * 6.3) * 0.5 + 0.5  # bands that wind up it
        col = col * (0.82 + 0.18 * swirl[..., None])
        strands = _threads(rng, w, max(6, w // 3))[None, :] + 0.6 * np.sin(Y * 17 + rng.random() * 6.3)
        green = np.clip((strands - 0.85) * 2.2, 0, 1) * (0.45 + 0.55 * Y)  # a few threads of the accent, more toward the tips
        col = col * (1 - green[..., None]) + GREEN[None, None] * green[..., None]
        col = col + rng.normal(0, 0.03, (h, w))[..., None]
        rgb[y0:y1, x0:x1] = np.clip(col, 0, 1)
        glow[y0:y1, x0:x1] = 1.0  # all of it is lit of itself
        mask[y0:y1, x0:x1] = True
    return rgb, glow, mask
