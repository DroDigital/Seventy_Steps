"""
Joseph Curwen's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json). The tale gives his carriage ("the slim, deceptively young-looking figure with its yellow hair and slight stoop") and his
hands' one habit ("a series of cabbalistic motions with his forefingers"); every pose, gait and timing beyond them is invented, fitting
(the sheet): spare and still, a slight stoop, the face level and calm; the slender hands at his sides, the forefingers never quite at
rest. He walks a gentleman's unhurried walk, the coat's skirts swung by his knees (drape.py); he runs lightly, stooped lower, the hands
kept near him. Two clips the game lays over whatever plays (render/models/modelPlayer.ts): `speak`, his jaw to his recorded lines ("his
deep, hollow voice"), and `phase`, in joseph_curwen_fall.py. His workings are in _arts.py and _rites.py; his stagger, fall and coming in
_fall.py.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['joseph_curwen']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import joseph_curwen as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    c = Clip('idle', 480, loop=True, base=mod.base(sk))

    def life(f, ch):  # a shallow breath; the forefingers trace something small and patient at his sides, now one hand, now the other
        u = f / 480.0
        draw = max(0.0, wander(u, 3, seed=7.3)) ** 1.5
        ch.add('chest', (-0.7 * draw, 0.0, 0.0))
        ch.add('f1L', (-10.0 * max(0.0, sin(tau * u * 3.0)) ** 2, 4.0 * sin(tau * u * 9.0), 0.0))
        ch.add('f1R', (-10.0 * max(0.0, sin(tau * u * 3.0 + 2.1)) ** 2, -4.0 * sin(tau * u * 9.0 + 1.0), 0.0))
        ch.add('wristL', (5.0 * sin(tau * u * 2.0), 0.0, 3.0 * sin(tau * u * 3.0 + 0.4)))
        ch.add('wristR', (5.0 * sin(tau * u * 2.0 + 2.5), 0.0, -3.0 * sin(tau * u * 3.0 + 1.9)))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.key(90, ease='smooth', head=(4, -14, -3), neck=(1, -6, 0), chest=(0, -3, 0))  # he looks aside, down a little, as at a table
    c.key(190, ease='smooth', head=(5, -13, -3), neck=(1, -6, 0), chest=(0, -3, 0))
    c.key(250, ease='smooth', head=(-3, 4, 0), neck=(-1, 2, 0), chest=(0, 1, 0))  # and back to what is before him, calm
    c.key(400, ease='smooth', head=(-3, 5, 1), neck=(-1, 2, 0), chest=(0, 1, 0))
    c.key(480, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.layer(life)
    for a in FEET:
        c.plant(a, 0, 480)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a - 0.5), -0.034 + 0.009 * cos(2 * (a - 0.3 * tau)), 0.0))
    ch.add('hips_rot', (0.0, -4.0 * cos(a), 1.6 * sin(a - 0.5)))
    ch.add('spine', (0.0, 2.0 * cos(a), -0.8 * sin(a - 0.5)))
    ch.add('chest', (0.6 * cos(2 * a), 2.6 * cos(a), -0.7 * sin(a - 0.5)))
    ch.add('head', (0.5 * cos(2 * a + 0.4), -1.6 * cos(a), 0.0))  # the face held level ahead
    ch.add('hangL', swung('L', -10.0 * cos(a), 3.0))
    ch.add('hangR', swung('R', 10.0 * cos(a), 3.0))


walk = gaitkit.gait('walk', 68, 1.1, {'L': gaitkit.Foot(0.0, 0.63, lift=0.055, strike=10, push=22, flat=0.15, rise=0.63, yaw=-5),
                                      'R': gaitkit.Foot(0.5, 0.63, lift=0.055, strike=10, push=22, flat=0.15, rise=0.63, yaw=-5)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a - 0.4), -0.08 + 0.022 * cos(2 * (a - 0.27 * tau)), 0.02))
    ch.add('hips_rot', (7.0, -5.0 * cos(a), 1.8 * sin(a - 0.4)))
    ch.add('spine', (4.0, 2.5 * cos(a), -1.0 * sin(a - 0.4)))
    ch.add('chest', (7.0 + 1.0 * cos(2 * a), 4.0 * cos(a), -1.2 * sin(a - 0.4)))  # stooped lower, light on his feet
    ch.add('head', (-8.0, -2.5 * cos(a), 0.8 * sin(a - 1.0)))
    ch.add('hangL', swung('L', -6.0 - 18.0 * cos(a), 10.0))
    ch.add('hangR', swung('R', -6.0 + 18.0 * cos(a), 10.0))


run = gaitkit.gait('run', 42, 1.8, {'L': gaitkit.Foot(0.0, 0.46, lift=0.09, strike=10, push=24, flat=0.12, rise=0.56, yaw=-5),
                                    'R': gaitkit.Foot(0.5, 0.46, lift=0.09, strike=10, push=24, flat=0.12, rise=0.56, yaw=-5)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.007 * sin(a), -0.007 + 0.005 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 3.0, 0.0))
    ch.add('neck', (0.0, 7.0, 0.0))
    ch.add('head', (2.0, 12.0, 0.0))  # the face goes first where he turns, a little down
    ch.add('hangL', swung('L', -3.0 * cos(a), 3.0))
    ch.add('hangR', swung('R', 3.0 * cos(a), 3.0))


turn = gaitkit.turn('turn', 48, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.045)

# struck, he is jolted out of his stoop and comes back into it, the face unmoved
hurt_front = gaitkit.flinch('hurt_front', 24, 4, hips=(0.0, 0.006, -0.045), spine=(-5, 0, 0), chest=(-10, 0, 2), neck=(-3, 0, 0), head=(-8, 4, -3), jaw=(4, 0, 0),
                            hangL=(0.03, 0.08, -0.04), hangR=(-0.03, 0.08, -0.04))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.012, 0.05), spine=(6, 0, 0), chest=(10, 0, -2), neck=(5, 0, 0), head=(7, -2, 2),
                           hangL=(0.0, 0.04, 0.07), hangR=(0.0, 0.04, 0.07))
hurt_left = gaitkit.flinch('hurt_left', 24, 4, hips=(-0.035, -0.008, 0.0), hips_rot=(0, -4, 4), chest=(2, -8, 7), neck=(0, -4, 3), head=(2, -7, 6),
                           hangL=(0.06, 0.06, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.035, -0.01, 0.0), hips_rot=(0, 4, -4), chest=(2, 8, -7), neck=(0, 4, -3), head=(-2, 7, -6),
                            hangL=(0.01, 0.02, 0.0), hangR=(-0.06, 0.06, 0.0))


def speak(sk, mod):
    """His jaw to his recorded lines (a loop laid over whatever plays while he speaks): "his deep, hollow voice": the jaw opened slow
    and low, the head hardly moved, the chin drawn down on the heavy words."""
    c = Clip('speak', 64, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 64.0
        ch['jaw'] = (2.0 + 7.0 * max(0.0, sin(tau * k * 3.0 + 0.6)) ** 1.2 + 1.2 * max(0.0, sin(tau * k * 8.0)), 0.0, 0.0)
        ch.add('head', (4.0 * sin(tau * k * 1.0 + 0.2), -3.0 * sin(tau * k * 2.0), 0.0))
        ch.add('neck', (2.0 * sin(tau * k * 1.0 - 0.6), 0.0, 0.0))
    c.layer(mouth)
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import joseph_curwen_arts as arts
    import joseph_curwen_fall as fall
    import joseph_curwen_rites as rites
    more = [make(sk, mod) for make in (*fall.made(), *arts.arts(), *rites.rites())]
    return carried + more + [speak(sk, mod)]
