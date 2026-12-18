"""
The standing serpent man's carried clips (docs/creature_models/serpent_man.md). The tale gives no motion; the sheet asks for a slight,
quick step, kept apart from the coil's sliding turns, a long neck that moves as a snake's, and arms that counterbalance a head-first
strike. So it is carried upright and thin, the neck a little forward; at rest the head sways slowly on the neck and the jaw parts on each
breath, and between breaths the forked tongue flicks out past the snout and back; it walks quickly on light short steps, the head held level and still while the trunk rocks under it; it runs low, the neck
stretched out ahead; it turns by quick small steps, the head round first. Its blows are serpent_man_blows.py and serpent_man_afar.py,
its stagger and its fall serpent_man_fall.py. All of it invented to fit, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import held
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['serpent_man']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import serpent_man as made
    return biped.swung(made, s, forward, out)


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR'), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,))
    return {k: np.asarray(v, float) for k, v in out.items()}


FLICKS = (0.1875, 0.6875)  # where in the idle the tongue flicks: in the pause after the first breath and after the third
FLICK = 0.05  # half of a flick's length, of the idle's loop (12 frames)


def flick(u):
    """How far out the tongue is at `u` through the idle: 0 in the mouth, 1 out; quick out, held, quick back."""
    for c in FLICKS:
        k = (u - c) / FLICK
        if abs(k) < 1.0:
            return min(1.0, 2.0 * (0.5 + 0.5 * cos(pi * k)))
    return 0.0


def idle(sk, mod):
    """Upright and still but for the long neck: the head swaying slowly from side to side as a snake's does, the jaw parting a little on
    each breath and the tongue flicking between breaths (the sheet), the claws working."""
    import serpent_man_tongue as tongue
    n = 240
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def sway(f, ch):
        u = f / n
        a = tau * 2 * u
        ch.add('neck', (0.0, 5.0 * sin(a), 3.0 * sin(a)))
        ch.add('head', (1.5 * sin(2 * a), -4.0 * sin(a), -3.0 * sin(a)))
        breath = max(0.0, sin(tau * 4 * u))
        ch.add('chest', (-1.2 * breath, 0.0, 0.0))
        ch.add('jaw', (5.0 * breath ** 3, 0.0, 0.0))
        out = flick(u)
        ch['tongue_out'] = (tongue.OUT * out,)
        ch.add('tongue', (14.0 * out * sin(tau * 40 * u), 0.0, 0.0))  # (fluttered up and down as it tastes the air)
        for s, k in (('L', 0.0), ('R', 1.7)):
            ch.add('curl' + s, (10.0 * sin(tau * 3 * u + k),))
    c.layer(sway)
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _slight(u, ch, swing):
    """The quick light step: the trunk rocking over each foot, the head held level and still on the long neck against it."""
    a = tau * u
    ch.add('hips', (0.015 * sin(a), -0.018 + 0.012 * sin(2 * a + 0.4), 0.0))
    ch.add('hips_rot', (2.0, 6.0 * sin(a), -3.0 * sin(a)))
    ch.add('chest', (0.0, -6.0 * sin(a), 2.0 * sin(a)))
    ch.add('neck', (0.0, 4.0 * sin(a), -2.0 * sin(a)))
    ch.add('head', (0.0, 2.0 * sin(a), 1.0 * sin(a)))
    ch.add('hangL', swung('L', -18.0 * sin(a), 8.0))
    ch.add('hangR', swung('R', 18.0 * sin(a), 8.0))


walk = gaitkit.gait('walk', 44, 0.86, {'L': gaitkit.Foot(0.0, 0.6, lift=0.07, strike=10, push=24, flat=0.14, rise=0.6, yaw=-12),
                                       'R': gaitkit.Foot(0.5, 0.6, lift=0.07, strike=10, push=24, flat=0.14, rise=0.6, yaw=-12)}, _slight)


def _low(u, ch, swing):
    """Running low, the neck stretched out ahead and the muzzle level, the arms swung wide against it."""
    a = tau * u
    ch.add('hips', (0.015 * sin(a), -0.06 + 0.025 * sin(2 * a + 0.4), 0.02))
    ch.add('hips_rot', (12.0, 6.0 * sin(a), -3.0 * sin(a)))
    ch.add('spine', (6.0, 0.0, 0.0))
    ch.add('chest', (6.0, -7.0 * sin(a), 2.0 * sin(a)))
    ch.add('neck', (-8.0, 5.0 * sin(a), 0.0))
    ch.add('head', (-14.0, 2.0 * sin(a), 0.0))
    ch.add('hangL', swung('L', -30.0 * sin(a), 14.0))
    ch.add('hangR', swung('R', 30.0 * sin(a), 14.0))


run = gaitkit.gait('run', 32, 1.6, {'L': gaitkit.Foot(0.0, 0.45, lift=0.11, strike=8, push=30, flat=0.12, rise=0.56, yaw=-12),
                                    'R': gaitkit.Foot(0.5, 0.45, lift=0.11, strike=8, push=30, flat=0.12, rise=0.56, yaw=-12)}, _low)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.0, -0.012 + 0.006 * sin(2 * a), 0.0))
    ch.add('chest', (0.0, 3.0, 0.0))
    ch.add('neck', (0.0, 8.0, 0.0))
    ch.add('head', (0.0, 8.0, 0.0))  # the head round first, on the neck
    ch.add('hangL', swung('L', -6.0 * sin(a), 6.0))
    ch.add('hangR', swung('R', 6.0 * sin(a), 6.0))


turn = gaitkit.turn('turn', 36, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05)

hurt_front = gaitkit.flinch('hurt_front', 24, 5, hips=(0.0, -0.006, -0.03), spine=(-3, 0, 0), chest=(-6, 0, 2), neck=(-6, 0, 0), head=(-10, 3, -2),
                            jaw=(14, 0, 0), hangL=(0.03, 0.05, 0.0), hangR=(-0.03, 0.04, 0.0))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips=(0.0, -0.008, 0.035), spine=(4, 0, 0), chest=(7, 0, -2), neck=(6, 0, 0), head=(8, -3, 2), jaw=(8, 0, 0),
                           hangL=(0.0, 0.02, 0.05), hangR=(0.0, 0.02, 0.05))
hurt_left = gaitkit.flinch('hurt_left', 24, 5, hips=(-0.025, -0.006, 0.0), hips_rot=(0, -3, 3), chest=(2, -6, 6), neck=(0, -6, 6), head=(2, -9, 6), jaw=(10, 0, 0),
                           hangL=(0.04, 0.04, 0.0), hangR=(-0.01, 0.01, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.025, -0.006, 0.0), hips_rot=(0, 3, -3), chest=(2, 6, -6), neck=(0, 6, -6), head=(2, 9, -6), jaw=(10, 0, 0),
                            hangL=(0.01, 0.01, 0.0), hangR=(-0.04, 0.04, 0.0))


def clips(sk, mod):
    import serpent_man_afar as afar
    import serpent_man_blows as blows
    import serpent_man_fall as fall
    from biped_blow import reachable
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod)] + [make(sk, mod) for make in (turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made(), *afar.made())]
