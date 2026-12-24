"""
The Yithian under way (docs/creature_models/yithian.md, the remodel of 2026-12-24): "by the expansion or contraction of a viscous layer attached to their
vast, ten-foot bases". The foot's fringe goes under it in steps, from the back forward; the cone is drawn long and shortened by it, and
rolls a little from side to side; the globe is carried level, as a hand carries a full cup; the rest swings after. Fast, it is stooped, its
nippers held out low before it and its trumpets streaming.
"""

from __future__ import annotations

from math import cos, sin, tau

import yithian_life as life


def _going(name, n, stride, steps, stoop, bob, roll, reach, back):
    def make(sk, mod):
        c = life.new(name, n, loop=True, stride=stride)
        w = life.looped(n)

        def goes(f, ch):
            u = f / n
            push = sin(tau * steps * u)
            side = sin(tau * u)
            ch.add('apex', (roll * side, bob * (0.6 * sin(tau * steps * u - 1.2) - 0.8), stoop[0] + 0.45 * bob * push))
            ch.add('lean', (stoop[1] + 2.0 * push, 0.0, -34.0 * roll * side))
            ch.add('turn', (60.0 * roll * cos(tau * u),))
            ch.add('morph_breathe', (0.35 + 0.35 * sin(tau * steps * u + 0.4),))
            ch.add('head', (-0.55 * roll * side, 0.015 * sin(tau * steps * u - 2.0), 0.02 * push + reach * 0.5))
            ch.add('head_rot', (-0.75 * stoop[1] - 1.5 * push, -40.0 * roll * cos(tau * u), 26.0 * roll * side))
            for s, o in (('L', 1.0), ('R', -1.0)):
                swing = sin(tau * u + (0.0 if s == 'L' else 2.6) - 0.9)
                ch.add('claw' + s, (o * 0.05 * swing, bob * 1.4 * sin(tau * steps * u - 1.6 + 0.8 * o) - 0.8 * reach, reach + 1.3 * roll * swing))
                ch.add('aim' + s, (0.12 * swing, 0.10 * sin(tau * steps * u - 2.2 + 0.8 * o), 0.0))
                ch.add('open' + s, (5.0 + 5.0 * sin(tau * steps * u - 2.0 + 1.6 * o),))
            ch.add('horn', (-0.9 * roll * sin(tau * u - 0.8), 0.9 * bob * sin(tau * steps * u - 2.2) - 0.5 * back, -back))
            ch.add('horn_rot', (-60.0 * back + 6.0 * sin(tau * steps * u - 2.6), 0.0, 60.0 * roll * sin(tau * u - 1.3)))
            ch.add('flare', (-30.0 * back,))
            life.stirs(ch, w(f), 0.45, breath=0.0)
            life.feelers(ch, w(f), 0.5, spread=6.0 * sin(tau * steps * u - 2.4), ahead=-55.0 * back)
            life.flowers(ch, w(f), 0.4, droop=0.0)
            for k in range(4):
                ch.add(f'flower{k}', (-70.0 * back + 4.0 * sin(tau * steps * u - 2.0 - 0.4 * k), 0.0, 40.0 * roll * sin(tau * u - 1.6)))
            life.creeps(ch, steps * u, 1.0 + 1.2 * back)
        c.layer(goes)
        return c
    return make


walk = _going('walk', 48, 0.70, 3, (0.05, 3.5), 0.035, 0.050, 0.05, 0.04)
run = _going('run', 32, 1.20, 3, (0.20, 11.0), 0.060, 0.070, 0.16, 0.22)


def turn(sk, mod):
    """Round to its left on the spot: the globe goes first, the cone is wrung after it, and the fringe steps round."""
    n = 36
    c = life.new('turn', n, loop=True, stride=1.0)
    w = life.looped(n)

    def goes(f, ch):
        u = f / n
        step = sin(tau * 2 * u)
        ch.add('turn', (9.0 + 5.0 * step,))
        ch.add('apex', (0.03 * sin(tau * u), 0.018 * sin(tau * 2 * u - 1.0) - 0.02, 0.02 * step))
        ch.add('lean', (0.0, 0.0, -2.0 - 1.5 * step))
        ch.add('head', (0.09 + 0.02 * step, 0.0, 0.02))
        ch.add('head_rot', (0.0, 13.0 - 4.0 * step, -5.0 + 2.0 * step))
        ch.add('horn', (-0.06 * sin(tau * 2 * u - 1.8), 0.0, 0.03))
        life.stirs(ch, w(f), 0.6)
        life.feelers(ch, w(f), 0.3, spread=4.0 * sin(tau * 2 * u - 2.0))
        life.creeps(ch, 2 * u, 0.9, spin=1.0)
    c.layer(goes)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (walk, run, turn)]
