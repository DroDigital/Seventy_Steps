"""
The priest's carried clips (docs/creature_models/dagon_priest.md): "the hunched shape ... a humped figure ... almost hopping", in "some
peculiar vestments" and "the tall tiara". So it is carried bowed, the robed arms held out before it and the paws a little down; it goes by
short steps that are nearly hops, both feet leaving almost together, the hunched trunk bobbing on each; its head is carried up under the
weight of the tiara. Its blows are dagon_priest_blows.py, its rites dagon_priest_rites.py, its stagger and its fall dagon_priest_fall.py.
What the tale does not give (its breath, its turn, its flinches) is invented to fit it, and listed in the sheet.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['dagon_priest']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import dagon_priest as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(70, ease='smooth', head=(-3, 10, 2), neck=(0, 5, 0))  # the snout carried slowly round under the tiara
    c.key(130, ease='smooth', head=(-2, 9, 2), neck=(0, 5, 0))
    c.key(200, ease='smooth', head=(1, -9, -2), neck=(0, -5, 0))
    c.key(250, ease='smooth', head=(1, -8, -2), neck=(0, -4, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))

    def breath(f, ch):  # slow breaths, the humped back rising on each; the paws working, as at a prayer
        draw = max(0.0, wander(f / n, 4, seed=1.7)) ** 1.3
        ch.add('hips', (0.0, 0.006 * draw, 0.0))
        ch.add('chest', (-2.0 * draw, 0.0, 0.0))
        ch.add('head', (1.5 * draw, 0.0, 0.0))
        ch.add('jaw', (2.5 * max(0.0, wander(f / n, 7, seed=0.4)), 0.0, 0.0))  # its lips moving: a prayer under the breath
        ch.add('hangL', (0.0, 0.012 * sin(tau * f / 100.0), 0.01 * sin(tau * f / 150.0)))
        ch.add('hangR', (0.0, 0.012 * sin(tau * f / 100.0 + 1.3), 0.01 * sin(tau * f / 150.0 + 0.7)))
        ch['curlL'] = (22.0 + 14.0 * (0.5 + 0.5 * sin(tau * f / 60.0)),)
    c.layer(breath)
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _hop_carriage(u, ch, swing):
    """A step that is nearly a hop: down a little as both feet take it, up off them, the humped trunk bobbing and the tiara nodding."""
    a = tau * u
    ch.add('hips', (0.0, -0.02 - 0.025 * sin(2 * a), 0.0))
    ch.add('hips_rot', (2.0 + 2.0 * sin(2 * a + 0.6), 0.0, 1.5 * sin(a)))
    ch.add('chest', (2.0 * sin(2 * a + 0.3), 0.0, -1.0 * sin(a)))
    ch.add('neck', (-1.5 * sin(2 * a + 0.3), 0.0, 0.0))
    ch.add('head', (-2.5 * sin(2 * a), 0.0, 0.0))
    ch.add('hangL', swung('L', 3.0 * sin(2 * a + 0.8), 2.0) + [0.0, 0.01 * sin(2 * a + 1.2), 0.0])
    ch.add('hangR', swung('R', 3.0 * sin(2 * a + 0.8), 2.0) + [0.0, 0.01 * sin(2 * a + 1.2), 0.0])


walk = gaitkit.gait('walk', 60, 0.62, {'L': gaitkit.Foot(0.0, 0.56, lift=0.05, strike=6, push=16, flat=0.14, rise=0.7, yaw=-6),
                                       'R': gaitkit.Foot(0.5, 0.56, lift=0.05, strike=6, push=16, flat=0.14, rise=0.7, yaw=-6)}, _hop_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.0, -0.04 - 0.045 * sin(2 * a), 0.02))
    ch.add('hips_rot', (6.0 + 3.0 * sin(2 * a + 0.6), 0.0, 2.0 * sin(a)))
    ch.add('chest', (4.0 + 3.0 * sin(2 * a + 0.3), 0.0, -1.5 * sin(a)))
    ch.add('neck', (-4.0 - 2.0 * sin(2 * a + 0.3), 0.0, 0.0))
    ch.add('head', (-4.0 - 3.0 * sin(2 * a), 0.0, 0.0))
    ch.add('jaw', (6.0, 0.0, 0.0))
    ch.add('hangL', swung('L', 6.0 * sin(2 * a + 0.8), 4.0) + [0.0, 0.02 * sin(2 * a + 1.2), 0.0])
    ch.add('hangR', swung('R', 6.0 * sin(2 * a + 0.8), 4.0) + [0.0, 0.02 * sin(2 * a + 1.2), 0.0])


run = gaitkit.gait('run', 44, 1.0, {'L': gaitkit.Foot(0.0, 0.46, lift=0.08, strike=6, push=22, flat=0.12, rise=0.6, yaw=-6),
                                    'R': gaitkit.Foot(0.5, 0.46, lift=0.08, strike=6, push=22, flat=0.12, rise=0.6, yaw=-6)}, _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.0, -0.01 + 0.008 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('neck', (0.0, 5.0, 0.0))
    ch.add('head', (0.0, 8.0, 0.0))
    ch.add('hangL', swung('L', -3.0 * cos(a), 2.0))
    ch.add('hangR', swung('R', 3.0 * cos(a), 2.0))


turn = gaitkit.turn('turn', 56, 0.75, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.04)

hurt_front = gaitkit.flinch('hurt_front', 24, 5, hips=(0.0, 0.004, -0.03), spine=(-4, 0, 0), chest=(-8, 0, 2), neck=(-4, 0, 0), head=(-10, 3, -3), jaw=(10, 0, 0),
                            hangL=(0.0, 0.05, -0.04), hangR=(0.0, 0.05, -0.05))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips=(0.0, -0.008, 0.035), spine=(4, 0, 0), chest=(7, 0, -2), neck=(4, 0, 0), head=(8, -3, 2), jaw=(6, 0, 0),
                           hangL=(0.0, 0.02, 0.04), hangR=(0.0, 0.02, 0.04))
hurt_left = gaitkit.flinch('hurt_left', 24, 5, hips=(-0.025, -0.006, 0.0), hips_rot=(0, -3, 3), chest=(2, -7, 6), neck=(0, -4, 4), head=(2, -8, 6), jaw=(8, 0, 0),
                           hangL=(0.03, 0.04, 0.0), hangR=(-0.01, 0.01, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.025, -0.006, 0.0), hips_rot=(0, 3, -3), chest=(2, 7, -6), neck=(0, 4, -4), head=(2, 8, -6), jaw=(8, 0, 0),
                            hangL=(0.01, 0.01, 0.0), hangR=(-0.03, 0.04, 0.0))


def clips(sk, mod):
    import dagon_priest_blows as blows
    import dagon_priest_fall as fall
    import dagon_priest_rites as rites
    from biped_blow import reachable
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn)]
    more = [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right, *fall.made(), *blows.made(), *rites.made())]
    from dagon_priest_charm import hung
    hang = hung(mod, sk)
    return [c.layer(hang) for c in carried + [c.layer(reachable(mod, sk)) for c in more]]
