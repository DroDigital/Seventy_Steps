"""
The K'n-yan Dweller's carried clips (docs/creature_models/kn_yan_dweller.md). The tale gives the sentinels' bearing and little motion:
tall, robed, poised; the spokesman's gesture "first to his own eyes, then to his forehead, and then to his eyes again". So it is carried
upright, the short sword low in the right fist and the bare left hand clear before the robe; at rest its thumb shifts against the guard
and one shoulder rises with a slow breath; it walks with long even steps under the robe, the head all but still as the feet cross; it
runs low and smooth; it turns by small steps. Its blows are kn_yan_dweller_blows.py and kn_yan_dweller_thought.py, its stagger and its
fall kn_yan_dweller_fall.py. What the tale does not give is invented to fit, and listed in the sheet.
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import held
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['kn_yan_dweller']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import kn_yan_dweller as made
    return biped.swung(made, s, forward, out)


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR'), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,))
    return {k: np.asarray(v, float) for k, v in out.items()}


def idle(sk, mod):
    """Still and poised: a slow breath that lifts the left shoulder, the thumb shifting against the guard, the eyes going round."""
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(90, ease='smooth', head=(0, 9, 0), neck=(0, 4, 0))
    c.key(150, ease='smooth', head=(0, 8, 0), neck=(0, 4, 0))
    c.key(230, ease='smooth', head=(1, -7, 0), neck=(0, -3, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))

    def breath(f, ch):
        u = f / n
        draw = 0.5 - 0.5 * np.cos(tau * 2 * u)  # two slow breaths a loop
        ch.add('chest', (-1.2 * draw, 0.0, 0.0))
        ch.add('clavL', (0.0, 0.0, -3.0 * draw))
        ch.add('hangL', (0.0, 0.012 * draw, 0.0))
        ch['thumbR'] = (40.0 - 10.0 * max(0.0, sin(tau * 3 * u)),)  # the thumb against the guard
    c.layer(breath)
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _poise(u, ch, swing):
    """The long even step: the hips carried level, the head still, the left hand swung a little, the sword hand held."""
    a = tau * u
    ch.add('hips', (0.012 * sin(a), -0.026 + 0.008 * sin(2 * a + 0.4), 0.0))
    ch.add('hips_rot', (0.0, 4.0 * sin(a), -2.0 * sin(a)))
    ch.add('chest', (0.0, -4.0 * sin(a), 1.5 * sin(a)))
    ch.add('head', (0.0, 0.0, -1.0 * sin(a)))
    ch.add('hangL', swung('L', -14.0 * sin(a), 4.0))
    ch.add('hangR', swung('R', 6.0 * sin(a), 4.0))


walk = gaitkit.gait('walk', 60, 1.2, {'L': gaitkit.Foot(0.0, 0.6, lift=0.07, strike=10, push=22, flat=0.16, rise=0.62, yaw=-4),
                                      'R': gaitkit.Foot(0.5, 0.6, lift=0.07, strike=10, push=22, flat=0.16, rise=0.62, yaw=-4)}, _poise)


def _glide(u, ch, swing):
    """Running low and smooth, the trunk leant into it, the sword held back along the forearm."""
    a = tau * u
    ch.add('hips', (0.015 * sin(a), -0.05 + 0.02 * sin(2 * a + 0.4), 0.02))
    ch.add('hips_rot', (6.0, 5.0 * sin(a), -2.0 * sin(a)))
    ch.add('spine', (2.0, 0.0, 0.0))
    ch.add('chest', (3.0, -5.0 * sin(a), 1.5 * sin(a)))
    ch.add('neck', (-4.0, 0.0, 0.0))
    ch.add('head', (-4.0, 0.0, 0.0))
    ch.add('hangL', swung('L', -26.0 * sin(a), 8.0))
    ch.add('hangR', swung('R', 10.0 * sin(a), 8.0))


run = gaitkit.gait('run', 36, 1.7, {'L': gaitkit.Foot(0.0, 0.45, lift=0.1, strike=8, push=28, flat=0.14, rise=0.58, yaw=-4),
                                    'R': gaitkit.Foot(0.5, 0.45, lift=0.1, strike=8, push=28, flat=0.14, rise=0.58, yaw=-4)}, _glide)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.0, -0.006 + 0.004 * sin(2 * a), 0.0))
    ch.add('chest', (0.0, 3.0, 0.0))
    ch.add('head', (0.0, 8.0, 0.0))  # the eyes go round first
    ch.add('hangL', swung('L', -4.0 * sin(a), 4.0))


turn = gaitkit.turn('turn', 48, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05)

hurt_front = gaitkit.flinch('hurt_front', 24, 5, hips=(0.0, -0.006, -0.03), spine=(-3, 0, 0), chest=(-6, 0, 2), neck=(-3, 0, 0), head=(-8, 3, -2),
                            jaw=(8, 0, 0), hangL=(0.0, 0.05, -0.04), hangR=(0.0, 0.03, -0.04))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips=(0.0, -0.008, 0.035), spine=(4, 0, 0), chest=(7, 0, -2), neck=(4, 0, 0), head=(7, -3, 2), jaw=(5, 0, 0),
                           hangL=(0.0, 0.02, 0.04), hangR=(0.0, 0.02, 0.04))
hurt_left = gaitkit.flinch('hurt_left', 24, 5, hips=(-0.025, -0.006, 0.0), hips_rot=(0, -3, 3), chest=(2, -6, 6), neck=(0, -3, 3), head=(2, -7, 5), jaw=(6, 0, 0),
                           hangL=(0.03, 0.04, 0.0), hangR=(-0.01, 0.01, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.025, -0.006, 0.0), hips_rot=(0, 3, -3), chest=(2, 6, -6), neck=(0, 3, -3), head=(2, 7, -5), jaw=(6, 0, 0),
                            hangL=(0.01, 0.01, 0.0), hangR=(-0.03, 0.04, 0.0))


def clips(sk, mod):
    import kn_yan_dweller_blows as blows
    import kn_yan_dweller_fall as fall
    import kn_yan_dweller_thought as thought
    from biped_blow import reachable
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn)]
    more = [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + more + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made(), *thought.made())]
