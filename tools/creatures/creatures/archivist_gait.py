"""
The archivist under way (docs/creature_models/yithian_archivist.md): he glides as they all do, on "a viscous layer attached to their vast, ten-foot bases",
but as one who carries something: the case and the globe go level, the globe turned down to read on the way, and the satchels swing late, first
to one side and then to the other. In haste he hugs the case to him, feels ahead with the free nipper, and everything else streams.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import archivist_life as life


def _going(name, n, stride, steps, stoop, bob, roll, haste):
    def make(sk, mod):
        c = life.new(name, n, loop=True, stride=stride)
        w = life.looped(n)

        def goes(f, ch):
            u = f / n
            push, side = sin(tau * steps * u), sin(tau * u)
            ch.add('apex', (roll * side, bob * (0.6 * sin(tau * steps * u - 1.2) - 0.8), stoop[0] + 0.45 * bob * push))
            ch.add('lean', (stoop[1] + 1.8 * push, 0.0, -32.0 * roll * side))
            ch.add('turn', (55.0 * roll * cos(tau * u),))
            ch.add('morph_breathe', (0.35 + 0.35 * sin(tau * steps * u + 0.4),))
            ch.add('head', (-0.55 * roll * side, 0.015 * sin(tau * steps * u - 2.0) + 0.04 * haste, 0.02 * push + 0.07 * haste))
            ch.add('head_rot', (-0.75 * stoop[1] - 1.5 * push - 8.0 * haste, -36.0 * roll * cos(tau * u) + 5.0 * sin(tau * u + 1.0), 24.0 * roll * side))
            ch.add('clawR', (-0.3 * roll * side, bob * 1.1 * sin(tau * steps * u - 1.9), 0.4 * bob * push - 0.10 * haste))
            ch.add('aimR', (0.0, 0.05 * sin(tau * steps * u - 2.4), 0.08 * side))
            swing = sin(tau * u - 0.9)
            ch.add('clawL', (0.06 * swing - 0.10 * haste, bob * 1.4 * sin(tau * steps * u - 1.4) + 0.10 * haste, 1.5 * roll * swing + 0.28 * haste))
            ch.add('aimL', (0.14 * swing, 0.10 * sin(tau * steps * u - 2.0) + 0.16 * haste, 0.0))
            ch.add('openL', (4.0 + 5.0 * sin(tau * steps * u - 2.0),))
            back = 0.05 + 0.16 * haste
            ch.add('horn', (-0.9 * roll * sin(tau * u - 0.8), 0.9 * bob * sin(tau * steps * u - 2.2) - 0.5 * back, -back))
            ch.add('horn_rot', (-60.0 * back + 6.0 * sin(tau * steps * u - 2.6), 0.0, 60.0 * roll * sin(tau * u - 1.3)))
            ch.add('flare', (-30.0 * back,))
            life.stirs(ch, w(f), 0.40, breath=0.0)
            life.feelers(ch, w(f), 0.5, spread=6.0 * sin(tau * steps * u - 2.4), ahead=-50.0 * back)
            life.flowers(ch, w(f), 0.4)
            for k in range(4):
                ch.add(f'flower{k}', (-70.0 * back + 4.0 * sin(tau * steps * u - 2.0 - 0.4 * k), 0.0, 40.0 * roll * sin(tau * u - 1.6)))
            life.creeps(ch, steps * u, 1.0 + 0.25 * haste)
            for k in range(3):  # (late, and each by itself)
                late = tau * u - 1.7 - 0.35 * k
                ch.add(f'satchel{k}', life.tipped(k, 3.0 + 2.5 * haste + (2.4 + 3.0 * haste) * sin(tau * steps * u - 2.3 - 0.5 * k)) + life.rig_.AXES[k][:, 2] * (-120.0 * roll * sin(late)))
                ch.add(f'flap{k}', life.lifted(k, (3.0 + 7.0 * haste) * (0.5 + 0.5 * sin(tau * steps * u - 3.0 - 0.5 * k))))
        c.layer(goes)
        return c
    return make


walk = _going('walk', 54, 0.68, 3, (0.03, 2.0), 0.030, 0.045, 0.0)
run = _going('run', 34, 1.15, 3, (0.14, 8.0), 0.050, 0.060, 1.0)


def turn(sk, mod):
    """Round to his left on the spot: the globe goes first, the case is carried round after it, and the bags last."""
    n = 38
    c = life.new('turn', n, loop=True, stride=1.0)
    w = life.looped(n)

    def goes(f, ch):
        u = f / n
        step = sin(tau * 2 * u)
        ch.add('turn', (8.0 + 4.5 * step,))
        ch.add('apex', (0.03 * sin(tau * u), 0.018 * sin(tau * 2 * u - 1.0) - 0.02, 0.02 * step))
        ch.add('lean', (0.0, 0.0, -2.0 - 1.5 * step))
        ch.add('head', (0.09 + 0.02 * step, 0.0, 0.02))
        ch.add('head_rot', (-3.0, 15.0 - 4.0 * step, -5.0 + 2.0 * step))
        ch.add('horn', (-0.06 * sin(tau * 2 * u - 1.8), 0.0, 0.03))
        ch.add('clawL', np.array([0.03, 0.02, 0.0]) * sin(tau * 2 * u - 1.2))
        life.stirs(ch, w(f), 0.55)
        life.feelers(ch, w(f), 0.3, spread=4.0 * sin(tau * 2 * u - 2.0))
        life.creeps(ch, 2 * u, 0.9, spin=1.0)
        life.bags(ch, w(f), 0.8, swing=3.0 + 2.0 * sin(tau * 2 * u - 2.0), side=-5.0 - 3.0 * sin(tau * 2 * u - 1.6), flap=2.0)
    c.layer(goes)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (walk, run, turn)]
