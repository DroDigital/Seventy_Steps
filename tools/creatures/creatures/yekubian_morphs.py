"""
What the Yekubian's skin does that no bone can (docs/creature_models/yekubian.md, Phase 18a): the comb laid over on its side, a stretch at a
time (it stands in the rest pose), so that it lifts in a ripple from the neck to the tail; and the orifice in the middle of its blank disc,
opened wide, or drawn together to a pout. Offsets of the rest pose, from each point's place on the trunk's rest line.
"""

from __future__ import annotations

import numpy as np

import yekubian_body as made
import yekubian_crest as crest

COMBS = 5  # the stretches of the comb
OVER = 66.0  # how far over it lies, degrees
BACK = 0.35  # and how far back toward the tail, of its height
HOLE = 0.090  # the orifice's half width
DEEP = 0.19  # how far behind the disc's face its bottom is


def _stretch(i, s):
    """How much of the comb's `i`th stretch each place down the line is: hats that add to one all along it."""
    x = (np.asarray(s, float) - crest.ENDS[0]) / (crest.ENDS[1] - crest.ENDS[0]) * (COMBS - 1)
    x = np.clip(x, 0.0, COMBS - 1.0)
    u = np.clip(1.0 - np.abs(x - i), 0.0, 1.0)
    return u * u * (3 - 2 * u)


def lying(i):
    def of(p, n, bones, w):
        s, a, b = made.rest().near(p)
        h = np.maximum(b - crest.ridge(s) + 0.004, 0.0) * (np.abs(a) < 0.07) * (s > crest.ENDS[0] - 0.05) * (s < crest.ENDS[1] + 0.05)
        _, t, back = made.rest().at(s)
        on = h * _stretch(i, s)
        turn = np.radians(OVER)
        aside = np.array([1.0, 0.0, 0.0]) * (np.sin(turn) * on)[:, None]
        return aside - back * ((1.0 - np.cos(turn)) * on)[:, None] + t * (BACK * on)[:, None]
    return of


def _hole(p):
    """Each point's place about the orifice: down the line, how far off its middle, and the way out from it."""
    s, a, b = made.rest().near(p)
    r = np.hypot(a, b)
    _, t, back = made.rest().at(s)
    out = (a[:, None] * np.array([1.0, 0.0, 0.0]) + b[:, None] * back) / np.maximum(r, 1e-6)[:, None]
    return s, r, out, t


def _near(s, r):
    """1 at the orifice's lip and down in it, nothing over the rest of the disc or behind it."""
    on = made.smooth(0.235, HOLE + 0.005, r) * made.smooth(DEEP + 0.05, DEEP - 0.03, s)
    return on * np.where(r < HOLE + 0.03, 1.0, made.smooth(0.075, 0.045, s))


def gape(p, n, bones, w):
    """Wide open, the lip rolled out ahead of the disc."""
    s, r, out, t = _hole(p)
    on = _near(s, r)
    deep = made.smooth(DEEP, 0.02, s)
    return out * (0.052 * on * (0.45 + 0.55 * deep))[:, None] - t * (0.022 * on * deep)[:, None]


def purse(p, n, bones, w):
    """Drawn together, a pucker pushed a little ahead."""
    s, r, out, t = _hole(p)
    on = _near(s, r)
    deep = made.smooth(DEEP, 0.02, s)
    return -out * (0.66 * np.minimum(r, HOLE + 0.02) * on * (0.5 + 0.5 * deep))[:, None] - t * (0.030 * on * deep)[:, None]


TABLE = {**{f'comb{i}': lying(i) for i in range(COMBS)}, 'gape': gape, 'purse': purse}
