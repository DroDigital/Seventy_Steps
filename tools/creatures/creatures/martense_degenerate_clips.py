"""
The Martense degenerate's clips (docs/creature_models/martense_degenerate.md). The tale gives its motion and its sound: "a daemon,
rat-like scurrying from pits remote and unimaginable, a hellish panting and stifled grunting"; "It had rested a heavy arm or fore leg on
my chest"; "They were so hideously silent"; "those eyes still stared with vacuous viciousness". So it is carried hunched on its two bowed
legs, the long heavy arms hanging, panting with its fangs a little apart and its eyes fixed; it walks on two with a rolling, bow-legged
waddle, the arms swung; it runs down on all four, the hind legs bounding together and the forelimbs reaching and taking the ground in
turn. Its blows are martense_degenerate_blows.py and martense_degenerate_cries.py, its stagger and its fall martense_degenerate_fall.py.
What the tale does not stage (how it breathes, turns, flinches) is invented to fit it, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import biped
import biped_gait as gaitkit
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['martense_degenerate']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import martense_degenerate as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    """Hunched and still but for its panting: quick shallow breaths through the bared fangs ("a hellish panting"), a stifled grunt
    now and then that jerks the head, the eyes held on what it watches, the talons closing and opening."""
    n = 240
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def pant(f, ch):
        u = f / n
        quick = 0.5 + 0.5 * sin(tau * 22 * u)  # 22 shallow breaths a loop
        deep = max(0.0, wander(u, 4, seed=3.7))
        ch.add('chest', (-1.6 * quick * (0.6 + deep), 0.0, 0.0))
        ch.add('spine', (-0.6 * quick, 0.0, 0.0))
        ch.add('hips', (0.0, 0.006 * quick, 0.0))
        ch.add('jaw', (4.0 + 5.0 * quick * (0.5 + deep), 0.0, 0.0))
        for s, seed in (('L', 1.1), ('R', 5.3)):
            ch.add('curl' + s, (12.0 * max(0.0, wander(u, 3, seed=seed)),))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.key(60, ease='smooth', head=(-3, 6, 1), neck=(-1, 3, 0), chest=(0, 1, 0))
    c.key(118, ease='smooth', head=(-3, 6, 1), neck=(-1, 3, 0), chest=(0, 1, 0))
    c.key(124, ease='out', head=(5, 2, -3), neck=(3, 1, 0), chest=(2, 0, 0))  # a stifled grunt: the head jerked down and back
    c.key(140, ease='smooth', head=(-1, -2, 0), neck=(0, -1, 0), chest=(0, 0, 0))
    c.key(200, ease='smooth', head=(-2, -7, -1), neck=(0, -4, 0), chest=(0, -2, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.layer(pant)
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _waddle(u, ch, swing):
    """On two bowed legs: the trunk rolled over each foot as it takes the weight, the hunched head bobbed, the long arms swung wide of
    the knees against the legs."""
    a = tau * u
    ch.add('hips', (0.03 * sin(a), -0.02 + 0.018 * cos(2 * a), 0.0))
    ch.add('hips_rot', (3.0 + 2.0 * cos(2 * a), 6.0 * sin(a), -5.0 * sin(a)))
    ch.add('spine', (0.0, -3.0 * sin(a), 2.0 * sin(a)))
    ch.add('chest', (2.0 * cos(2 * a), -5.0 * sin(a), 3.0 * sin(a)))
    ch.add('neck', (-2.0 * cos(2 * a), 3.0 * sin(a), 0.0))
    ch.add('head', (-3.0 * cos(2 * a + 0.4), 4.0 * sin(a), -2.0 * sin(a)))
    ch.add('jaw', (5.0 + 3.0 * max(0.0, cos(2 * a)), 0.0, 0.0))
    ch.add('hangL', swung('L', -20.0 * sin(a), 14.0 + 3.0 * cos(a)))
    ch.add('hangR', swung('R', 20.0 * sin(a), 14.0 - 3.0 * cos(a)))


walk = gaitkit.gait('walk', 56, 0.82, {'L': gaitkit.Foot(0.0, 0.62, lift=0.1, strike=8, push=24, flat=0.14, rise=0.6, yaw=-12),
                                       'R': gaitkit.Foot(0.5, 0.62, lift=0.1, strike=8, push=24, flat=0.14, rise=0.6, yaw=-12)}, _waddle)


def _scurry(u, ch, swing):
    """Down on all four and bounding: the hind legs thrust together, the trunk stretched long, the forelimbs flung out and taking the
    ground one after the other, the head held low and level ("a daemon, rat-like scurrying")."""
    a = tau * u
    ch.add('hips', (0.0, -0.11 + 0.05 * sin(a + 0.6), 0.06 + 0.03 * cos(a)))
    ch.add('hips_rot', (20.0 + 6.0 * sin(a + 1.0), 0.0, 2.0 * sin(a)))
    ch.add('spine', (6.0 + 4.0 * sin(a + 0.4), 0.0, 0.0))
    ch.add('chest', (4.0 + 3.0 * sin(a + 0.2), 0.0, 0.0))
    ch.add('neck', (-26.0 - 6.0 * sin(a + 0.2), 0.0, 0.0))
    ch.add('head', (-24.0 - 6.0 * sin(a), 0.0, 0.0))
    ch.add('jaw', (8.0 + 6.0 * max(0.0, sin(a - 0.6)), 0.0, 0.0))
    for side, lag, sign in (('L', 0.0, 1.0), ('R', 0.9, -1.0)):
        ch.add('foot' + side, (0.07 * sign, 0.0, 0.0))  # the hind legs bowed wide, the knees out past the chest
        ch['knee' + side] = (1.0 * sign, 0.0, 0.6)
        reach = sin(a + 2.2 + lag)
        ch.add('hang' + side, swung(side, 10.0 + 35.0 * reach, 22.0) + [0.0, 0.05 * max(0.0, reach), 0.0])
        ch.add('wrist' + side, (-6.0 + 16.0 * reach, 0.0, 0.0))
        ch.add('curl' + side, (14.0,))


run = gaitkit.gait('run', 30, 1.35, {'L': gaitkit.Foot(0.0, 0.42, lift=0.16, strike=6, push=30, flat=0.12, rise=0.55, yaw=-12),
                                     'R': gaitkit.Foot(0.08, 0.42, lift=0.17, strike=6, push=30, flat=0.12, rise=0.55, yaw=-12)}, _scurry)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.015 * sin(a), -0.035 + 0.01 * cos(2 * a), 0.0))
    ch.add('hips_rot', (4.0, 0.0, 0.0))
    ch.add('chest', (2.0, 5.0, 0.0))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (-2.0, 10.0, 0.0))  # the eyes go round first
    ch.add('hangL', swung('L', 8.0 - 6.0 * cos(a), 14.0))
    ch.add('hangR', swung('R', 8.0 + 6.0 * cos(a), 14.0))


turn = gaitkit.turn('turn', 48, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.07)

hurt_front = gaitkit.flinch('hurt_front', 24, 5, hips=(0.0, -0.01, -0.035), spine=(-3, 0, 0), chest=(-6, 0, 3), neck=(-3, 0, 0), head=(-10, 4, -3),
                            jaw=(12, 0, 0), hangL=(0.03, 0.05, -0.04), hangR=(-0.02, 0.04, -0.05))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips=(0.0, -0.012, 0.04), spine=(5, 0, 0), chest=(8, 0, -2), neck=(5, 0, 0), head=(9, -4, 2), jaw=(6, 0, 0),
                           hangL=(0.0, 0.03, 0.06), hangR=(0.0, 0.03, 0.06))
hurt_left = gaitkit.flinch('hurt_left', 24, 5, hips=(-0.03, -0.008, 0.0), hips_rot=(0, -4, 4), chest=(2, -7, 7), neck=(0, -4, 4), head=(3, -9, 7),
                           jaw=(9, 0, 0), hangL=(0.05, 0.04, 0.0), hangR=(-0.01, 0.01, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.03, -0.008, 0.0), hips_rot=(0, 4, -4), chest=(2, 7, -7), neck=(0, 4, -4), head=(3, 9, -7),
                            jaw=(9, 0, 0), hangL=(0.01, 0.01, 0.0), hangR=(-0.05, 0.04, 0.0))


def clips(sk, mod):
    import martense_degenerate_blows as blows
    import martense_degenerate_cries as cries
    import martense_degenerate_fall as fall
    from biped_blow import reachable
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod)] + [make(sk, mod) for make in (turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made(), *cries.made())]
