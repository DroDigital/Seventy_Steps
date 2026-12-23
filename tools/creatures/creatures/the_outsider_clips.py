"""
The Outsider's carried clips (docs/CREATURE_MODELS.md §8). "The carrion thing, whose hideous hollow breathing" ("The Outsider"): its
idle is that breath, slow and deep, the chest heaving and the slack jaw falling a little on each draw; the head turns to regard what is
before it, as its frames have it. It walks as the tale has it move, a stagger: heavy, the trunk rolling over each foot, the arms
swinging loose from the shoulders, the paws hooked; it hurries in a lurching run, pitched forward. Made for the game's frame data
(tools/creatures/export_data.mjs -> build/game.json); its feet are biped_gait.py's. Its blows of the paw are in the_outsider_blows.py,
those of its whole body (the shriek, the topple, the stumble) in _body.py, its stagger and fall in _fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['the_outsider']


def swung(s, forward, out=0.0):
    import the_outsider as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))

    def breath(f, ch):  # the hollow breath: four in the loop, each drawn deep and let go slowly
        a = wander(f / 360.0, 4, seed=4.4)  # (each breath a little longer or shorter than the last: motion.py)
        draw = max(0.0, a) ** 1.5
        ch.add('chest', (-3.0 * draw, 0.0, 0.0))
        ch.add('spine', (-1.0 * draw, 0.0, 0.0))
        ch.add('clavL', (0.0, 0.0, 2.0 * draw))
        ch.add('clavR', (0.0, 0.0, 2.0 * draw))
        ch.add('head', (1.5 * draw, 0.0, 0.0))
        ch.add('jaw', (6.0 * draw, 0.0, 0.0))  # the slack jaw falling on the draw
        ch.add('hangL', (0.0, 0.008 * draw, 0.0))
        ch.add('hangR', (0.0, 0.008 * draw, 0.0))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(90, ease='smooth', head=(-2, 14, 3), neck=(0, 5, 0))
    c.key(150, ease='smooth', head=(-2, 13, 3), neck=(0, 5, 0))
    c.key(220, ease='smooth', head=(2, -6, -2), neck=(0, -2, 0))
    c.key(290, ease='smooth', head=(1, -8, -2), neck=(0, -3, 0))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    c.layer(breath)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 360)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.03 * sin(a - 0.5), -0.05 + 0.016 * cos(2 * (a - 0.3 * tau)), 0.0))  # the trunk rolled over each foot as it lands
    ch.add('hips_rot', (0.0, -6.0 * cos(a), 5.0 * sin(a - 0.5)))
    ch.add('spine', (0.0, 3.0 * cos(a), -3.0 * sin(a - 0.5)))
    ch.add('chest', (1.5 * cos(2 * a), 4.0 * cos(a), -4.0 * sin(a - 0.5)))
    ch.add('head', (1.5 * cos(2 * a), -3.0 * cos(a), 3.0 * sin(a - 0.5)))
    ch.add('hangL', swung('L', -16.0 * cos(a - 0.3), 8.0))  # loose from the shoulders, a little late
    ch.add('hangR', swung('R', 16.0 * cos(a - 0.3), 8.0))


walk = gaitkit.gait('walk', 70, 1.2, {'L': gaitkit.Foot(0.0, 0.66, lift=0.05, strike=8, push=20, flat=0.12, rise=0.66, yaw=-5, scuff=0.3),
                                      'R': gaitkit.Foot(0.5, 0.66, lift=0.05, strike=8, push=20, flat=0.12, rise=0.66, yaw=-9, scuff=0.3)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.03 * sin(a - 0.4), -0.09 + 0.03 * cos(2 * (a - 0.27 * tau)), 0.04))
    ch.add('hips_rot', (8.0, -7.0 * cos(a), 5.0 * sin(a - 0.4)))
    ch.add('spine', (5.0, 3.0 * cos(a), -3.0 * sin(a - 0.4)))
    ch.add('chest', (9.0 + 2.0 * cos(2 * a), 5.0 * cos(a), -4.0 * sin(a - 0.4)))  # pitched forward, lurching
    ch.add('head', (-10.0, -3.0 * cos(a), 3.0 * sin(a - 1.0)))
    ch.add('hangL', swung('L', 8.0 - 24.0 * cos(a - 0.3), 14.0) + [0.0, 0.04, 0.0])
    ch.add('hangR', swung('R', 8.0 + 24.0 * cos(a - 0.3), 14.0) + [0.0, 0.04, 0.0])


run = gaitkit.gait('run', 46, 1.95, {'L': gaitkit.Foot(0.0, 0.48, lift=0.09, strike=8, push=26, flat=0.12, rise=0.58, yaw=-5),
                                     'R': gaitkit.Foot(0.5, 0.48, lift=0.09, strike=8, push=26, flat=0.12, rise=0.58, yaw=-8)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a), -0.01 + 0.008 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 5.0, 0.0))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (0.0, 10.0, 0.0))
    ch.add('hangL', swung('L', -6.0 * cos(a), 8.0))
    ch.add('hangR', swung('R', 6.0 * cos(a), 4.0))


turn = gaitkit.turn('turn', 50, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.045)

hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.004, -0.045), spine=(-5, 0, 0), chest=(-10, 0, 3), neck=(-6, 0, 0), head=(-14, 4, -5), jaw=(10, 0, 0),
                            hangL=(0.03, 0.08, -0.04), hangR=(-0.03, 0.07, -0.06))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.012, 0.05), spine=(6, 0, 0), chest=(10, 0, -2), neck=(5, 0, 0), head=(12, -3, 3),
                           hangL=(0.0, 0.03, 0.07), hangR=(0.0, 0.03, 0.07))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.03, -0.01, 0.0), hips_rot=(0, -4, 4), chest=(2, -9, 8), neck=(0, -5, 5), head=(3, -12, 9),
                           hangL=(0.06, 0.05, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.03, -0.012, 0.0), hips_rot=(0, 4, -4), chest=(3, 9, -9), neck=(0, 5, -5), head=(-2, 13, -10),
                            hangL=(0.01, 0.02, 0.0), hangR=(-0.06, 0.06, 0.02))


def phase(sk, mod):
    """Its phase's change, laid over whatever plays: the thing in the glass does as the one before it does ("The Outsider"): "a backward
    stumble which failed to break the spell"; "I tried to raise my hand to shut out the sight, yet so stunned were my nerves that my arm
    could not fully obey my will"; "The attempt, however, was enough to disturb my balance; so that I had to stagger forward several
    steps to avoid falling". The trunk recoils, the right paw rises toward the face and stops short of it, shaking, and the body pitches
    forward after it, the arms out to keep from falling; then it sinks back into its stoop."""
    b = mod.base(sk)
    c = Clip('phase', 84, base=b)
    hl, hr = np.array(b['hangL']), np.array(b['hangR'])
    rest = dict(hangL=hl, hangR=hr, spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), curlL=b['curlL'], curlR=b['curlR'],
                wristR=b['wristR'])
    back = dict(rest, spine=(-6, 0, 0), chest=(-12, 0, 2), neck=(-4, 0, 0), head=(-10, -4, 2), jaw=(8, 0, 0), hangL=hl + [0.03, 0.04, -0.02], hangR=hr + [-0.03, 0.04, -0.02])  # (the
    # hands flung out from the baggy trousers, not back into them)
    c.key(0, **rest)
    c.key(7, ease='out', **back)  # the backward stumble
    short = dict(back, spine=(-4, 0, 0), chest=(-8, 0, 1), hangR=np.array([0.07, -0.01, 0.32]), wristR=(-60.0, 0.0, -10.0), curlR=(14,))
    c.key(13, ease='smooth', **dict(back, hangR=np.array([-0.06, -0.2, 0.3]), wristR=(-30.0, 0.0, -10.0)))  # (brought up round before the chest, not
    # through it)
    c.key(20, ease='smooth', **short)  # the paw raised to shut out the sight, and stopped short of the face (the Tripo body's stands further
    # forward than the clay's)
    for i, at in enumerate((25, 30, 35)):  # the arm that will not fully obey
        c.key(at, ease='smooth', **dict(short, hangR=short['hangR'] + [0.01 * (-1) ** i, 0.025 * (i % 2) - 0.015, 0.0]))
    pitched = dict(rest, spine=(6, 0, 0), chest=(14, 2, 0), neck=(4, 0, 0), head=(2, 2, 0), jaw=(10, 0, 0),
                   hangL=np.array([0.08, 0.06, 0.24]), hangR=np.array([-0.04, 0.1, 0.26]), curlL=(20,), curlR=(20,), wristR=(-30.0, 0.0, 0.0))
    c.key(44, ease='in', **pitched)  # its balance lost: pitched forward, the arms out to keep from falling
    c.key(56, ease='smooth', **dict(pitched, spine=(3, 0, 0), chest=(8, 0, 0), hangL=hl + [0.0, 0.08, 0.12], hangR=hr + [0.0, 0.08, 0.12]))
    c.key(84, ease='smooth', **rest)
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import the_outsider_blows as blows
    import the_outsider_body as whole
    import the_outsider_fall as fall
    from biped_blow import reachable
    more = [fall.stagger(sk, mod).layer(reachable(mod, sk)), fall.death(sk, mod)]
    more += [make(sk, mod) for make in (*blows.blows(), *whole.blows())]
    import the_outsider_arrive
    return carried + more + [phase(sk, mod), the_outsider_arrive.arrive(sk, mod)]
