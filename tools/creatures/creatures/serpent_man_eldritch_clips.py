"""
The serpent man's coil, its carried clips (docs/creature_models/serpent_man.md). The sheet asks for a slide, kept apart from the standing
body's quick step: no feet and no prints. So it is carried reared up out of its coil, the hood spread; at rest it sways slowly, and the
hood settles a moment after each breath; it goes by sliding, the reared trunk weaving from side to side over the coil and a wave running
back down the coil to the raised tip; it runs lower, the trunk leant forward; it turns by sliding round, the head first. Its blows are
serpent_man_eldritch_blows.py, its stagger and its fall serpent_man_eldritch_fall.py. All of it invented to fit, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

import biped_gait as gaitkit
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['serpent_man_eldritch']
TRUNK = ('hips', 'spine', 'chest', 'neck', 'head')
HOODS = ('hoodL1', 'hoodL2', 'hoodR1', 'hoodR2')


def rest(mod):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = {n: np.zeros(3) for n in (*TRUNK[1:], 'hips_rot', 'root_rot', 'jaw', *HOODS, *mod.TAIL)}
    out['hips'] = np.zeros(3)
    return out


def hood(ch, open_):
    """The hood spread `open_` degrees past its rest (- folds it), each rib about its root on the neck."""
    for s, sign in (('L', 1.0), ('R', -1.0)):
        ch.add('hood' + s + '1', (0.0, 0.0, open_ * sign))
        ch.add('hood' + s + '2', (0.0, 0.0, open_ * 0.8 * sign))


def wave(ch, tail, u, amount, lag=0.9):
    """A wave run back down the coil from under the trunk to the tip: each bone turned a little after the one before it."""
    for i, name in enumerate(tail):
        ch.add(name, (0.0, amount * sin(tau * u - lag * i), 0.0))


def idle(sk, mod):
    n = 240
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def breathe(f, ch):
        u = f / n
        a = tau * 2 * u
        ch.add('hips_rot', (0.0, 3.0 * sin(a), 2.0 * sin(a)))
        ch.add('chest', (0.0, -3.0 * sin(a), -2.0 * sin(a)))
        ch.add('neck', (0.0, 2.0 * sin(a), 0.0))
        ch.add('head', (1.0 * sin(2 * a), -3.0 * sin(a), 0.0))
        breath = max(0.0, sin(tau * 4 * u))
        ch.add('chest', (-1.5 * breath, 0.0, 0.0))
        hood(ch, 4.0 * max(0.0, sin(tau * 4 * u - 0.6)))  # the hood settles a moment after each breath
        wave(ch, mod.TAIL[-2:], u * 2, 6.0)
    c.layer(breathe)
    return c


def _slide(name, frames, stride, lean, sway, coil):
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=mod.base(sk))

        def layer(f, ch):
            u = f / frames
            a = tau * u
            ch.add('hips_rot', (lean, 8.0 * sway * sin(a), 4.0 * sway * sin(a)))
            ch.add('spine', (lean * 0.4, -6.0 * sway * sin(a - 0.5), 0.0))
            ch.add('chest', (0.0, -4.0 * sway * sin(a - 1.0), 0.0))
            ch.add('neck', (-lean * 0.6, 2.0 * sway * sin(a - 1.5), 0.0))
            ch.add('head', (-lean * 0.6, 4.0 * sway * sin(a - 1.5), 0.0))  # the head held level over the weave
            wave(ch, mod.TAIL[-2:], u, coil)  # (the loops lie still under it; the free end carries the wave)
        c.layer(layer)
        return c
    return make


walk = _slide('walk', 60, 1.0, 4.0, 1.0, 8.0)
run = _slide('run', 36, 1.5, 12.0, 1.2, 10.0)


def turn(sk, mod):
    frames = 48
    c = Clip('turn', frames, loop=True, stride=0.8, base=mod.base(sk))

    def layer(f, ch):
        u = f / frames
        ch.add('chest', (0.0, 4.0, 0.0))
        ch.add('neck', (0.0, 6.0, 0.0))
        ch.add('head', (0.0, 8.0, 0.0))  # the head round first
        wave(ch, mod.TAIL[-2:], u, 8.0)
    c.layer(layer)
    return c


hurt_front = gaitkit.flinch('hurt_front', 24, 5, hips_rot=(-6, 0, 0), chest=(-6, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0), jaw=(16, 0, 0),
                            hoodL1=(0, 0, -10), hoodR1=(0, 0, 10))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips_rot=(6, 0, 0), chest=(6, 0, 0), neck=(6, 0, 0), head=(6, 0, 0), jaw=(8, 0, 0))
hurt_left = gaitkit.flinch('hurt_left', 24, 5, hips_rot=(0, -4, 5), chest=(0, -6, 6), neck=(0, -6, 4), head=(0, -8, 4), jaw=(10, 0, 0))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips_rot=(0, 4, -5), chest=(0, 6, -6), neck=(0, 6, -4), head=(0, 8, -4), jaw=(10, 0, 0))


def clips(sk, mod):
    import serpent_man_eldritch_blows as blows
    import serpent_man_eldritch_fall as fall
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod)]
    more = [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + more + [make(sk, mod) for make in (*fall.made(), *blows.made())]
