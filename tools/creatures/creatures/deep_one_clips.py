"""
The Deep One's clips (docs/creature_models/deep_one.md), on Mother Hydra's (mother_hydra_clips.py) at its own size. The tale gives their
motion: "They hopped irregularly, sometimes on two legs and sometimes on four"; "flopping, hopping"; "the ground almost shaking with their
alien-rhythmed footfalls"; their gills are "palpitating", their eyes "never closed". So it is carried crouched and breathing through the
frills at its neck; it goes by hops, both feet leaving the ground all but together and not quite in time, the long paws swung; its blows
are deep_one_blows.py and deep_one_cries.py, its stagger and its fall deep_one_fall.py. What is not in the tale (how it breathes, turns,
flinches) is invented to fit it, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from keykit import Clip
from motion import wander

from deep_one_poses import FLARE

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['deep_one']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import deep_one as made
    return biped.swung(made, s, forward, out)


def palpitate(n, beats, depth=7.0, least=3.0, pouch=5.0):
    """A loop's layer: the gills' frills opening and closing ("palpitating gills"), the two a little out of time, and the throat with them."""
    def layer(f, ch):
        u = (f % n) / n
        for s, seed in (('L', 1.3), ('R', 2.9)):
            a = least + depth * max(0.0, wander(u, beats, seed=seed)) ** 0.8
            ch.add('gill' + s, (0.0, FLARE[s] * a, 0.0))
        ch.add('throat', (pouch * (0.5 + 0.5 * wander(u, beats, seed=0.6)), 0.0, 0.0))
    return layer


def idle(sk, mod):
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def breath(f, ch):  # slow breaths, the lean trunk rising on each and the paws with it
        draw = max(0.0, wander(f / n, 5, seed=2.2)) ** 1.4
        ch.add('hips', (0.0, 0.012 * draw, 0.0))
        ch.add('spine', (-1.2 * draw, 0.0, 0.0))
        ch.add('chest', (-2.4 * draw, 0.0, 0.0))
        ch.add('head', (2.0 * draw, 0.0, 0.0))
        ch.add('jaw', (3.0 * draw, 0.0, 0.0))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.key(80, ease='smooth', head=(-2, 9, 2), neck=(0, 5, 0), chest=(0, 2, 0))  # the unlidded eyes carried slowly from side to side
    c.key(140, ease='smooth', head=(-2, 8, 2), neck=(0, 5, 0), chest=(0, 2, 0))
    c.key(210, ease='smooth', head=(1, -8, -2), neck=(0, -4, 0), chest=(0, -2, 0))
    c.key(262, ease='smooth', head=(1, -7, -2), neck=(0, -4, 0), chest=(0, -2, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.layer(breath).layer(palpitate(n, 14))
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _hop_carriage(u, ch, swing):
    """A hop: down into the haunches while the feet are on the ground, up and forward off them, the paws swung ahead in the air and put
    down toward the ground as it lands."""
    s = (u - 0.03) % 1.0
    a = tau * s
    ch.add('hips', (0.0, -0.05 - 0.12 * sin(a), 0.03 * cos(a)))
    ch.add('hips_rot', (7.0 + 9.0 * sin(a + 0.7), 0.0, 1.5 * sin(tau * u)))
    ch.add('spine', (3.0 + 4.0 * sin(a + 0.4), 0.0, 0.0))
    ch.add('chest', (3.0 + 5.0 * sin(a + 0.2), 0.0, 0.0))
    ch.add('neck', (-4.0 - 5.0 * sin(a + 0.2), 0.0, 0.0))
    ch.add('head', (-5.0 - 7.0 * sin(a), 0.0, 0.0))
    ch.add('jaw', (4.0 * max(0.0, sin(a - 0.4)), 0.0, 0.0))
    for side in 'LR':
        if swing[side] >= 0.0:  # in the air the legs trail and are gathered again
            ch.add('foot' + side, (0.0, 0.12 * sin(pi * swing[side]), 0.0))
        ch.add('hang' + side, swung(side, 4.0 - 26.0 * sin(a + 0.5), 10.0 + 6.0 * max(0.0, -sin(a))) + [0.0, 0.03 * max(0.0, sin(a - 0.2)), 0.0])
        ch.add('gill' + side, (0.0, FLARE[side] * (5.0 + 8.0 * max(0.0, -sin(a))), 0.0))


walk = gaitkit.gait('walk', 60, 0.9, {'L': gaitkit.Foot(0.0, 0.5, lift=0.14, strike=4, push=30, flat=0.1, rise=0.6, yaw=-8),
                                      'R': gaitkit.Foot(0.07, 0.5, lift=0.16, strike=4, push=30, flat=0.1, rise=0.6, yaw=-8)}, _hop_carriage)

run = gaitkit.gait('run', 40, 1.5, {'L': gaitkit.Foot(0.0, 0.45, lift=0.2, strike=4, push=22, flat=0.1, rise=0.6, yaw=-8),
                                    'R': gaitkit.Foot(0.07, 0.45, lift=0.22, strike=4, push=22, flat=0.1, rise=0.6, yaw=-8)}, _hop_carriage)  # (the run is the hop, longer and quicker)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a), -0.03 + 0.012 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('neck', (0.0, 5.0, 0.0))
    ch.add('head', (0.0, 8.0, 0.0))
    ch.add('hangL', swung('L', -5.0 * cos(a), 8.0))
    ch.add('hangR', swung('R', 5.0 * cos(a), 8.0))
    for side in 'LR':
        ch.add('gill' + side, (0.0, FLARE[side] * 5.0, 0.0))


turn = gaitkit.turn('turn', 56, 0.75, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.06)

hurt_front = gaitkit.flinch('hurt_front', 26, 5, hips=(0.0, 0.004, -0.03), spine=(-4, 0, 0), chest=(-7, 0, 2), neck=(-4, 0, 0), head=(-9, 3, -3), jaw=(8, 0, 0),
                            gillL=(0, -14, 0), gillR=(0, 14, 0), hangL=(0.02, 0.04, -0.03), hangR=(-0.02, 0.04, -0.04))
hurt_back = gaitkit.flinch('hurt_back', 28, 6, hips=(0.0, -0.008, 0.035), spine=(4, 0, 0), chest=(7, 0, -2), neck=(4, 0, 0), head=(8, -3, 2),
                           gillL=(0, -12, 0), gillR=(0, 12, 0), hangL=(0.0, 0.02, 0.05), hangR=(0.0, 0.02, 0.05))
hurt_left = gaitkit.flinch('hurt_left', 26, 5, hips=(-0.025, -0.006, 0.0), hips_rot=(0, -3, 3), chest=(2, -6, 6), neck=(0, -4, 4), head=(2, -8, 6),
                           gillL=(0, -16, 0), hangL=(0.04, 0.03, 0.0), hangR=(-0.01, 0.01, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 26, 5, hips=(0.025, -0.006, 0.0), hips_rot=(0, 3, -3), chest=(2, 6, -6), neck=(0, 4, -4), head=(2, 8, -6),
                            gillR=(0, 16, 0), hangL=(0.01, 0.01, 0.0), hangR=(-0.04, 0.03, 0.0))


def clips(sk, mod):
    import deep_one_blows as blows
    import deep_one_cries as cries
    import deep_one_fall as fall
    from biped_blow import reachable
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod)] + [make(sk, mod) for make in (turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made(), *cries.made())]
