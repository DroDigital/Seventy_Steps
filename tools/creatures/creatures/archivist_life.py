"""
How the archivist holds himself, and what of his is never still (docs/creature_models/yithian_archivist.md): the race's own unrest under it
(yithian_life.py), and over it his bearing. He is slow, exact and stooped: his members low and half drawn in, the globe bent over the case he
carries before him; the pen in the feeler writes in the air; his satchels hang and swing after him, their flaps after them.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

import archivist_rig as rig_
import yithian_life as race
from yithian_life import bump, creeps, feelers, flowers, held, lived, looped, passing, rung, shivers, smooth, stirs, swallowed  # noqa: F401  (his clips take them from here)

CARRIED = {
    **race.CARRIED,
    'apex': (0.0, -0.05, 0.03), 'lean': (3.0, 0.0, 0.0),
    'clawR': (-0.13, 1.55, 0.86), 'aimR': (0.93, -0.02, 0.34), 'jawR': (-0.20, 0.42, 0.88), 'openR': 1.0, 'slackR': 0.10, 'tieR': 0.80,
    'clawL': (0.66, 1.24, 1.02), 'aimL': (-0.30, -0.30, 0.90), 'jawL': (0.80, 0.60, 0.0), 'openL': 8.0, 'slackL': 0.08, 'tieL': 0.75,
    'head': (-0.13, 2.37, 0.38), 'head_rot': (13.0, 0.0, 0.0), 'slackhead': 0.02,
    'horn': (0.38, 2.20, -0.31), 'horn_rot': (2.0, 0.0, 0.0), 'slackhorn': 0.03,
    'flap0': (0.0, 0.0, 0.0), 'flap1': (0.0, 0.0, 0.0), 'flap2': (0.0, 0.0, 0.0), 'machine': 0.0,
}
OPEN = {1: 34.0, 2: 30.0}  # how far a side satchel's flap lies up on the book that stands out of it
IN = {'head': np.array([-0.12, 2.14, 0.30]), 'horn': np.array([0.32, 1.98, -0.34]), 'clawR': np.array([-0.10, 1.52, 0.66]), 'clawL': np.array([0.60, 1.30, 0.78])}


def lifted(k, deg):
    """The turn that lifts satchel `k`'s flap: about its hinge, across the bag."""
    return -deg * rig_.AXES[k][:, 0]


def tipped(k, deg):
    """The turn that swings satchel `k` out from him at its bottom."""
    return -deg * rig_.AXES[k][:, 0]


for _k, _deg in OPEN.items():
    CARRIED[f'flap{_k}'] = tuple(lifted(_k, _deg))


def rest():
    return {k: np.asarray(v, float) for k, v in CARRIED.items()}


def new(name, frames, **more):
    return race.Flow(name, frames, base=rest(), **more)


def bags(ch, w, e, swing=0.0, side=0.0, flap=0.0):
    """The satchels: each swings by its own beat; `swing` throws all their bottoms out from him, `side` round him to his left; `flap` lifts the flaps."""
    for k in range(3):
        out = rig_.AXES[k][:, 2]
        ch.add(f'satchel{k}', tipped(k, max(-3.0, e * 1.6 * w(3, 1.9 * k) + swing * (1.0 - 0.12 * k))) + out * (e * 1.8 * w(2, 1.1 * k + 0.4) + side))
        ch.add(f'flap{k}', lifted(k, max(-1.0, e * 1.5 * w(4, 0.8 * k) + flap)))


def writes(ch, f, e, pace=1.0):
    """The pen: strokes and lifts, a word and then a pause, in the feeler that holds it."""
    word = max(0.0, sin(pace * f * 0.085)) ** 0.5
    a, b = sin(pace * f * 0.52), sin(pace * f * 0.83 + 0.7)
    ch.add('tendTip0', e * np.array([5.0 * a * word - 8.0, 0.0, 7.0 * b * word]))
    ch.add('tendEnd0', e * np.array([9.0 * b * word - 14.0, 0.0, 10.0 * a * word]))
    ch.add('pen', e * np.array([8.0 * a * word, 5.0 * b * word, 6.0 * sin(pace * f * 0.31)]))


def works(ch, f, up, spin=0.0):
    """The machine come up out of the front satchel by `up` (nought to one), its wheels turned `spin` degrees and never quite still."""
    ch.add('machine', (up,))
    if up > 0.0:
        ch.add('mirror', up * np.array([1.2 * sin(f * 0.9), 0.0, 0.9 * sin(f * 1.15 + 0.6)]))
    x = rig_.AXES[0][:, 0]
    ch.add('wheelL', x * spin)
    ch.add('wheelR', -x * 0.5 * spin)


def clicks(ch, side, f, times, wide=20.0):
    """A nipper talking: it gapes before each of `times` and shuts on it."""
    for t in times:
        ch.add('open' + side, (wide * (smooth(t - 5.0, t - 1.5, f) * (1.0 - smooth(t - 1.5, t, f))) - 5.0 * bump(f, t - 1.0, t + 4.0),))


def settled(f, n, into=6.0, out=9.0):
    return smooth(0.0, into, f) * (1.0 - smooth(n - out, n, f))


def wave(f, period, off=0.0):
    return sin(2.0 * pi * f / period + off)
