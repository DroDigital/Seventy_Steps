"""
Nodens and the one hank his hair and beard are laid of (tools/creatures/wear_retouch.py).
"""

from __future__ import annotations

import numpy as np

from wear_retouch import ramp

HOARY = (186, 183, 172)  # an old man's grey, a little warm
WEED = (104, 116, 84)
LOCKS = (170, 170, 156)  # the two as they are seen together on the locks over his head


def _along(p, values, round_, down):
    """What `values` are about each place of the hank: their mean over `round_` degrees about it and `down` of its length."""
    from scipy.ndimage import gaussian_filter, map_coordinates
    q = p.at[0]
    turn = np.degrees(np.arctan2(q[..., 2], q[..., 0])) % 360.0
    size, per = (720, 257), (2.0, 256.0)
    at = np.stack([turn.ravel() * per[0], np.clip(q[..., 1].ravel(), 0.0, 1.0) * per[1]])
    cell = np.ravel_multi_index((at[0].astype(int) % size[0], np.round(at[1]).astype(int)), size)
    wide = (round_ * per[0] / 2.0, down * per[1] / 2.0)
    total, count = (gaussian_filter(np.bincount(cell, w, size[0] * size[1]).reshape(size), wide, mode=('wrap', 'nearest')) for w in (values.ravel(), None))
    return map_coordinates(total / np.maximum(count, 1e-6), np.stack([at[0] - 0.5, at[1]]), order=1, mode='grid-wrap').reshape(values.shape)


def _lock(p):
    """“hoary Nodens”, “golden flames played about weedy locks” (The Strange High House in the Mist): it came the yellow of straw, one side pale and the other
    dun, and from a few steps off its hairs ran together and each lock was a plank. Grey; its own strands, light and dark, stronger as they are gathered in
    wisps; dark at its two edges, where one lock lies on the next; and wet and weedy toward its end."""
    q, _ = p.at
    wide, wisp = _along(p, p.L, 26.0, 0.40), _along(p, p.L, 4.0, 0.10)
    p.L = 0.73 + 0.35 * (wide - wide.mean()) + 2.8 * (wisp - wide) + 1.25 * (p.L - wisp)
    p.dye(HOARY, 0.75)
    half = np.interp(q[..., 1], np.linspace(0.0, 1.0, 41), [np.abs(q[..., 2][np.abs(q[..., 1] - y) < 0.02]).max() for y in np.linspace(0.0, 1.0, 41)])
    p.light(0.62, ramp(0.66, 1.0, np.abs(q[..., 2]) / np.maximum(half, 1e-3)))
    end = ramp(0.55, 0.05, q[..., 1])
    p.light(0.78, end).dye(WEED, 0.45, end)
    p.L = np.clip(p.L, 0.08, 0.93)


def _nodens(p):
    """“the grey and awful form of primal Nodens”: the blue that lies in the shades of him half taken out, for a grey man; and the hair and
    beard that were carved on his skull, blue stone beside the “weedy locks” laid over it, brought most of the way to their hoary grey."""
    p.ab[..., 1] = np.where(p.ab[..., 1] < 0.004, 0.004 + 0.45 * (p.ab[..., 1] - 0.004), p.ab[..., 1])
    q = p.at[0]
    x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
    crown = ramp(0.968, 0.978, y)
    sides = ramp(0.922, 0.932, y) * np.maximum(ramp(0.040, 0.030, z), ramp(0.034, 0.044, x))
    nape = ramp(0.880, 0.892, y) * ramp(-0.018, -0.030, z)
    beard = ramp(0.893, 0.883, y) * ramp(0.804, 0.812, y) * ramp(0.022, 0.034, z) * ramp(0.060, 0.050, x)
    p.dye(LOCKS, 0.70, np.maximum.reduce([crown, sides, nape, beard]))


MENDED = {'nodens': _nodens, 'nodens_lock': _lock}
