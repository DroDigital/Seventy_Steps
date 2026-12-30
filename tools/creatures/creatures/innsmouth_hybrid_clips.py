"""
The Innsmouth man's carried clips (docs/creature_models/innsmouth_hybrid.md). The tale gives the people's carriage and their gait: "a
certain stoop", "he walked with a certain shambling gait", "queer, ungainly", "a peculiar shambling ... gait"; and the hunt's "lanterns
bobbing in the darkness". So it is carried stooped, the narrow head thrust forward on its creased neck and the unwinking eyes up, the
large hands hanging, the lantern in the left; it goes by shambling, lurching steps, the trunk rolling over each foot and the lantern
bobbing. Its blows are innsmouth_hybrid_blows.py, its stagger and its fall innsmouth_hybrid_fall.py. What the tale does not give (its
breath, its turn, its flinches) is invented to fit it, and listed in the sheet.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['innsmouth_hybrid']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import innsmouth_hybrid as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(60, ease='smooth', head=(-2, 12, 2), neck=(0, 6, 0))  # the narrow head turned slowly, the eyes that never wink with it
    c.key(120, ease='smooth', head=(-2, 11, 2), neck=(0, 6, 0))
    c.key(190, ease='smooth', head=(1, -10, -2), neck=(0, -5, 0))
    c.key(250, ease='smooth', head=(1, -9, -2), neck=(0, -5, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))

    def breath(f, ch):  # slow, wet breaths through the mouth, the long lip working; the lantern held a little up and let down
        draw = max(0.0, wander(f / n, 5, seed=0.9)) ** 1.3
        ch.add('hips', (0.0, 0.005 * draw, 0.0))
        ch.add('chest', (-2.0 * draw, 0.0, 0.0))
        ch.add('head', (1.2 * draw, 0.0, 0.0))
        ch.add('jaw', (3.0 * draw + 2.0 * max(0.0, wander(f / n, 9, seed=2.3)), 0.0, 0.0))
        ch.add('hangL', (0.0, 0.012 * sin(tau * f / 150.0), 0.008 * sin(tau * f / 100.0)))
        ch.add('hangR', (0.0, 0.01 * sin(tau * f / 150.0 + 1.1), 0.0))
        ch.add('lantern', (3.0 * sin(tau * f / 100.0), 0.0, 2.0 * sin(tau * f / 150.0)))
    c.layer(breath)
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _shamble(u, ch, swing):
    """A shambling step: the trunk rolled over the foot that takes it and dropped a little on each, the head bobbing forward, the free
    hand swinging loose and the lantern bobbing on its bail."""
    a = tau * u
    ch.add('hips', (0.012 * sin(a), -0.02 - 0.02 * sin(2 * a), 0.0))
    ch.add('hips_rot', (2.0 + 1.5 * sin(2 * a + 0.6), 3.0 * sin(a), 3.0 * sin(a)))
    ch.add('chest', (1.5 * sin(2 * a + 0.3), -4.0 * sin(a), -2.5 * sin(a)))
    ch.add('neck', (-1.5 * sin(2 * a + 0.5), 0.0, 0.0))
    ch.add('head', (-3.0 * sin(2 * a + 0.2), 2.0 * sin(a), 1.5 * sin(a)))
    ch.add('hangL', swung('L', -4.0 * sin(a), 2.0) + [0.0, 0.01 * sin(2 * a + 1.2), 0.0])
    ch.add('hangR', swung('R', 9.0 * sin(a), 3.0) + [0.0, 0.01 * sin(2 * a + 1.2), 0.0])
    ch.add('lantern', (10.0 * sin(a + 0.6), 0.0, 4.0 * sin(2 * a)))


walk = gaitkit.gait('walk', 64, 0.72, {'L': gaitkit.Foot(0.0, 0.6, lift=0.06, strike=4, push=14, flat=0.16, rise=0.7, yaw=-10),
                                       'R': gaitkit.Foot(0.5, 0.6, lift=0.07, strike=4, push=14, flat=0.16, rise=0.7, yaw=-10)}, _shamble)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a), -0.04 - 0.035 * sin(2 * a), 0.02))
    ch.add('hips_rot', (8.0 + 2.5 * sin(2 * a + 0.6), 4.0 * sin(a), 3.0 * sin(a)))
    ch.add('chest', (4.0 + 2.0 * sin(2 * a + 0.3), -6.0 * sin(a), -2.0 * sin(a)))
    ch.add('neck', (-4.0, 0.0, 0.0))
    ch.add('head', (-6.0 - 3.0 * sin(2 * a), 0.0, 0.0))
    ch.add('jaw', (8.0, 0.0, 0.0))
    ch.add('hangL', swung('L', -10.0 * sin(a), 4.0) + [0.0, 0.03, 0.0])
    ch.add('hangR', swung('R', 22.0 * sin(a), 6.0) + [0.0, 0.04 + 0.02 * sin(2 * a), 0.0])
    ch.add('lantern', (18.0 * sin(a + 0.8), 0.0, 6.0 * sin(2 * a)))


run = gaitkit.gait('run', 42, 1.3, {'L': gaitkit.Foot(0.0, 0.42, lift=0.1, strike=6, push=24, flat=0.12, rise=0.6, yaw=-8),
                                    'R': gaitkit.Foot(0.5, 0.42, lift=0.1, strike=6, push=24, flat=0.12, rise=0.6, yaw=-8)}, _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.0, -0.01 + 0.008 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (0.0, 9.0, 0.0))
    ch.add('hangL', swung('L', -3.0 * cos(a), 2.0))
    ch.add('hangR', swung('R', 4.0 * cos(a), 2.0))
    ch.add('lantern', (0.0, 0.0, -8.0 * sin(a)))


turn = gaitkit.turn('turn', 56, 0.75, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05)

hurt_front = gaitkit.flinch('hurt_front', 24, 5, hips=(0.0, 0.004, -0.03), spine=(-4, 0, 0), chest=(-8, 0, 2), neck=(-4, 0, 0), head=(-10, 3, -3), jaw=(10, 0, 0),
                            hangL=(0.0, 0.05, -0.04), hangR=(0.0, 0.05, -0.05), lantern=(-12, 0, 0))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips=(0.0, -0.008, 0.035), spine=(4, 0, 0), chest=(7, 0, -2), neck=(4, 0, 0), head=(8, -3, 2), jaw=(6, 0, 0),
                           hangL=(0.0, 0.02, 0.04), hangR=(0.0, 0.02, 0.04), lantern=(12, 0, 0))
hurt_left = gaitkit.flinch('hurt_left', 24, 5, hips=(-0.025, -0.006, 0.0), hips_rot=(0, -3, 3), chest=(2, -7, 6), neck=(0, -4, 4), head=(2, -8, 6), jaw=(8, 0, 0),
                           hangL=(0.03, 0.04, 0.0), hangR=(-0.01, 0.01, 0.0), lantern=(0, 0, -10))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.025, -0.006, 0.0), hips_rot=(0, 3, -3), chest=(2, 7, -6), neck=(0, 4, -4), head=(2, 8, -6), jaw=(8, 0, 0),
                            hangL=(0.01, 0.01, 0.0), hangR=(-0.03, 0.04, 0.0), lantern=(0, 0, 10))


def clips(sk, mod):
    import innsmouth_hybrid_blows as blows
    import innsmouth_hybrid_care as care
    import innsmouth_hybrid_fall as fall
    import innsmouth_hybrid_lantern as lantern
    from biped_blow import reachable
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn)]
    more = [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right, *fall.made(), *blows.made(), *care.made())]
    hang = lantern.hung(mod, sk)
    return [c.layer(hang) for c in carried + [c.layer(reachable(mod, sk)) for c in more]]
