"""
Hastur at rest in each phase, and what he does when he speaks (docs/creature_models/hastur.md, Phase 18c). Channels are hastur_solve.py's.
"""

from __future__ import annotations

from math import sin, tau

import hastur_life as life
from hastur_life import stilled
from keykit import Clip
from motion import wander

IDLES = {0: 300, 1: 280, 2: 240}
STOPS = {0: ((0.62, 0.10),), 1: ((0.44, 0.10),), 2: ()}  # where all of it stops at once, and for how long
WAVES = {0: 4, 1: 5, 2: 6}


def _track(n, keys, name='v'):
    t = Clip('look', n, loop=True)
    for f, v in keys:
        t.key(f, ease='smooth', v=v)
    return lambda f: t.at(f % n).v('v')


LOOKS = {  # where the hood is turned: slowly, and to one side longer than the other
    0: ((0, (0, 0, 0)), (46, (3, -13, -5)), (96, (4, -15, -6)), (128, (-3, 2, 1)), (172, (-4, 5, 4)), (205, (2, 16, 7)), (250, (3, 17, 8)), (282, (0, 4, 1))),
    1: ((0, (0, 0, 0)), (40, (-2, 12, 9)), (104, (-3, 14, 11)), (140, (3, -4, -2)), (196, (5, -14, -9)), (240, (4, -12, -8))),
    2: ((0, (0, 0, 0)), (34, (5, 10, 6)), (88, (-6, 13, 8)), (124, (-8, -4, 0)), (164, (4, -13, -9)), (206, (6, -9, -5))),
}


def _idle(stage):
    n = IDLES[stage]
    name = 'idle' if stage == 0 else f'idle@{stage}'
    looks = _track(n, LOOKS[stage])

    def make(sk, mod):
        c = Clip(name, n, loop=True, base=life.rest(stage))

        def stands(f, ch):
            u = (f / n) % 1.0
            t = stilled(u, STOPS[stage])
            look, late = looks(t * n), looks(t * n - 14)
            ch.add('hood_rot', look)
            ch.add('chest_rot', (1.3 * wander(t, 3, 0.4), 0.30 * late[1] + 1.6 * wander(t, 2, 1.1), 0.35 * late[2] + 1.8 * wander(t, 3, 2.0)))
            ch.add('chest', (0.045 * wander(t, 2, 1.7), 0.050 * wander(t, 3, 0.9), 0.050 * wander(t, 2, 2.8)))
            life.folds(ch, WAVES[stage] * t, 1.0)
            life.ripples(ch, WAVES[stage] * t, 0.13 + 0.03 * stage)
            life.water(ch, (WAVES[stage] + 2) * t, 1.0 if stage == 0 else 0.7)
            life.cowl(ch, t, 4, 0.3 + stage)
            life.fingers(ch, 5 * t, 9.0)
            life.lips(ch, t, 4, 0.8 + stage)
            for i, s in enumerate('LR'):
                ch.add('wrist' + s, (0.05 * wander(t, 3, 0.5 + 2 * i), 0.09 * wander(t, 3, 1.4 + 1.3 * i), 0.06 * wander(t, 2, 2.2 + i)))
                ch.add('aim' + s, (0.05 * wander(t, 3, 2.5 + i), 0.10 * wander(t - 0.03, 3, 1.4 + 1.3 * i), 0.0))
            if stage == 2:
                life.streams(ch, 4 * t, 0.0, 4.0 * wander(t, 2, 0.6))
                life.curtains(ch, 3 * t, 1.0)
                ch.add('open', (0.05 * wander(t, 3, 0.2),))
                ch.add('sign_rot', (6.0 * wander(t, 4, 0.7), 22.0 * wander(t, 3, 1.3), 5.0 * wander(t, 4, 2.4)))
        c.layer(stands)
        return c
    return make


SPEAKS = 144


def _speak(stage):
    name = 'speak' if stage == 0 else f'speak@{stage}'

    def make(sk, mod):
        """He says it, and the dark in the hood moves with each word: the hood leans out over whoever hears."""
        n = SPEAKS
        c = Clip(name, n, loop=True, base=life.rest(stage))

        def says(f, ch):
            u = (f / n) % 1.0
            word = max(0.0, sin(tau * 3 * u)) ** 1.5 * (0.6 + 0.4 * sin(tau * u + 0.8))
            ch.add('hood_rot', (8.0 + 6.0 * word, 7.0 * wander(u, 2, 0.4), 5.0 * wander(u, 2, 1.6)))
            ch.add('hood', (0.0, 0.03 * word, 0.10 + 0.05 * word))
            ch.add('chest_rot', (4.0 + 2.0 * word, 3.0 * wander(u, 2, 0.4), 2.5 * wander(u, 2, 2.2)))
            ch.add('chest', (0.05 * wander(u, 2, 1.0), 0.03 * wander(u, 3, 0.2), 0.10))
            ch.add('dark', (0.0, 0.0, 0.09 * word))
            life.water(ch, 5 * u, 0.8 + 0.6 * word)
            life.folds(ch, 3 * u, 0.9)
            life.ripples(ch, 3 * u, 0.14)
            life.cowl(ch, u, 4, 0.9)
            life.lips(ch, u, 3, 0.4)
            life.fingers(ch, 4 * u, 10.0)
            ch.add('wristR', (0.0, 0.22 + 0.10 * wander(u, 3, 0.3), 0.20 + 0.06 * wander(u, 2, 1.1)))
            ch.add('aimR', (0.0, 0.22 + 0.10 * wander(u, 3, 0.1), 0.0))
            ch.add('wristL', (0.05 * wander(u, 2, 2.0), 0.08 * wander(u, 3, 1.9), 0.05 * wander(u, 2, 0.8)))
            if stage == 2:
                life.streams(ch, 3 * u)
                life.curtains(ch, 2 * u, 1.0)
                ch.add('sign_rot', (5.0 * wander(u, 3, 0.7), 16.0 * wander(u, 2, 1.3), 0.0))
        c.layer(says)
        return c
    return make


def clips(sk, mod):
    return [make(sk, mod) for make in (_idle(0), _idle(1), _idle(2), _speak(0), _speak(1), _speak(2))]
