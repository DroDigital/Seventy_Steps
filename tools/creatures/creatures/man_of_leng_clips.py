"""
The Man of Leng's carried clips (docs/creature_models/man_of_leng.md). The tale gives the merchants' wide mouths, their humped turbans
and their short shoes, and on the moon "the short feet clumped stealthily ashore"; the sheet: a slight stoop, the walk clumps, at rest
the wide mouth works, the spear's point dips toward the torch, the turban's points shift as the head turns, the turn is three short
steps. So it is carried a little stooped, the torch up before its left shoulder and the iron spear upright in its right fist; at rest
the jaw works slowly, the head turns and the spear's point leans in to the torch and away; it walks with short heavy steps that come
down flat, the torch held steady and the spear swaying with the step; it runs low and quick, the spear's point carried forward. Its
blows are man_of_leng_blows.py and man_of_leng_throws.py, its stagger and its fall man_of_leng_fall.py. What the tale does not give
is invented to fit, and listed in the sheet.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['man_of_leng']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import man_of_leng as made
    return biped.swung(made, s, forward, out)


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR'), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,),
               scale_spear=(1.0,), scale_torch=(1.0,))
    return {k: np.asarray(v, float) for k, v in out.items()}


def idle(sk, mod):
    """Stooped and watchful: the wide mouth works slowly open and shut, the head turns one way and the other (the turban's points with
    it), the spear's point leans in toward the torch and away, the torch's hand rises and settles with a slow breath."""
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), wristR=(-14, -24, 0))
    c.key(70, ease='smooth', head=(-2, 14, 2), neck=(0, 6, 0), wristR=(-4, -14, 0))  # the point leant in toward the torch
    c.key(120, ease='smooth', head=(-1, 12, 1), neck=(0, 5, 0), wristR=(-3, -13, 0))
    c.key(200, ease='smooth', head=(2, -11, -2), neck=(0, -5, 0), wristR=(-19, -28, 0))  # and away
    c.key(250, ease='smooth', head=(1, -9, -1), neck=(0, -4, 0), wristR=(-17, -26, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), wristR=(-14, -24, 0))

    def breath(f, ch):
        u = f / n
        draw = 0.5 - 0.5 * np.cos(tau * 2 * u)  # two slow breaths a loop
        ch.add('chest', (-1.4 * draw, 0.0, 0.0))
        ch.add('clavL', (0.0, 0.0, -2.0 * draw))
        ch.add('hangL', (0.0, 0.015 * draw, 0.0))
        ch['jaw'] = (5.0 + 7.0 * max(0.0, sin(tau * 3 * u + 0.6)) ** 2, 0.0, 0.0)  # the wide mouth working
        ch['curlR'] = (80.0 - 6.0 * max(0.0, sin(tau * 2 * u + 1.3)),)  # the fist easing on the shaft
    c.layer(breath)
    for a in FEET:
        c.plant(a, 0, n)
    return c


def _clump(u, ch, swing):
    """The short heavy step: the hips dropped onto each foot as it comes down flat, the trunk rolling over it, the torch held steady
    before it and the spear swaying upright with the step."""
    a = tau * u
    ch.add('hips', (0.016 * sin(a), -0.035 + 0.014 * abs(sin(a)) - 0.01 * np.cos(2 * a), 0.0))
    ch.add('hips_rot', (0.0, 5.0 * sin(a), -3.0 * sin(a)))
    ch.add('chest', (0.0, -5.0 * sin(a), 2.0 * sin(a)))
    ch.add('neck', (0.0, 1.5 * sin(a), 0.0))
    ch.add('head', (1.5 * np.cos(2 * a), 0.0, -1.5 * sin(a)))
    ch.add('hangL', swung('L', -4.0 * sin(a), 2.0))
    ch.add('hangR', swung('R', 9.0 * sin(a), 3.0))
    ch.add('wristR', (4.0 * sin(a + 0.8), 0.0, 3.0 * sin(a)))  # (the shaft rocks a beat behind the hand)
    ch.add('jaw', (4.0, 0.0, 0.0))


walk = gaitkit.gait('walk', 52, 0.95, {'L': gaitkit.Foot(0.0, 0.62, lift=0.06, strike=4, push=18, flat=0.1, rise=0.66, yaw=-5),
                                       'R': gaitkit.Foot(0.5, 0.62, lift=0.06, strike=4, push=18, flat=0.1, rise=0.66, yaw=-5)}, _clump)


def _lope(u, ch, swing):
    """Running low and quick, the trunk leant into it, the spear's point carried forward and the torch held out to its side."""
    a = tau * u
    ch.add('hips', (0.015 * sin(a), -0.07 + 0.024 * sin(2 * a + 0.4), 0.03))
    ch.add('hips_rot', (8.0, 6.0 * sin(a), -2.5 * sin(a)))
    ch.add('spine', (3.0, 0.0, 0.0))
    ch.add('chest', (3.0, -6.0 * sin(a), 2.0 * sin(a)))
    ch.add('neck', (-5.0, 0.0, 0.0))
    ch.add('head', (-5.0, 0.0, -1.5 * sin(a)))
    ch.add('hangL', swung('L', -12.0 * sin(a), 10.0))
    ch.add('hangR', swung('R', 14.0 * sin(a) + 8.0, 6.0))
    ch.add('wristR', (18.0 + 3.0 * sin(a + 0.8), -26.0, 0.0))  # the point carried forward (man_of_leng_hold.py: within a man's wrist)
    ch.add('jaw', (8.0 + 3.0 * sin(2 * a), 0.0, 0.0))


run = gaitkit.gait('run', 34, 1.55, {'L': gaitkit.Foot(0.0, 0.44, lift=0.1, strike=6, push=26, flat=0.12, rise=0.6, yaw=-5),
                                     'R': gaitkit.Foot(0.5, 0.44, lift=0.1, strike=6, push=26, flat=0.12, rise=0.6, yaw=-5)}, _lope)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.0, -0.01 + 0.006 * sin(3 * a), 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('head', (0.0, 10.0, 0.0))  # the head goes round first, the turban's points with it
    ch.add('hangL', swung('L', -3.0 * sin(a), 2.0))
    ch.add('wristR', (3.0 * sin(a + 0.8), 0.0, 0.0))


turn = gaitkit.turn('turn', 45, 0.8, {'L': 0.0, 'R': 0.34}, _turn_carriage, lift=0.05)  # three short steps a cycle, the third the first's again

hurt_front = gaitkit.flinch('hurt_front', 24, 5, hips=(0.0, -0.008, -0.035), spine=(-3, 0, 0), chest=(-7, 0, 2), neck=(-3, 0, 0), head=(-9, 3, -2),
                            jaw=(12, 0, 0), hangL=(0.02, 0.05, -0.05), hangR=(0.0, 0.03, -0.05))
hurt_back = gaitkit.flinch('hurt_back', 26, 6, hips=(0.0, -0.01, 0.04), spine=(4, 0, 0), chest=(8, 0, -2), neck=(4, 0, 0), head=(8, -3, 2), jaw=(8, 0, 0),
                           hangL=(0.0, 0.02, 0.05), hangR=(0.0, 0.02, 0.04))
hurt_left = gaitkit.flinch('hurt_left', 24, 5, hips=(-0.03, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -7, 7), neck=(0, -3, 3), head=(2, -8, 6), jaw=(9, 0, 0),
                           hangL=(0.03, 0.04, 0.0), hangR=(-0.01, 0.01, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 24, 5, hips=(0.03, -0.008, 0.0), hips_rot=(0, 3, -3), chest=(2, 7, -7), neck=(0, 3, -3), head=(2, 8, -6), jaw=(9, 0, 0),
                            hangL=(0.01, 0.01, 0.0), hangR=(-0.03, 0.04, 0.0))


def clips(sk, mod):
    import man_of_leng_blows as blows
    import man_of_leng_fall as fall
    import man_of_leng_throws as throws
    from biped_blow import reachable
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn)]
    more = [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + more + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made(), *throws.made())]
