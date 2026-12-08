"""
Simon Orne's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json). The tale shows nothing he does with his body ("his failure to grow visibly old" is all it says of it); so every pose,
gait and timing is invented, fitting (the sheet): a duellist's carriage, upright and spare, the drawn smallsword held low before him in
his right hand, its point toward the ground ahead, the left hand at his side; nothing in him wasted or hurried. He walks as a gentleman
walks, the coat's skirts swung by his knees (drape.py), the sword's point kept down; he runs a fencer's quick advance, the trunk upright,
the left hand back for balance. Two clips the game lays over whatever plays (render/models/modelPlayer.ts): `speak`, his jaw to his
recorded lines, and `phase`, in simon_orne_fall.py. His blows are in _blows.py and _arts.py; his stagger, fall and coming in _fall.py.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['simon_orne']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import simon_orne as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    c = Clip('idle', 480, loop=True, base=mod.base(sk))

    def life(f, ch):  # a breath so slow and shallow it is hardly there: he "has not aged in a century", and does not tire
        u = f / 480.0
        draw = max(0.0, wander(u, 3, seed=4.1)) ** 1.5
        ch.add('chest', (-0.8 * draw, 0.0, 0.0))
        ch.add('clavL', (0.0, 0.0, 0.6 * draw))
        ch.add('clavR', (0.0, 0.0, -0.6 * draw))
        ch.add('hangR', (0.0, 0.006 * sin(tau * f / 240.0), 0.0))  # the point of the sword drifting a little, never still
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(110, ease='smooth', head=(1, 7, 0), neck=(0, 3, 0))  # he regards what is before him, coolly, and holds it
    c.key(230, ease='smooth', head=(1, 6, 0), neck=(0, 3, 0))
    c.key(300, ease='smooth', head=(-2, -6, 2), neck=(0, -2, 0))  # the chin up a little: composed
    c.key(400, ease='smooth', head=(-2, -5, 2), neck=(0, -2, 0))
    c.key(480, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    c.layer(life)
    for a in FEET:
        c.plant(a, 0, 480)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a - 0.5), -0.025 + 0.01 * cos(2 * (a - 0.3 * tau)), 0.0))
    ch.add('hips_rot', (0.0, -5.0 * cos(a), 2.0 * sin(a - 0.5)))
    ch.add('spine', (0.0, 2.5 * cos(a), -1.0 * sin(a - 0.5)))
    ch.add('chest', (0.4 * cos(2 * a), 3.0 * cos(a), -0.8 * sin(a - 0.5)))
    ch.add('head', (0.0, -2.0 * cos(a), 0.6 * sin(a - 0.5)))  # his regard held ahead
    ch.add('hangL', swung('L', -14.0 * cos(a), 4.0))
    ch.add('hangR', swung('R', 4.0 * cos(a), 0.0))  # the sword arm held, the point kept down


walk = gaitkit.gait('walk', 64, 1.2, {'L': gaitkit.Foot(0.0, 0.64, lift=0.06, strike=10, push=22, flat=0.14, rise=0.64, yaw=-6),
                                      'R': gaitkit.Foot(0.5, 0.64, lift=0.06, strike=10, push=22, flat=0.14, rise=0.64, yaw=-6)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a - 0.4), -0.07 + 0.024 * cos(2 * (a - 0.27 * tau)), 0.02))
    ch.add('hips_rot', (5.0, -6.0 * cos(a), 2.0 * sin(a - 0.4)))
    ch.add('spine', (3.0, 3.0 * cos(a), -1.0 * sin(a - 0.4)))
    ch.add('chest', (4.0 + 1.5 * cos(2 * a), 5.0 * cos(a), -1.5 * sin(a - 0.4)))  # a fencer's quick advance: the trunk upright
    ch.add('head', (-4.0, -3.0 * cos(a), 1.0 * sin(a - 1.0)))
    ch.add('hangL', swung('L', -20.0 - 16.0 * cos(a), 12.0))  # the left hand back for balance
    ch.add('hangR', swung('R', 8.0 + 6.0 * cos(a), 4.0))


run = gaitkit.gait('run', 40, 1.9, {'L': gaitkit.Foot(0.0, 0.46, lift=0.1, strike=10, push=26, flat=0.12, rise=0.56, yaw=-6),
                                    'R': gaitkit.Foot(0.5, 0.46, lift=0.1, strike=10, push=26, flat=0.12, rise=0.56, yaw=-6)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a), -0.008 + 0.006 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 5.0, 0.0))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (0.0, 10.0, 0.0))  # his regard goes first where he turns
    ch.add('hangL', swung('L', -4.0 * cos(a), 4.0))
    ch.add('hangR', swung('R', 3.0 * cos(a), 0.0))


turn = gaitkit.turn('turn', 46, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05)

# struck, he gives little, and the head comes back at once to what struck him
hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.004, -0.04), spine=(-4, 0, 0), chest=(-8, 0, 2), neck=(-4, 0, 0), head=(-11, 3, -4), jaw=(5, 0, 0),
                            hangL=(0.02, 0.07, -0.03), hangR=(-0.02, 0.05, -0.04))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.01, 0.05), spine=(5, 0, 0), chest=(9, 0, -2), neck=(4, 0, 0), head=(9, -3, 3),
                           hangL=(0.0, 0.03, 0.06), hangR=(0.0, 0.03, 0.05))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.03, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -7, 6), neck=(0, -5, 4), head=(3, -9, 7),
                           hangL=(0.05, 0.05, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.03, -0.01, 0.0), hips_rot=(0, 3, -3), chest=(3, 7, -7), neck=(0, 5, -4), head=(-2, 10, -9),
                            hangL=(0.01, 0.02, 0.0), hangR=(-0.04, 0.05, 0.02))


def speak(sk, mod):
    """His jaw to his recorded lines (a loop laid over whatever plays while he speaks): a thin mouth, never wide; the head turned a little
    through his words, as a man of letters speaks."""
    c = Clip('speak', 48, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 48.0
        ch['jaw'] = (1.0 + 4.0 * max(0.0, sin(tau * k * 4.0 + 0.3)) ** 3 + 1.5 * max(0.0, sin(tau * k * 7.0 + 1.1)), 0.0, 0.0)  # clipped, precise
        ch.add('head', (-2.0 + 3.0 * sin(tau * k * 1.0), 9.0 * sin(tau * k * 1.0 + 0.4), 2.0 * sin(tau * k * 1.0 + 1.2)))
        ch.add('neck', (0.0, 3.0 * sin(tau * k * 1.0 + 0.4), 0.0))  # the head turned slowly through his words, the chin up
    c.layer(mouth)
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import simon_orne_arts as arts
    import simon_orne_blows as blows
    import simon_orne_fall as fall
    more = [make(sk, mod) for make in (*fall.made(), *blows.blows(), *arts.arts())]
    return carried + more + [speak(sk, mod)]
