"""
Edward Hutchinson's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json). The tale shows nothing he does with his body; so every pose, gait and timing is invented, fitting (the sheet: "slow
and still, the cloak hanging straight"): tall, the hooded head a little bowed, the long pale hands held before him, the wide sleeves
hanging from them. He walks slowly and evenly, the feet hidden by the hem, the cloak's skirts swung only by his knees (drape.py); he runs
with long strides, the trunk hardly moved, the hands kept before him. Two clips the game lays over whatever plays
(render/models/modelPlayer.ts): `speak`, his jaw to his recorded lines, and `phase`, in edward_hutchinson_fall.py. His blows are in
_blows.py and _arts.py; his stagger, fall and coming in _fall.py.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['edward_hutchinson']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import edward_hutchinson as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    c = Clip('idle', 480, loop=True, base=mod.base(sk))

    def life(f, ch):  # hardly any breath: he is older than memory, and very still; only the long fingers move, slowly
        u = f / 480.0
        draw = max(0.0, wander(u, 3, seed=2.3)) ** 1.5
        ch.add('chest', (-0.6 * draw, 0.0, 0.0))
        ch.add('curlL', (6.0 * sin(tau * f / 160.0),))
        ch.add('curlR', (6.0 * sin(tau * f / 160.0 + 1.9),))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(140, ease='smooth', head=(-5, 12, 0), neck=(-1, 4, 0))  # the hooded head lifted a little toward what is before him
    c.key(260, ease='smooth', head=(-5, 11, 0), neck=(-1, 4, 0))
    c.key(340, ease='smooth', head=(6, -11, 2), neck=(2, -4, 0))
    c.key(420, ease='smooth', head=(6, -10, 2), neck=(2, -4, 0))
    c.key(480, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    c.layer(life)
    for a in FEET:
        c.plant(a, 0, 480)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a - 0.5), -0.03 + 0.006 * cos(2 * (a - 0.3 * tau)), 0.0))
    ch.add('hips_rot', (0.0, -3.0 * cos(a), 1.0 * sin(a - 0.5)))
    ch.add('spine', (0.0, 1.5 * cos(a), -0.5 * sin(a - 0.5)))
    ch.add('chest', (0.0, 1.5 * cos(a), -0.4 * sin(a - 0.5)))
    ch.add('head', (0.0, -1.0 * cos(a), 0.0))  # the hood held still ahead
    ch.add('hangL', swung('L', -3.0 * cos(a), 0.0))
    ch.add('hangR', swung('R', 3.0 * cos(a), 0.0))


walk = gaitkit.gait('walk', 72, 1.0, {'L': gaitkit.Foot(0.0, 0.64, lift=0.04, strike=10, push=24, flat=0.16, rise=0.64, yaw=-4),
                                      'R': gaitkit.Foot(0.5, 0.64, lift=0.04, strike=10, push=24, flat=0.16, rise=0.64, yaw=-4)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a - 0.4), -0.06 + 0.02 * cos(2 * (a - 0.27 * tau)), 0.02))
    ch.add('hips_rot', (4.0, -4.0 * cos(a), 1.5 * sin(a - 0.4)))
    ch.add('spine', (3.0, 2.0 * cos(a), -0.8 * sin(a - 0.4)))
    ch.add('chest', (5.0, 2.0 * cos(a), -0.8 * sin(a - 0.4)))  # long strides, the trunk hardly moved
    ch.add('head', (-3.0, -1.5 * cos(a), 0.0))
    ch.add('hangL', swung('L', -6.0 * cos(a), 2.0))
    ch.add('hangR', swung('R', 6.0 * cos(a), 2.0))


run = gaitkit.gait('run', 44, 1.5, {'L': gaitkit.Foot(0.0, 0.48, lift=0.06, strike=10, push=14, flat=0.12, rise=0.56, yaw=-4),
                                    'R': gaitkit.Foot(0.5, 0.48, lift=0.06, strike=10, push=14, flat=0.12, rise=0.56, yaw=-4)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.006 * sin(a), -0.006 + 0.004 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('neck', (0.0, 5.0, 0.0))
    ch.add('head', (0.0, 8.0, 0.0))  # the hood turns first where he turns
    ch.add('hangL', swung('L', -2.0 * cos(a), 0.0))
    ch.add('hangR', swung('R', 2.0 * cos(a), 0.0))


turn = gaitkit.turn('turn', 50, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.04)

# struck, he hardly gives: the hooded head turned aside, and back
hurt_front = gaitkit.flinch('hurt_front', 24, 4, hips=(0.0, 0.004, -0.03), spine=(-3, 0, 0), chest=(-6, 0, 2), neck=(-4, 0, 0), head=(-9, 3, -4), jaw=(4, 0, 0),
                            hangL=(0.02, 0.06, -0.03), hangR=(-0.02, 0.06, -0.03))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.01, 0.04), spine=(4, 0, 0), chest=(7, 0, -2), neck=(4, 0, 0), head=(8, -3, 3),
                           hangL=(0.0, 0.03, 0.05), hangR=(0.0, 0.03, 0.05))
hurt_left = gaitkit.flinch('hurt_left', 24, 4, hips=(-0.03, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -6, 5), neck=(0, -5, 4), head=(3, -8, 6),
                           hangL=(0.04, 0.04, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.03, -0.01, 0.0), hips_rot=(0, 3, -3), chest=(2, 6, -5), neck=(0, 5, -4), head=(-2, 8, -6),
                            hangL=(0.01, 0.02, 0.0), hangR=(-0.04, 0.04, 0.0))


def speak(sk, mod):
    """His jaw to his recorded lines (a loop laid over whatever plays while he speaks): the bearded jaw slow, the hooded head nodding
    slowly and deeply on his words, as one who pronounces them."""
    c = Clip('speak', 56, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 56.0
        ch['jaw'] = (1.0 + 6.0 * max(0.0, sin(tau * k * 2.0 + 0.2)) ** 1.5 + 1.0 * max(0.0, sin(tau * k * 6.0)), 0.0, 0.0)
        ch.add('head', (-3.0 + 9.0 * sin(tau * k), 0.0, 0.0))
        ch.add('neck', (3.0 * sin(tau * k - 0.5), 0.0, 0.0))
    c.layer(mouth)
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import edward_hutchinson_arts as arts
    import edward_hutchinson_blows as blows
    import edward_hutchinson_fall as fall
    more = [make(sk, mod) for make in (*fall.made(), *blows.blows(), *arts.arts())]
    return carried + more + [speak(sk, mod)]
