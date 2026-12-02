"""
The reanimated corpse's carried clips (docs/CREATURE_MODELS.md §8): its own, keyed for its weight (a heavy labourer's body, stiff
in the joints) and its temperament (an automaton that has stopped: still, then a twitch; it lurches more than it walks). Made for
the game's frame data (tools/creatures/export_data.mjs -> build/game.json). Its feet are biped_gait.py's; its trunk, arms and head
are keyed here. Its blows are in reanimated_corpse_blows.py, its stagger and its fall in reanimated_corpse_fall.py.

Channels are jointed.py's and biped.py's; `hang<side>` places a hanging wrist from its shoulder.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import biped_gait as gaitkit
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['reanimated_corpse']


def bump(f, at, rise, fall):
    """0 before `at`, up to 1 over `rise` frames, back to 0 over `fall`: a twitch."""
    if f < at or f > at + rise + fall:
        return 0.0
    if f < at + rise:
        return sin(0.5 * pi * (f - at) / rise)
    return 0.5 + 0.5 * cos(pi * (f - at - rise) / fall)


def breath(f):
    """Its breathing through the idle's 360 frames: a long draw that catches and is let out, a shallow one, a held beat, a deep
    shuddering one; 0 emptied, 1 full."""
    for start, draw, hold, out, depth in ((0, 34, 14, 40, 1.0), (104, 26, 4, 30, 0.55), (204, 40, 10, 56, 1.25)):
        if start <= f < start + draw + hold + out:
            t = f - start
            if t < draw:
                v = depth * (0.5 - 0.5 * cos(pi * t / draw))
                if start == 0 and 22 < t < 28:  # it catches, and draws again
                    v -= 0.12 * sin(pi * (t - 22) / 6)
                return v
            if t < draw + hold:
                return depth * (1.0 + (0.04 * sin(tau * t / 3.0) if start == 204 else 0.0))  # (the deep one shudders as it is held)
            return depth * (0.5 + 0.5 * cos(pi * (t - draw - hold) / out))
    return 0.0


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))
    # the head sags to its right, jerks up, lifts and turns to its left as if it listened, and lets itself sag again
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(80, ease='smooth', head=(6, -4, 6), neck=(3, -1, 2))
    c.key(150, ease='smooth', head=(9, -6, 9), neck=(5, -2, 3))
    c.key(156, ease='snap', head=(1, 1, 3), neck=(1, 0, 1))
    c.key(196, ease='smooth', head=(-7, 15, -2), neck=(-3, 6, -1))
    c.key(252, ease='smooth', head=(-5, 11, 0), neck=(-2, 4, 0))
    c.key(306, ease='smooth', head=(3, 3, 5), neck=(1, 1, 1))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    # its weight sags onto its left leg, then over to its right
    c.key(0, hips=(0.0, 0.0, 0.0), hips_rot=(0, 0, 0))
    c.key(150, ease='smooth', hips=(0.022, -0.004, 0.004), hips_rot=(0, 2, 2.5))
    c.key(292, ease='smooth', hips=(-0.013, -0.002, -0.004), hips_rot=(0, -2, -2))
    c.key(360, ease='smooth', hips=(0.0, 0.0, 0.0), hips_rot=(0, 0, 0))

    def life(f, ch):
        b = breath(f)
        ch.add('chest', (-2.6 * b, 0, 0))
        ch.add('spine', (-1.0 * b, 0, 0))
        ch.add('clavL', (0, 0, 2.2 * b + 6.0 * bump(f, 128, 3, 13)))  # (a shoulder's jerk: a spasm through it)
        ch.add('clavR', (0, 0, -1.6 * b - 4.0 * bump(f, 300, 2, 10)))
        ch.add('hips', (0.0, 0.004 * b, 0.0))
        ch.add('jaw', (3.0 * b + 5.0 * bump(f, 92, 10, 24), 0, 0))
        ch['curlR'] = (22.0 + 36.0 * bump(f, 68, 4, 26),)  # the right hand clenches on nothing, and lets go
        ch['curlL'] = (14.0 + 16.0 * bump(f, 228, 3, 8) + 10.0 * bump(f, 236, 2, 6),)
        ch['thumbR'] = (14.0 + 20.0 * bump(f, 69, 4, 24),)
        sway = sin(tau * f / 360 + 0.5)  # the arms hang and go with the body, a little behind it
        ch.add('hangL', (0.004 * sway, 0.0, 0.012 * sin(tau * f / 180)))
        ch.add('hangR', (0.004 * sway, 0.0, 0.01 * sin(tau * f / 180 + 1.1)))
    c.layer(life)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 360)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.028 * sin(a - 0.5), -0.034 + 0.02 * cos(2 * (a - 0.3 * tau)), 0.0))  # it drops onto each leg as it lands
    ch.add('hips_rot', (2.0, -5.0 * cos(a), 4.0 * sin(a - 0.5)))  # its whole weight lurched over the leg that bears it
    ch.add('spine', (2.0, 2.0 * cos(a), -1.5 * sin(a - 0.5)))
    ch.add('chest', (3.0 + 1.5 * cos(2 * a), 3.0 * cos(a), -2.5 * sin(a - 0.5)))
    ch.add('neck', (0.0, -1.5 * cos(a), 0.0))
    ch.add('head', (2.0 * cos(2 * (a - 0.4 * tau)), -2.0 * cos(a), 3.5 * sin(a - 1.2)))  # the head lolls a beat behind the lurch
    ch.add('jaw', (3.0 + 3.0 * cos(2 * (a - 0.1 * tau)), 0, 0))
    ch.add('hangL', (0.01 * sin(a), 0.012 * (1 - cos(2 * a)) * 0.5, -0.1 * cos(a)))  # its arms swing as dead weight, the left the wider
    ch.add('hangR', (0.0, 0.01 * (1 - cos(2 * a)) * 0.5, 0.045 * cos(a) + 0.022))
    ch.add('wristL', (7.0 * sin(a + 0.6), 0, 0))
    ch.add('wristR', (5.0 * sin(a + 3.7), 0, 0))
    ch['kneeR'] = (-0.2, 0.1, 1.0)  # (the lame leg's knee turned in a little, after its foot)


walk = gaitkit.gait('walk', 70, 1.1, {'L': gaitkit.Foot(0.0, 0.63, lift=0.045, strike=9, push=20, flat=0.14, rise=0.66, yaw=-6),
                                      'R': gaitkit.Foot(0.53, 0.6, lift=0.036, strike=5, push=12, flat=0.1, rise=0.7, yaw=12, scuff=0.85)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.02 * sin(a - 0.4), -0.075 + 0.032 * cos(2 * (a - 0.27 * tau)), 0.02))
    ch.add('hips_rot', (6.0, -7.0 * cos(a), 5.0 * sin(a - 0.4)))
    ch.add('spine', (7.0, 3.0 * cos(a), -2.0 * sin(a - 0.4)))
    ch.add('chest', (10.0 + 2.0 * cos(2 * a), 5.0 * cos(a), -3.0 * sin(a - 0.4)))  # thrown forward, the shoulders rolling
    ch.add('neck', (-6.0, -2.0 * cos(a), 0.0))
    ch.add('head', (-9.0 + 3.0 * cos(2 * (a - 0.35 * tau)), -3.0 * cos(a), 4.0 * sin(a - 1.0)))  # (jutting, to see where it goes)
    ch.add('jaw', (9.0 + 6.0 * cos(2 * (a - 0.15 * tau)), 0, 0))  # it runs open-mouthed
    ch.add('hangL', (0.02, 0.09 + 0.05 * (1 - cos(2 * a)) * 0.5, 0.06 - 0.2 * cos(a)))  # heavy arms flung forward and back, the hands open
    ch.add('hangR', (-0.01, 0.08 + 0.05 * (1 - cos(2 * a)) * 0.5, 0.08 + 0.14 * cos(a)))
    ch.add('wristL', (14.0 * sin(a + 0.8), 0, 0))
    ch.add('wristR', (12.0 * sin(a + 3.9), 0, 0))
    ch['curlL'], ch['curlR'] = (30.0,), (34.0,)
    ch['kneeL'], ch['kneeR'] = (0.25, 0.1, 1.0), (-0.15, 0.1, 1.0)


run = gaitkit.gait('run', 44, 2.0, {'L': gaitkit.Foot(0.0, 0.38, lift=0.13, strike=4, push=26, flat=0.12, rise=0.55, yaw=-4),
                                    'R': gaitkit.Foot(0.52, 0.36, lift=0.1, strike=1, push=18, flat=0.1, rise=0.6, yaw=10, scuff=0.45)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a), -0.02 + 0.008 * cos(2 * a), 0.0))
    ch.add('chest', (1.0, 4.0, 1.5 * sin(a + 1.0)))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (0.0, 9.0, 2.0 * sin(a)))  # it looks where it turns
    ch.add('hangL', (0.0, 0.0, -0.03 * cos(a)))
    ch.add('hangR', (0.0, 0.0, 0.03 * cos(a)))


turn = gaitkit.turn('turn', 50, 0.85, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.035)

# a wound's flinch from each side (laid over whatever plays): knocked back from before, forward from behind, bent away from a side
hurt_front = gaitkit.flinch('hurt_front', 24, 4, hips=(0.0, 0.004, -0.035), spine=(-4, 0, 0), chest=(-9, 0, 2), neck=(-6, 0, 0), head=(-15, 4, -5),
                            jaw=(14, 0, 0), hangL=(0.02, 0.05, -0.05), hangR=(-0.02, 0.06, -0.04))
hurt_back = gaitkit.flinch('hurt_back', 26, 5, hips=(0.0, -0.01, 0.045), spine=(5, 0, 0), chest=(9, 0, -2), neck=(5, 0, 0), head=(12, -3, 4), jaw=(8, 0, 0),
                           hangL=(0.0, 0.03, 0.07), hangR=(0.0, 0.03, 0.08))
hurt_left = gaitkit.flinch('hurt_left', 24, 4, hips=(-0.03, -0.01, 0.0), hips_rot=(0, -3, 3), chest=(2, -8, 8), neck=(0, -6, 4), head=(4, -12, 10),
                           jaw=(10, 0, 0), hangL=(0.05, 0.05, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.028, -0.012, 0.0), hips_rot=(0, 4, -4), chest=(3, 9, -9), neck=(0, 6, -5), head=(-3, 14, -12),
                            jaw=(12, 0, 0), hangL=(0.01, 0.02, 0.0), hangR=(-0.05, 0.06, 0.02))


def clips(sk, mod):
    import reanimated_corpse_blows as blows  # (its blows read this file's frame data)
    import reanimated_corpse_fall as fall
    import reanimated_corpse_far as far
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    own = [make(sk, mod) for make in (*blows.blows(), far.corpse_stone, far.corpse_scream) if make.__name__ in GAME['moves']]  # (its own moves, once the game has them)
    return carried + [fall.stagger(sk, mod), fall.death(sk, mod)] + own
