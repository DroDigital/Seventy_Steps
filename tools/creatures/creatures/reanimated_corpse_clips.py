"""
The reanimated corpse's carried clips (docs/CREATURE_MODELS.md §8): its own, keyed for the body it is made from, Halsey's, brought
back when "it wasn't quite fresh enough" ("Herbert West—Reanimator", II): "like a malformed ape or anthropomorphic fiend", "the
voiceless simianism, and the daemoniac savagery", the thing that "crept abroad" (II) and "gnawed and pawed at Sefton bars" (VI). Never still and
never a man at rest: it rocks on its bent legs, its head jerks about with its stare, its hands paw, its jaw gnaws; it creeps with
a rolling gait, its long arms swinging, and runs low and bounding. Made for the game's frame data (tools/creatures/export_data.mjs
-> build/game.json). Its feet are biped_gait.py's; its trunk, arms and head are keyed here. Its blows are in
reanimated_corpse_blows.py, its stagger and its fall in reanimated_corpse_fall.py.

Channels are jointed.py's and biped.py's; `hang<side>` places a hanging wrist from its shoulder.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['reanimated_corpse']


def bump(f, at, rise, fall):
    """0 before `at`, up to 1 over `rise` frames, back to 0 over `fall`: a start, a twitch."""
    if f < at or f > at + rise + fall:
        return 0.0
    if f < at + rise:
        return sin(0.5 * pi * (f - at) / rise)
    return 0.5 + 0.5 * cos(pi * (f - at - rise) / fall)


def gnaw(f, at, length, every=9):
    """Its jaw working on nothing, `length` frames from `at`: 0 shut, 1 at the widest of a chew."""
    if f < at or f >= at + length:
        return 0.0
    fade = min(1.0, (f - at) / 6.0, (at + length - f) / 6.0)
    return fade * (0.5 - 0.5 * cos(tau * (f - at) / every))


def uncarried(mod, keys, share=1.0, hips=True):
    """A pose keyed as the body would hold it out of its crouch: its carriage (the module's CARRY, which every clip is laid over)
    taken back out of `keys` by `share` (a blow it rears up to strike; a body lying on its face lies flat, not hunched). `hips`
    False leaves the height to whatever rests the body on the ground."""
    out = dict(keys)
    for name, v in mod.CARRY.items():
        if name == 'hips' and not hips:
            continue
        out[name] = np.asarray(out.get(name, (0.0, 0.0, 0.0)), float) - np.asarray(v, float) * share
    return out


def swung(s, forward, out=0.0):
    """The kit's swung arm (biped.swung) on this body's HANG."""
    import reanimated_corpse as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))
    # its stare thrown about in jerks, each look held: ahead, to its left, to its right and up, ahead; down at its pawing hand; ahead
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(34, ease='smooth', head=(1, 2, 1), neck=(0, 1, 0))
    c.key(39, ease='snap', head=(-7, 24, 5), neck=(-2, 8, 1))
    c.key(84, ease='smooth', head=(-5, 21, 4), neck=(-2, 7, 1))
    c.key(89, ease='snap', head=(-10, -20, -6), neck=(-3, -7, -2))
    c.key(140, ease='smooth', head=(-8, -17, -5), neck=(-2, -6, -1))
    c.key(146, ease='snap', head=(0, 0, 0), neck=(0, 0, 0))
    c.key(176, ease='smooth', head=(14, -10, 3), neck=(6, -4, 1))  # down at its right hand, pawing at nothing
    c.key(236, ease='smooth', head=(16, -12, 4), neck=(7, -5, 1))
    c.key(262, ease='snap', head=(-14, 4, -2), neck=(-4, 1, 0))  # a start: the head flung up, the shoulders hunched to it
    c.key(300, ease='smooth', head=(-4, 2, 0), neck=(-1, 0, 0))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    # it rocks on its bent legs from one foot to the other, as an ape stands: three slow rocks in the loop
    c.key(0, hips=(0.0, 0.0, 0.0), hips_rot=(0, 0, 0))

    def life(f, ch):
        rock = wander(f / 360, 3, seed=5.0)  # (each rock a little longer or shorter than the last: motion.py)
        ch.add('hips', (0.024 * rock, -0.006 * abs(rock), 0.0))
        ch.add('hips_rot', (0.0, 2.0 * sin(tau * f / 120 + 0.6), 3.0 * rock))
        ch.add('spine', (0.0, -1.5 * sin(tau * f / 120 + 0.6), -1.5 * rock))
        ch.add('chest', (-1.2 * wander(f / 360, 5, seed=1.1), -1.5 * sin(tau * f / 120 + 0.6), -2.0 * rock))  # (a shallow breath it never needs)
        start = bump(f, 258, 5, 40)  # the start: its shoulders jerk up and its hands clench
        ch.add('clavL', (0, 0, 7.0 * start))
        ch.add('clavR', (0, 0, 6.0 * start))
        ch.add('chest', (-4.0 * start, 0, 0))
        ch.add('jaw', (4.0 * gnaw(f, 96, 40) + 5.0 * gnaw(f, 300, 34, 8) + 6.0 * start, 0, 0))  # it gnaws on nothing
        paw = bump(f, 168, 18, 34)
        lift = min(1.0, bump(f, 160, 16, 70) * 1.4)  # its right hand raised a little to paw and scratch at the air, then let fall
        ch.add('hangR', (0.02 * lift, 0.09 * lift, 0.12 * lift))
        scratch = lift * (0.5 - 0.5 * cos(tau * (f - 160) / 11)) if 166 < f < 226 else 0.0
        ch['curlR'] = (34.0 + 42.0 * scratch + 30.0 * start,)
        ch['thumbR'] = (18.0 + 18.0 * scratch,)
        ch.add('wristR', (-18.0 * scratch - 10.0 * paw, 0, 0))
        ch['curlL'] = (30.0 + 34.0 * start + 12.0 * bump(f, 44, 3, 9),)
        ch['thumbL'] = (14.0 + 16.0 * start,)
        sway = wander((f - 8) / 360, 3, seed=5.0)  # the long arms hang and go with the rock, a little behind it
        ch.add('hangL', (0.01 * sway, 0.0, 0.016 * sin(tau * f / 120 + 1.2)))
        ch.add('hangR', (0.01 * sway * (1 - lift), 0.0, 0.014 * sin(tau * f / 120 + 2.0) * (1 - lift)))
    c.layer(life)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 360)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.03 * sin(a - 0.5), -0.012 + 0.012 * cos(2 * (a - 0.3 * tau)), 0.0))  # low on its bent legs, it rolls over each
    ch.add('hips_rot', (1.0, -6.0 * cos(a), 6.0 * sin(a - 0.5)))
    ch.add('spine', (1.0, 3.0 * cos(a), -3.0 * sin(a - 0.5)))
    ch.add('chest', (2.0 + 1.0 * cos(2 * a), 5.0 * cos(a), -3.5 * sin(a - 0.5)))  # the shoulders rolled against the hips
    ch.add('neck', (0.0, -3.0 * cos(a), 2.5 * sin(a - 0.5)))
    ch.add('head', (1.5 * cos(2 * (a - 0.2 * tau)), -4.0 * cos(a), 4.0 * sin(a - 0.5)))  # (its stare held ahead as the body rolls)
    ch.add('jaw', (2.0, 0, 0))
    ch.add('hangL', swung('L', -17.0 * cos(a), 16.0 + 3.0 * sin(a)))  # the long arms swung from the shoulders, low, out round the thighs
    ch.add('hangR', swung('R', 17.0 * cos(a), 12.0 - 3.0 * sin(a)))
    ch.add('wristL', (10.0 * sin(a + 0.6), 0, 0))
    ch.add('wristR', (10.0 * sin(a + 3.7), 0, 0))
    ch['curlL'], ch['curlR'] = (34.0,), (40.0,)  # (the fingers hooked)


walk = gaitkit.gait('walk', 70, 1.1, {'L': gaitkit.Foot(0.0, 0.62, lift=0.05, strike=5, push=16, flat=0.12, rise=0.68, yaw=-10),
                                      'R': gaitkit.Foot(0.5, 0.62, lift=0.045, strike=4, push=14, flat=0.12, rise=0.7, yaw=-5)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.02 * sin(a - 0.4), -0.05 + 0.04 * cos(2 * (a - 0.27 * tau)), 0.03))
    ch.add('hips_rot', (6.0, -7.0 * cos(a), 5.0 * sin(a - 0.4)))
    ch.add('spine', (5.0, 3.0 * cos(a), -2.0 * sin(a - 0.4)))
    ch.add('chest', (8.0 + 3.0 * cos(2 * a), 6.0 * cos(a), -3.0 * sin(a - 0.4)))  # low and bounding, the shoulders rolling
    ch.add('neck', (-4.0, -2.0 * cos(a), 0.0))
    ch.add('head', (-12.0 + 3.0 * cos(2 * (a - 0.35 * tau)), -3.0 * cos(a), 3.0 * sin(a - 1.0)))  # (its stare held on what it runs at)
    ch.add('jaw', (10.0 + 6.0 * cos(2 * (a - 0.15 * tau)), 0, 0))  # it runs open-mouthed, voiceless
    ch.add('hangL', swung('L', 8.0 - 34.0 * cos(a), 16.0) + [0.0, 0.07, 0.0])  # the long arms flung forward and back, reaching, the elbows bent
    ch.add('hangR', swung('R', 10.0 + 32.0 * cos(a), 15.0) + [0.0, 0.07, 0.0])
    ch.add('wristL', (16.0 * sin(a + 0.8), 0, 0))
    ch.add('wristR', (14.0 * sin(a + 3.9), 0, 0))
    ch['curlL'], ch['curlR'] = (44.0,), (48.0,)


run = gaitkit.gait('run', 44, 2.0, {'L': gaitkit.Foot(0.0, 0.38, lift=0.13, strike=3, push=26, flat=0.12, rise=0.55, yaw=-8),
                                    'R': gaitkit.Foot(0.5, 0.38, lift=0.12, strike=3, push=24, flat=0.12, rise=0.56, yaw=-4)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.016 * sin(a), -0.01 + 0.008 * cos(2 * a), 0.0))
    ch.add('hips_rot', (0.0, 0.0, 3.0 * sin(a)))
    ch.add('chest', (1.0, 5.0, 2.0 * sin(a + 1.0)))
    ch.add('neck', (0.0, 7.0, 0.0))
    ch.add('head', (0.0, 12.0, 2.0 * sin(a)))  # its stare goes first where it turns
    ch.add('hangL', swung('L', -6.0 * cos(a)))
    ch.add('hangR', swung('R', 6.0 * cos(a)))
    ch['curlL'], ch['curlR'] = (34.0,), (40.0,)


turn = gaitkit.turn('turn', 50, 0.85, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.04)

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
    own = [make(sk, mod) for make in (*blows.blows(), far.corpse_stone, far.corpse_scream)]
    return carried + [fall.stagger(sk, mod), fall.death(sk, mod)] + own
