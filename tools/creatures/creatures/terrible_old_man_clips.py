"""
The Terrible Old Man's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json). The tale gives his carriage to the robbers' eyes: "a tottering, almost helpless greybeard, who could not walk without
the aid of his knotted cane, and whose thin, weak hands shook pitifully"; and at the gate "leaning quietly on his knotted cane". So he
stands stooped over the cane in his right hand, its foot set down before his right foot, and the left hand at his side shakes; his head
is brought up from the stoop to look out from under the brow, and it turns slowly to what is there. He walks short-stepped on the
cane, its foot set down with the left foot and left behind as he goes on, and he hurries, when he hurries, bent low and too quick for
what he seems, the cane carried off the ground (every pose and timing here invented, fitting: the sheet). Two clips the game lays over
whatever plays (render/models/modelPlayer.ts): `speak`, his jaw to his recorded lines, and `phase`, in terrible_old_man_fall.py. His
blows are in _blows.py, his stagger, fall and coming in _fall.py.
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

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['terrible_old_man']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import terrible_old_man as made
    return biped.swung(made, s, forward, out)


def shaking(f, ch, k=1.0):
    """"whose thin, weak hands shook pitifully": a small quick tremor in the left hand and the right on the cane (a loop's whole number of
    beats: 12 frames, five a second), swelling and easing."""
    a = sin(tau * f / 12.0) * (0.6 + 0.4 * sin(tau * f / 240.0) ** 2) * k
    ch.add('wristL', (3.5 * a, 0.0, 2.0 * a))
    ch['curlL'] = (float(ch.v('curlL', (30.0,))[0]) + 6.0 * a,)
    ch.add('handL', (0.0, 0.0025 * a, 0.002 * a))
    ch.add('handR', (0.0015 * a, 0.002 * a, 0.0))


def idle(sk, mod):
    c = Clip('idle', 480, loop=True, base=mod.base(sk))

    def life(f, ch):  # a thin old breath; the weight on the cane
        u = f / 480.0
        draw = max(0.0, wander(u, 6, seed=2.3)) ** 1.5
        ch.add('chest', (-1.0 * draw, 0.0, 0.0))
        ch.add('clavL', (0.0, 0.0, 0.7 * draw))
        ch.add('clavR', (0.0, 0.0, -0.7 * draw))
        ch.add('hips', (0.0, 0.002 * draw, 0.0))
        shaking(f, ch)
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0))
    c.key(100, ease='smooth', head=(-2, 12, 0), neck=(0, 5, 0), jaw=(0, 0, 0))  # he looks slowly to what is there, and keeps looking
    c.key(210, ease='smooth', head=(-2, 11, 0), neck=(0, 5, 0), jaw=(3, 0, 0))  # the mouth works a little in the beard
    c.key(240, ease='smooth', head=(1, 2, 2), neck=(0, 1, 0), jaw=(0, 0, 0))
    c.key(330, ease='smooth', head=(1, 2, 2), neck=(0, 1, 0), jaw=(0, 0, 0))
    c.key(410, ease='smooth', head=(-2, -9, -1), neck=(0, -4, 0), jaw=(2, 0, 0))
    c.key(480, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0))
    c.layer(life)
    for a in FEET:
        c.plant(a, 0, 480)
    return c


def cane_step(u, stride, start, duty, x, z, lift=0.06):
    """Where the cane's foot is at `u` of a stride: set down at `start` ahead of where it is carried, left on the ground as the body goes
    on over it for `duty` of the cycle, then swung on again."""
    v = (u - start) % 1.0
    front = z + stride * duty / 2
    if v < duty:
        return np.array([x, 0.02, front - stride * v])
    t = (v - duty) / (1 - duty)
    s = t * t * (3 - 2 * t)
    return np.array([x, 0.02 + lift * sin(pi * t), front - stride * duty * (1 - s)])


WALK = 0.78  # metres a cycle: two short steps


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.014 * sin(a - 0.5), -0.025 + 0.008 * cos(2 * (a - 0.3 * tau)), 0.0))
    ch.add('hips_rot', (0.0, -5.0 * cos(a), 3.0 * sin(a - 0.5)))
    ch.add('spine', (0.0, 2.0 * cos(a), -1.5 * sin(a - 0.5)))
    ch.add('chest', (1.0 + 0.8 * cos(2 * a), 2.5 * cos(a), -1.5 * sin(a - 0.5)))  # tottering: the stoop rocks over each foot
    ch.add('head', (0.0, -2.0 * cos(a), 1.2 * sin(a - 0.5)))
    ch.add('hangL', swung('L', -8.0 * cos(a), 5.0))
    ch.add('handR', (0.0, 0.012 * cos(a - 0.4), 0.04 * sin(a)))  # the hand rides the cane forward as it is swung, and sinks onto it as it is set
    ch['tip'] = cane_step(u, WALK, 0.0, 0.55, -0.32, 0.3)
    shaking(u * 60.0, ch, 0.6)


walk = gaitkit.gait('walk', 60, WALK, {'L': gaitkit.Foot(0.0, 0.66, lift=0.04, strike=8, push=18, flat=0.16, rise=0.66, yaw=-6),
                                       'R': gaitkit.Foot(0.5, 0.66, lift=0.04, strike=8, push=18, flat=0.16, rise=0.66, yaw=-6)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a - 0.4), -0.07 + 0.02 * cos(2 * (a - 0.27 * tau)), 0.03))
    ch.add('hips_rot', (8.0, -7.0 * cos(a), 2.5 * sin(a - 0.4)))
    ch.add('spine', (5.0, 3.0 * cos(a), -1.0 * sin(a - 0.4)))
    ch.add('chest', (8.0 + 1.5 * cos(2 * a), 5.0 * cos(a), -1.5 * sin(a - 0.4)))  # bent low over the legs, too quick for what he seems
    ch.add('neck', (-4.0, 0.0, 0.0))
    ch.add('head', (-12.0, -3.0 * cos(a), 1.0 * sin(a - 1.0)))  # the face held up and on what he goes at
    ch.add('hangL', swung('L', 4.0 - 18.0 * cos(a), 12.0) + [0.0, 0.04, 0.0])
    ch.add('handR', (-0.03, 0.06 + 0.02 * cos(a), 0.06 + 0.05 * sin(a)))
    ch['tip'] = np.array([-0.4, 0.22 + 0.04 * cos(a), 0.62 + 0.06 * sin(a)])  # the cane carried, its foot off the ground, ahead
    ch['curlL'] = (60.0,)


run = gaitkit.gait('run', 42, 1.55, {'L': gaitkit.Foot(0.0, 0.5, lift=0.07, strike=8, push=22, flat=0.12, rise=0.56, yaw=-6),
                                     'R': gaitkit.Foot(0.5, 0.5, lift=0.07, strike=8, push=22, flat=0.12, rise=0.56, yaw=-6)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a), -0.008 + 0.005 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (0.0, 11.0, 0.0))  # his regard goes first where he turns
    ch.add('hangL', swung('L', -4.0 * cos(a), 5.0))
    ch['tip'] = np.array([-0.32 + 0.05 * sin(a), 0.02 + 0.04 * max(0.0, sin(a)), 0.33])  # the cane shuffled round with him


turn = gaitkit.turn('turn', 50, 0.7, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.03)

# struck, he gives as a frail body does, onto the cane, and the head comes back to what struck him
hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.004, -0.04), spine=(-4, 0, 0), chest=(-8, 0, 2), neck=(-5, 0, 0), head=(-12, 3, -4), jaw=(7, 0, 0),
                            hangL=(0.02, 0.07, -0.03))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.01, 0.05), spine=(5, 0, 0), chest=(9, 0, -2), neck=(4, 0, 0), head=(9, -3, 3),
                           hangL=(0.0, 0.03, 0.06))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.03, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -8, 7), neck=(0, -5, 4), head=(3, -10, 8),
                           hangL=(0.05, 0.05, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.03, -0.01, 0.0), hips_rot=(0, 3, -3), chest=(3, 8, -8), neck=(0, 5, -4), head=(-2, 12, -10),
                            hangL=(0.01, 0.02, 0.0))


def speak(sk, mod):
    """His jaw to his lines (a loop laid over whatever plays while he speaks): the old mouth working in the beard, the head nodding a
    little, as one talks to his bottles."""
    c = Clip('speak', 48, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 48.0
        ch['jaw'] = (2.0 + 7.0 * max(0.0, sin(tau * k * 3.0)) ** 2 + 3.0 * max(0.0, sin(tau * k * 5.0 + 0.6)), 0.0, 0.0)
        ch.add('head', (3.0 + 2.5 * sin(tau * k * 2.0), 4.0 * sin(tau * k * 1.0 + 0.4), 0.0))
    c.layer(mouth)
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import terrible_old_man_blows as blows
    import terrible_old_man_fall as fall
    more = [make(sk, mod) for make in (*fall.made(), *blows.blows())]
    return carried + more + [speak(sk, mod)]
