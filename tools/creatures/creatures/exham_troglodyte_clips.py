"""
The Exham troglodyte's carried clips (docs/CREATURE_MODELS.md §8): its own, keyed for the tale's herd-beast ("The Rats in the Walls"):
one of "the quadruped things", "fattened", "fungous, flabby", that the swineherd "drove about" and that lay "wallowing in filth". It
goes slowly on its knuckles and its flat feet, its weight rolling from side to side over the hanging belly, its head held up and
working; it runs in a heavy bounding gallop, the back folding and opening; at rest it is never still: it rocks, gnaws at nothing,
lifts its face to the smell of the dark, sets a hand down again. Made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json). Its limbs are exham_troglodyte_gait.py's; its trunk and head are keyed here. Its blows are in _blows.py, what it
does from afar in _far.py, its stagger and fall in _fall.py.
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

import biped_gait as gaitkit
from keykit import Clip
from motion import wander

import exham_troglodyte_gait as fours

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['exham_troglodyte']


def idle(sk, mod):
    """It rocks on its four limbs over its belly, gnaws, lifts its face to scent the dark and looks about, and once sets its right
    hand down again, as if the ground under it had shifted."""
    frames = 168
    b = mod.base(sk)
    c = Clip('idle', frames, loop=True, base=b)
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(30, head=(-10, 8, 4), neck=(-6, 4, 0), ease='smooth')  # the face up, scenting
    c.key(52, head=(-12, 10, 5), neck=(-7, 4, 0), ease='smooth')
    c.key(78, head=(6, -12, -4), neck=(2, -8, -2), ease='smooth')  # it looks down and away to its right
    c.key(104, head=(4, -16, -5), neck=(2, -9, -2), ease='smooth')
    c.key(132, head=(-2, 6, 2), neck=(0, 3, 0), ease='smooth')
    c.key(frames, head=(0, 0, 0), neck=(0, 0, 0), ease='smooth')
    hand = b['handR']
    lift = 92  # the right hand lifted and set down a little further out
    c.key(0, handR=hand, curlR=b['curlR'])
    c.key(lift, handR=hand, curlR=b['curlR'], ease='smooth')
    c.key(lift + 8, handR=hand + [-0.01, 0.07, 0.02], curlR=(64.0,), ease='smooth')
    c.key(lift + 16, handR=hand, curlR=b['curlR'], ease='smooth')
    c.key(frames, handR=hand, curlR=b['curlR'], ease='smooth')

    def life(f, ch):
        a = tau * f / frames
        rock = wander(f / frames, 2, seed=2.6)  # two rocks a loop, from its left limbs to its right
        breath = wander(f / frames, 5, seed=0.9)  # it breathes heavily, its belly heaving
        ch.add('hips', (0.016 * rock, 0.006 * breath, 0.0))
        ch.add('hips_rot', (0.0, 0.0, -2.0 * rock))
        ch.add('spine', (1.2 * breath, 0.0, 1.0 * rock))
        ch.add('chest', (-1.4 * breath, 2.0 * sin(a + 0.6), 1.5 * rock))
        gnaw = max(0.0, sin(a * 7)) ** 2 * (0.4 + 0.6 * max(0.0, sin(a + 1.0)))  # it gnaws at nothing in fits
        ch.add('jaw', (4.0 + 12.0 * gnaw, 0.0, 1.5 * sin(a * 14)))
    c.layer(life)
    for a, frm, to in (('knuckL', 0, frames), ('knuckR', 0, lift), ('knuckR', lift + 17, frames), ('heelL', 0, frames), ('heelR', 0, frames)):
        c.plant(a, frm, to)
    return c


def _walk(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.03 * sin(a + 0.3), -0.02 + 0.01 * sin(2 * a + 1.2), 0.0))  # its weight rolled over to the side that bears
    ch.add('hips_rot', (1.5 * sin(2 * a), 5.0 * sin(a), -4.0 * sin(a + 0.3)))
    ch.add('spine', (2.0 * sin(2 * a + 0.6), -3.0 * sin(a), 2.0 * sin(a + 0.5)))
    ch.add('chest', (2.5 * sin(2 * a + 1.4), -4.0 * sin(a + pi / 2), 3.0 * sin(a + 1.8)))  # the shoulders roll onto the arm that bears
    ch.add('neck', (-1.5 * sin(2 * a + 2.0), 3.0 * sin(a + pi / 2), 0.0))
    ch.add('head', (-2.0 * sin(2 * a + 2.4), 3.0 * sin(a + 2.0), -2.5 * sin(a + 1.8)))  # the head held level, working against the roll
    ch.add('jaw', (6.0 + 3.0 * sin(2 * a), 0.0, 0.0))


def _run(u, ch, swing):
    a = tau * u
    fold = sin(a + 0.4)  # the hands land (u about 0), the back folds as the feet come under (0.5), then it throws itself on
    ch.add('hips', (0.0, -0.05 + 0.03 * sin(a + 2.2), 0.03 * sin(a)))
    ch.add('hips_rot', (-6.0 * fold, 0.0, 2.0 * sin(a)))
    ch.add('spine', (5.0 * fold, 0.0, 0.0))
    ch.add('chest', (6.0 * fold, 0.0, 2.5 * sin(a + 0.8)))
    ch.add('neck', (-6.0 * fold, 0.0, 0.0))
    ch.add('head', (-5.0 * fold, 0.0, -2.0 * sin(a + 0.8)))
    ch.add('jaw', (14.0 + 6.0 * sin(a + 1.2), 0.0, 0.0))  # it runs open-mouthed, panting
    ch.add('footL', (0.12, 0.0, -0.1))  # the hind feet thrown wide, outside the hands, and come down behind them
    ch.add('footR', (-0.1, 0.0, -0.1))
    for s in 'LR':  # its knees turned out, not forward, so they come up beside its swinging forearms
        ch['knee' + s] = ch['knee' + s] * [1.0, 1.0, 0.2]


def _turn(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a), -0.006 * sin(2 * a), 0.0))
    ch.add('chest', (0.0, 4.0, 2.0 * sin(a + 1.2)))
    ch.add('neck', (0.0, 8.0, 0.0))
    ch.add('head', (0.0, 10.0, 3.0))  # it looks where it turns


walk = fours.gait('walk', 64, 0.6, {'R': fours.Hand(0.1, 0.7), 'L': fours.Hand(0.6, 0.7)},  # (a diagonal sequence, a man's on all fours:
                  {'L': gaitkit.Foot(0.0, 0.7, lift=0.07, strike=8.0, push=24.0), 'R': gaitkit.Foot(0.5, 0.7, lift=0.07, strike=8.0, push=24.0)}, _walk)
# each hand is lifted before the foot behind it comes through)
run = fours.gait('run', 36, 1.1, {'L': fours.Hand(0.0, 0.34, lift=0.09, open=60.0), 'R': fours.Hand(0.1, 0.34, lift=0.09, open=60.0)},
                 {'L': gaitkit.Foot(0.5, 0.34, lift=0.1, strike=6.0, push=36.0), 'R': gaitkit.Foot(0.6, 0.34, lift=0.1, strike=6.0, push=36.0)}, _run)
turn = fours.turn('turn', 48, 0.62, {'handL': 0.0, 'footR': 0.12, 'handR': 0.5, 'footL': 0.62}, _turn)

hurt_front = gaitkit.flinch('hurt_front', 24, 4, hips=(0.0, 0.01, -0.05), chest=(-10, 0, 2), neck=(-8, 0, 0), head=(-18, 5, 4), jaw=(18, 0, 0))
hurt_back = gaitkit.flinch('hurt_back', 26, 5, hips=(0.0, -0.03, 0.05), hips_rot=(-6, 0, 0), spine=(6, 0, 0), chest=(8, 0, -2), neck=(-6, 0, 0), head=(-10, -4, 0), jaw=(10, 0, 0))
hurt_left = gaitkit.flinch('hurt_left', 24, 4, hips=(-0.03, -0.02, 0.0), hips_rot=(0, -4, -6), chest=(2, -9, -9), neck=(-6, -8, -4), head=(-2, -14, -8), jaw=(8, 0, 0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.03, -0.025, 0.0), hips_rot=(0, 5, 6), chest=(3, 10, 8), neck=(0, 6, 5), head=(-4, 15, 6), jaw=(14, 0, 0))


def clips(sk, mod):
    import exham_troglodyte_blows as blows
    import exham_troglodyte_fall as fall
    import exham_troglodyte_far as far
    from biped_blow import reachable
    carried = [make(sk, mod) for make in (idle, walk, run, turn)]
    more = [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right, *fall.made(), *blows.made(), *far.made())]
    return carried + [c.layer(reachable(mod, sk)) for c in more]  # (every hand and foot a one-shot sets kept in reach)
