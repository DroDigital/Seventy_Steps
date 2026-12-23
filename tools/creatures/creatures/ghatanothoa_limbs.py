"""
Ghatanothoa's hoses (docs/creature_models/ghatanothoa.md): the sixteen tentacles of its skirt and its one trunk, where each leaves the
heap, how long and how thick it is, and the line it is made along. The skirt's stand every 22.5 degrees round it, each in a sector of its
own; the four in front are its `roots`, which go down through the floor at half its life and come up under you.

A tentacle is laid in a pose as one curve of its own length, which it can be drawn out past (tools/creatures/hose.py). The trunk is laid by
the way each of its bones goes and the way its bare underside faces (`ghatanothoa_trunk.py`). Left +x, ahead +z; metres.
"""

from __future__ import annotations

from functools import partial
from math import cos, radians, sin

import numpy as np

import hose

UP = hose.UP
ROOTS = ('rootL1', 'rootR1', 'rootL2', 'rootR2')
SKIRT = tuple(f'skirt{s}{i}' for i in range(1, 7) for s in 'LR')
NAMES = ROOTS + SKIRT  # from the front back
TRUNK = 'trunk'

BONES = 8  # to a tentacle
LENGTH = 8.2  # metres, as made
GIRTH = (0.80, 0.085)  # its radius at its root and at its tip
TAPER = 0.85
ROOT = (4.30, 2.45)  # where it leaves the heap: metres out from the middle, and up
OUT = (0.80, -0.60)  # the way it leaves it as made, outward and up
REST = (7.30, 0.42)  # how far out it comes to the ground as made, and the share of its length used by then
PULL, BOW = 0.9, 0.35  # how far the ways of a curve's two ends carry into it (a share of its length), and how much of its slack rises

# Trunk: eighteen metres and a half, so that it goes round the eye on its right and its mouth comes under the middle one.
TRUNK_BONES, TRUNK_LENGTH = 17, 18.5
TRUNK_ROOT = (0.0, 8.15, 3.30)
TRUNK_RISE = (20.0, 0.40)  # as made: degrees it goes up at its root, and the share of its length by which it goes level
TRUNK_GIRTH = ((0.0, 0.07, 0.20, 0.40, 0.60, 0.76, 0.85, 0.915, 0.965, 1.0), (1.42, 1.28, 1.10, 0.92, 0.77, 0.66, 0.62, 0.70, 0.87, 0.93))

# How far their skins stand out of their girths at the most (metres, along each): the collar each leaves the heap by, the folds of its root, its scales.
STANDS = ((0.0, 0.25, 0.375, 0.5, 0.8, 1.0), (0.26, 0.21, 0.06, 0.045, 0.03, 0.01))
TRUNK_STANDS = ((0.0, 0.08, 0.27, 0.36, 0.55, 0.80, 1.0), (0.40, 0.15, 0.12, 0.06, 0.04, 0.06, 0.09))


def number(name):
    """A tentacle's place from the front back, 0 to 7, the same for the two of a pair."""
    return int(name[-1]) - 1 + (2 if name.startswith('skirt') else 0)


def side(name):
    """+1 its left, -1 its right."""
    return 1.0 if name[-2] == 'L' else -1.0


def bearing(name):
    """Degrees round to its left of straight ahead: a tentacle every 22.5, none quite in its place."""
    i, s = number(name), side(name)
    return s * (11.25 + 22.5 * i) + 1.6 * np.sin(2.3 * i + (0.7 if s > 0 else 2.9))


def share(name):
    """How long and thick a tentacle is beside the measure: no two alike."""
    return 1.0 + 0.055 * np.sin(1.9 * number(name) + (0.4 if side(name) > 0 else 2.2))


def bones(name):
    n = TRUNK_BONES if name == TRUNK else BONES
    return [f'{name}_{i}' for i in range(n)]


def length(name):
    return TRUNK_LENGTH if name == TRUNK else LENGTH * share(name)


def girth(name, t):
    """A limb's radius at `t` along it (0 its root, 1 its tip)."""
    t = np.clip(np.asarray(t, float), 0.0, 1.0)
    if name == TRUNK:
        from scipy.interpolate import PchipInterpolator
        return PchipInterpolator(*TRUNK_GIRTH)(t)
    a, b = GIRTH
    return share(name) * (b + (a - b) * (1.0 - t) ** TAPER)


def outline(name, t):
    """And how far out its skin comes there: what is kept clear of the others (ghatanothoa_pose.py `_apart`)."""
    return girth(name, t) + np.interp(np.clip(np.asarray(t, float), 0.0, 1.0), *(TRUNK_STANDS if name == TRUNK else STANDS))


def polar(b, out, up=0.0):
    """A point about the body: `b` degrees round to its left of straight ahead, `out` metres from its middle."""
    a = radians(b)
    return np.array([sin(a) * out, up, cos(a) * out])


def root(name):
    return np.array(TRUNK_ROOT) if name == TRUNK else polar(bearing(name), *ROOT)


_REST = {}


def rest(name):
    """A limb's joints as made (n + 1, 3): the skin is made about these."""
    if name not in _REST:
        a, n = root(name), len(bones(name))
        if name == TRUNK:
            t = (np.arange(n) + 0.5) / n
            rise = np.radians(TRUNK_RISE[0] * np.clip(1.0 - t / TRUNK_RISE[1], 0.0, 1.0))
            d = np.stack([np.zeros(n), np.sin(rise), np.cos(rise)], 1)
        else:
            b, (out, at) = bearing(name), REST
            p = polar(b, out, float(girth(name, at)))
            d, _ = hose.ways(n, length(name), PULL, partial(girth, name), a, hose.unit(polar(b, *OUT)), p, polar(b, 1.0), at,
                             hose.unit(polar(b, 1.0 - BOW, BOW)), (0.0, 0.0), UP, 1.0)
        _REST[name] = np.concatenate([a[None], a + length(name) / n * np.cumsum(d, axis=0)])
    return _REST[name]
