"""
The cultist's carried clips (docs/CREATURE_MODELS.md §8): its own, keyed for the tale's worshipper ("The Call of Cthulhu", II), one of
the "horde of human abnormality" that "leaped and twisted" about the fire, "braying, bellowing and writhing", the ring of them that
"jumped and roared, the general direction of the mass motion being from left to right in endless bacchanals". Never still: it bobs on
its sprung knees to a beat it alone hears (the "muffled beat of tom-toms"), sways from its left to its right, throws its head about,
mutters at the chant, works its right fist; it goes at a crouching lope and runs in a wild rush. Made for the game's frame data
(tools/creatures/export_data.mjs -> build/game.json). Its feet are biped_gait.py's; its trunk, arms and head are keyed here. Its blows
are in cthulhu_cultist_blows.py and _rite.py, its cries in _cries.py, its stagger and fall in _fall.py.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['cthulhu_cultist']


def bump(f, at, rise, fall):
    """0 before `at`, up to 1 over `rise` frames, back to 0 over `fall`: a start, a twitch."""
    if f < at or f > at + rise + fall:
        return 0.0
    if f < at + rise:
        return sin(0.5 * pi * (f - at) / rise)
    return 0.5 + 0.5 * cos(pi * (f - at - rise) / fall)


def mutter(f, at, length, every=7):
    """Its mouth at the chant, `length` frames from `at`: 0 shut, 1 at its widest."""
    if f < at or f >= at + length:
        return 0.0
    fade = min(1.0, (f - at) / 6.0, (at + length - f) / 6.0)
    return fade * (0.5 - 0.5 * cos(tau * (f - at) / every))


def swung(s, forward, out=0.0):
    import cthulhu_cultist as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))
    # its head thrown about to the beat and held: ahead, up and to its left (to the fire), back down, about to its right
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(40, ease='smooth', head=(2, 3, 2), neck=(0, 1, 0))
    c.key(46, ease='snap', head=(-16, 18, 8), neck=(-4, 6, 2))
    c.key(100, ease='smooth', head=(-13, 14, 6), neck=(-3, 5, 2))
    c.key(108, ease='snap', head=(4, -6, -3), neck=(1, -2, 0))
    c.key(170, ease='smooth', head=(2, -18, -6), neck=(0, -6, -2))
    c.key(240, ease='smooth', head=(-4, -10, -2), neck=(-1, -3, 0))
    c.key(250, ease='snap', head=(-22, 2, 0), neck=(-6, 0, 0))  # flung back: a howl it swallows
    c.key(290, ease='smooth', head=(-6, 2, 0), neck=(-2, 0, 0))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))

    def life(f, ch):
        beat = sin(tau * f / 30.0)  # a bob on its sprung knees to the drum: twelve in the loop
        sway = wander(f / 360.0, 2, seed=0.8)  # its weight from its left to its right and back, twice in the loop
        ch.add('hips', (0.03 * sway, -0.012 * (0.5 + 0.5 * beat), 0.0))
        ch.add('hips_rot', (1.5 * beat, 4.0 * sin(tau * f / 180.0 + 0.8), 3.0 * sway))
        ch.add('spine', (-1.0 * beat, -2.0 * sin(tau * f / 180.0 + 0.8), -2.0 * sway))
        ch.add('chest', (-2.0 * beat + 1.5 * wander(f / 360.0, 4, seed=3.0), -3.0 * sin(tau * f / 180.0 + 0.8), -2.5 * sway))  # it breathes hard
        howl = bump(f, 248, 6, 40)
        ch.add('jaw', (7.0 * mutter(f, 120, 110) + 20.0 * howl, 0, 0))  # its mouth at the chant, then wide on the swallowed howl
        ch.add('clavL', (0, 0, 4.0 * howl))
        ch.add('clavR', (0, 0, 5.0 * howl))
        ch.add('chest', (-5.0 * howl, 0, 0))
        twist = bump(f, 60, 14, 30) - bump(f, 200, 12, 26)  # it works its right fist, turning it one way and then back
        ch.add('wristR', (-10.0 * abs(twist), 0.0, 30.0 * twist))
        claw = 0.5 - 0.5 * cos(tau * f / 45.0)  # the left hand clawing slowly at nothing
        ch['curlL'] = (20.0 + 38.0 * claw + 20.0 * howl,)
        ch['thumbL'] = (8.0 + 14.0 * claw,)
        ch.add('hangL', (0.01 * sway, 0.012 * beat + 0.04 * howl, 0.02 * sin(tau * f / 180.0 + 1.2) + 0.05 * howl))
        ch.add('hangR', (0.012 * sway, 0.014 * beat, 0.02 * sin(tau * f / 180.0 + 2.0)))
    c.layer(life)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 360)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.02 * sin(a - 0.5), -0.025 + 0.018 * cos(2 * (a - 0.3 * tau)), 0.0))  # a crouching lope, low and eager
    ch.add('hips_rot', (2.0, -7.0 * cos(a), 4.0 * sin(a - 0.5)))
    ch.add('spine', (2.0, 3.5 * cos(a), -2.0 * sin(a - 0.5)))
    ch.add('chest', (3.0 + 1.5 * cos(2 * a), 6.0 * cos(a), -2.5 * sin(a - 0.5)))
    ch.add('neck', (0.0, -3.0 * cos(a), 2.0 * sin(a - 0.5)))
    ch.add('head', (1.5 * cos(2 * (a - 0.2 * tau)), -5.0 * cos(a), 3.0 * sin(a - 0.5)))  # its stare held on what it goes at
    ch.add('jaw', (3.0, 0, 0))
    ch.add('hangL', swung('L', -22.0 * cos(a), 10.0 + 3.0 * sin(a)))  # the left arm swung wide, the right fist carried before it, swinging less
    ch.add('hangR', swung('R', 12.0 * cos(a), 8.0 - 2.0 * sin(a)))
    ch.add('wristL', (10.0 * sin(a + 0.6), 0, 0))
    ch['curlL'] = (30.0,)


walk = gaitkit.gait('walk', 62, 1.15, {'L': gaitkit.Foot(0.0, 0.62, lift=0.07, strike=10, push=24, flat=0.14, rise=0.64, yaw=-4),
                                       'R': gaitkit.Foot(0.5, 0.62, lift=0.07, strike=10, push=24, flat=0.14, rise=0.64, yaw=-10)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.016 * sin(a - 0.4), -0.06 + 0.045 * cos(2 * (a - 0.27 * tau)), 0.04))
    ch.add('hips_rot', (8.0, -8.0 * cos(a), 4.0 * sin(a - 0.4)))
    ch.add('spine', (6.0, 3.5 * cos(a), -2.0 * sin(a - 0.4)))
    ch.add('chest', (8.0 + 3.0 * cos(2 * a), 7.0 * cos(a), -2.5 * sin(a - 0.4)))  # a wild rush, flung forward
    ch.add('neck', (-4.0, -2.0 * cos(a), 0.0))
    ch.add('head', (-10.0 + 3.0 * cos(2 * (a - 0.35 * tau)), -4.0 * cos(a), 3.0 * sin(a - 1.0)))
    ch.add('jaw', (14.0 + 6.0 * cos(2 * (a - 0.15 * tau)), 0, 0))  # it runs bellowing
    ch.add('hangL', swung('L', 6.0 - 40.0 * cos(a), 14.0) + [0.0, 0.1, 0.0])  # the arms pumped, the elbows bent
    ch.add('hangR', swung('R', 16.0 + 30.0 * cos(a), 12.0) + [0.0, 0.1, 0.0])
    ch.add('wristL', (14.0 * sin(a + 0.8), 0, 0))
    ch['curlL'] = (50.0,)


run = gaitkit.gait('run', 40, 2.2, {'L': gaitkit.Foot(0.0, 0.36, lift=0.16, strike=8, push=32, flat=0.12, rise=0.52, yaw=-4),
                                    'R': gaitkit.Foot(0.5, 0.36, lift=0.16, strike=8, push=32, flat=0.12, rise=0.52, yaw=-8)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.014 * sin(a), -0.012 + 0.01 * cos(2 * a), 0.0))
    ch.add('hips_rot', (0.0, 0.0, 3.0 * sin(a)))
    ch.add('chest', (1.0, 6.0, 2.0 * sin(a + 1.0)))
    ch.add('neck', (0.0, 8.0, 0.0))
    ch.add('head', (0.0, 14.0, 2.0 * sin(a)))  # its stare goes first where it turns
    ch.add('hangL', swung('L', -8.0 * cos(a), 4.0))
    ch.add('hangR', swung('R', 6.0 * cos(a), 2.0))


turn = gaitkit.turn('turn', 46, 0.85, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05)

# a wound's flinch from each side (laid over whatever plays): knocked back from before, forward from behind, bent away from a side
hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.006, -0.04), spine=(-5, 0, 0), chest=(-10, 0, 2), neck=(-6, 0, 0), head=(-16, 4, -5),
                            jaw=(16, 0, 0), hangL=(0.03, 0.08, -0.04), hangR=(-0.02, 0.06, -0.06))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.012, 0.05), spine=(6, 0, 0), chest=(10, 0, -2), neck=(5, 0, 0), head=(12, -3, 4), jaw=(10, 0, 0),
                           hangL=(0.0, 0.04, 0.07), hangR=(0.0, 0.03, 0.06))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.03, -0.01, 0.0), hips_rot=(0, -4, 3), chest=(2, -9, 8), neck=(0, -6, 4), head=(4, -12, 10),
                           jaw=(12, 0, 0), hangL=(0.06, 0.06, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.03, -0.012, 0.0), hips_rot=(0, 4, -4), chest=(3, 9, -9), neck=(0, 6, -5), head=(-3, 14, -12),
                            jaw=(14, 0, 0), hangL=(0.01, 0.02, 0.0), hangR=(-0.06, 0.07, 0.02))


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import cthulhu_cultist_blows as blows
    import cthulhu_cultist_cries as cries
    import cthulhu_cultist_fall as fall
    from biped_blow import reachable
    more = [fall.stagger(sk, mod), fall.death(sk, mod)] + [make(sk, mod) for make in (*blows.blows(), *cries.cries())]
    return carried + [c.layer(reachable(mod, sk)) for c in more]  # (every hand and foot a one-shot sets kept in reach: a chain's links alike)
