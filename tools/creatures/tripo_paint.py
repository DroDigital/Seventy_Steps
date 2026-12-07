"""
The page of a body generated with Tripo AI (tripo.py): Tripo's own texture found again on the baked mesh, texel by texel (tripo.Body.colour),
then brought to its kin's colours. Father Dagon and Mother Hydra are one kind ("Father Dagon an' Mother Hydra what we all come from onct",
"The Shadow over Innsmouth"), so both are given that kind's hide as the tale gives it: "their predominant colour was a greyish-green, though
they had white bellies. They were mostly shiny and slippery". Each hue is swung `pull` of the way to the hide's greyish green and its colour
strength held to `most`, so what Tripo painted inside it (the scales' darks and lights, the bruises, the pale belly) is kept and the two read
as one kin side by side; what a creature names in `keep` (a red gill, the mouth's inside) keeps its own hue. A creature's `<id>_paint.py`
calls `kin`, and paints its eyes with `eyes`.
"""

from __future__ import annotations

import numpy as np

HIDE = np.array([0.40, 0.45, 0.38])  # "a greyish-green": the hue both are swung to
E1 = np.array([np.sqrt(0.5), -np.sqrt(0.5), 0.0])  # the plane of colour about the greys (render/spriteTone.ts)
E2 = np.array([1.0, 1.0, -2.0]) / np.sqrt(6.0)


def luma(c):
    return np.asarray(c) @ np.array([0.2126, 0.7152, 0.0722])


def ramp(lo, hi, v):
    return np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)


def _plane(rgb):
    m = rgb.mean(-1, keepdims=True)
    v = rgb - m
    return m, v @ E1, v @ E2


def kin(rgb, pull=0.8, most=0.12, keep=None):
    """`rgb` (..., 3) with each hue swung `pull` of the way to HIDE's and its strength held under `most`; `keep` (...,), 0..1, spared."""
    m, x, y = _plane(rgb)
    to = np.arctan2(HIDE @ E2, HIDE @ E1)
    a = np.arctan2(y, x)
    d = (to - a + np.pi) % (2 * np.pi) - np.pi
    k = pull * (1.0 if keep is None else 1.0 - np.clip(keep, 0, 1))
    a = a + d * k
    c = np.hypot(x, y)
    c = c + (np.minimum(c, most) - c) * (1.0 if keep is None else 1.0 - np.clip(keep, 0, 1))
    v = (np.cos(a) * c)[..., None] * E1 + (np.sin(a) * c)[..., None] * E2
    return np.clip(m + v, 0.0, 1.0)


def reds(rgb):
    """How strongly a colour is a red or a pink of flesh (a gill's, a mouth's): 0..1."""
    m, x, y = _plane(rgb)
    a = np.arctan2(y, x)
    red = np.arctan2(np.array([0.6, -0.3, -0.3]) @ E2, np.array([0.6, -0.3, -0.3]) @ E1)
    d = np.abs((a - red + np.pi) % (2 * np.pi) - np.pi)
    return ramp(0.7, 0.35, d) * ramp(0.05, 0.12, np.hypot(x, y))


def eyes(col, glow, surf, centres, radius, glass, pupil=None, look=(0.0, 0.0, 1.0), shine=0.5):
    """Lidless eyes, bulging: each ball (`centres`: its middle, `radius`) painted `glass` over the texture's, a wet light at its top
    that keeps `shine` of its own light (a glassy eye catches whatever light there is: the game's lantern, the sea's), and a dark
    `pupil` if given."""
    p, n = surf.pos, surf.nrm
    for c in centres:
        c = np.asarray(c, float)
        d = np.linalg.norm(p - c, axis=-1)
        ball = surf.mask & (d < radius)
        to = (p - c) / np.maximum(d[..., None], 1e-9)
        lit = 0.75 + 0.25 * ramp(-0.5, 0.8, n[..., 1])
        col = np.where(ball[..., None], glass * lit[..., None], col)
        if pupil is not None:
            col = np.where((ball & (to @ np.asarray(look) > 0.8))[..., None], pupil, col)
        wet = ball & (to @ np.array([0.0, 0.6, 0.8]) > 0.93)
        col = np.where(wet[..., None], np.ones(3) * 0.92, col)
        glow = np.where(wet, shine, glow)
        rim = surf.mask & (d >= radius) & (d < radius * 1.25)
        col = np.where(rim[..., None], col * 0.6, col)
    return col, glow
