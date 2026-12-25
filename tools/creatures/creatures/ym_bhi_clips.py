"""
The Y'm-bhi's clips (docs/creature_models/ym_bhi.md). The tale gives only that the dead work on, "mechanically reanimated for industrial
purposes"; the sheet asks for the motion of work continued past its purpose: the shoulder starts each action, the elbow locks late, the
fingers close last. So it is carried bowed high in the spine, the head still and down; at rest an unfinished grasp repeats after a long
uneven pause; it walks dragging its right foot, which keeps its planted interval long; it hurries in the same gait, longer and lower;
it turns in two deliberate steps. Its blows are ym_bhi_blows.py, its stagger and its fall ym_bhi_fall.py. All of the staging is
invented to fit, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import held
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['ym_bhi']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import ym_bhi as made
    return biped.swung(made, s, forward, out)


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR'), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,))
    return {k: np.asarray(v, float) for k, v in out.items()}


def _grasp(u):
    """The unfinished grasp's share at `u` of the idle's loop: twice, after uneven pauses, the fingers close most of the way and stop."""
    out = 0.0
    for at, long in ((0.22, 0.16), (0.71, 0.11)):
        v = (u - at) / long
        if 0.0 < v < 1.0:
            out = max(out, sin(pi * v) ** 2)
    return out


def idle(sk, mod):
    """Still, bowed, the jaw slack and quiet; twice a loop, after a long uneven pause, the right shoulder lifts a little, the arm comes
    forward and the fingers close most of the way on nothing, and stop, and open."""
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def work(f, ch):
        u = f / n
        g = _grasp(u)
        ch.add('chest', (-0.8 * sin(tau * 3 * u), 0.0, 0.0))  # (no breath to speak of: the trunk settles, slowly)
        ch.add('clavR', (0.0, 0.0, 4.0 * g))
        ch.add('hangR', swung('R', 16.0 * g, 4.0 * g))
        ch.add('curlR', (44.0 * max(0.0, g - 0.25) / 0.75,))  # the fingers close last
        ch.add('head', (1.5 * sin(tau * u), 0.0, 0.0))
    c.layer(work)
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _labour(u, ch, swing):
    """On the walk: the trunk dropped onto the dragged right foot and heaved off it, the head still and down, the long arms swung
    stiffly from the shoulders, the elbows locked."""
    a = tau * u
    ch.add('hips', (0.02 * sin(a), -0.02 + 0.016 * sin(2 * a + 0.4), 0.0))
    ch.add('hips_rot', (2.0, 5.0 * sin(a), -4.0 * sin(a)))
    ch.add('spine', (0.0, -2.0 * sin(a), 1.5 * sin(a)))
    ch.add('chest', (1.0 * sin(2 * a), -4.0 * sin(a), 2.0 * sin(a)))
    ch.add('head', (-1.0 * sin(2 * a), 2.0 * sin(a), 0.0))
    ch.add('hangL', swung('L', -16.0 * sin(a), 10.0))
    ch.add('hangR', swung('R', 12.0 * sin(a), 10.0))


walk = gaitkit.gait('walk', 64, 0.84, {'L': gaitkit.Foot(0.0, 0.6, lift=0.08, strike=10, push=22, flat=0.14, rise=0.6, yaw=-6),
                                       'R': gaitkit.Foot(0.5, 0.72, lift=0.04, strike=4, push=10, flat=0.1, rise=0.7, yaw=-10, scuff=0.8)}, _labour)


def _hurry(u, ch, swing):
    """Hurried, the same labour longer and lower: the trunk pitched further, the arms swung wider."""
    a = tau * u
    ch.add('hips', (0.025 * sin(a), -0.05 + 0.025 * sin(2 * a + 0.4), 0.0))
    ch.add('hips_rot', (8.0, 6.0 * sin(a), -5.0 * sin(a)))
    ch.add('spine', (3.0, -3.0 * sin(a), 2.0 * sin(a)))
    ch.add('chest', (2.0 + 2.0 * sin(2 * a), -5.0 * sin(a), 2.0 * sin(a)))
    ch.add('neck', (-6.0, 0.0, 0.0))
    ch.add('head', (-6.0, 2.0 * sin(a), 0.0))
    ch.add('hangL', swung('L', -26.0 * sin(a), 14.0))
    ch.add('hangR', swung('R', 22.0 * sin(a), 14.0))


run = gaitkit.gait('run', 44, 1.1, {'L': gaitkit.Foot(0.0, 0.55, lift=0.1, strike=10, push=26, flat=0.14, rise=0.6, yaw=-6),
                                    'R': gaitkit.Foot(0.5, 0.62, lift=0.05, strike=4, push=12, flat=0.1, rise=0.68, yaw=-10, scuff=0.7)}, _hurry)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.0, -0.02 + 0.008 * sin(2 * a), 0.0))
    ch.add('chest', (0.0, 3.0, 0.0))  # the shoulders go round first
    ch.add('hangL', swung('L', 4.0 - 6.0 * sin(a), 10.0))
    ch.add('hangR', swung('R', 4.0 + 6.0 * sin(a), 10.0))


turn = gaitkit.turn('turn', 64, 0.7, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05, duty=0.7)

hurt_front = gaitkit.flinch('hurt_front', 26, 6, hips=(0.0, -0.01, -0.03), spine=(-2, 0, 0), chest=(-5, 0, 2), neck=(-2, 0, 0), head=(-6, 2, -2),
                            hangL=(0.02, 0.04, -0.04), hangR=(-0.02, 0.03, -0.05))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips=(0.0, -0.01, 0.035), spine=(4, 0, 0), chest=(6, 0, -2), neck=(4, 0, 0), head=(6, -2, 2),
                           hangL=(0.0, 0.02, 0.05), hangR=(0.0, 0.02, 0.05))
hurt_left = gaitkit.flinch('hurt_left', 26, 6, hips=(-0.025, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -6, 6), neck=(0, -3, 3), head=(2, -6, 5),
                           hangL=(0.04, 0.03, 0.0), hangR=(-0.01, 0.01, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 26, 6, hips=(0.025, -0.008, 0.0), hips_rot=(0, 3, -3), chest=(2, 6, -6), neck=(0, 3, -3), head=(2, 6, -5),
                            hangL=(0.01, 0.01, 0.0), hangR=(-0.04, 0.03, 0.0))


def clips(sk, mod):
    import ym_bhi_blows as blows
    import ym_bhi_fall as fall
    from biped_blow import reachable
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod)] + [make(sk, mod) for make in (turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made())]
