"""
Charles le Sorcier's carried clips (docs/CREATURE_MODELS.md §8). The tale shows him standing, speaking, throwing and leaping ("The
Alchemist"); how he waits is not told, so his idle is only a lean old body's: a shallow breath, the head turning slowly to regard what
is before him, the long white fingers crooking and easing at his sides. He walks bent, the head carried forward, the arms swinging
little in the tunic's sleeves; he hurries rather than runs, bent further. One clip the game lays over whatever plays
(render/models/modelPlayer.ts): `speak`, his jaw to his words (he speaks: the curse is his). Made for the game's frame data
(tools/creatures/export_data.mjs -> build/game.json); his feet are biped_gait.py's. His blows are in charles_le_sorcier_blows.py and
_throw.py, his curse, stagger and fall in _fall.py.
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
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['charles_le_sorcier']


def swung(s, forward, out=0.0):
    import charles_le_sorcier as made
    return biped.swung(made, s, forward, out)


def fingers(f, ch, k=1.0):
    """The long fingers crooking and easing, slowly, never in time with each other (each a whole number of beats in the idle's loop)."""
    a, b = sin(tau * f / 120.0), sin(tau * f / 90.0 + 1.1)
    ch['curlL'] = (float(ch.v('curlL', (38.0,))[0]) + 10.0 * k * a,)
    ch['curlR'] = (float(ch.v('curlR', (40.0,))[0]) + 10.0 * k * b,)
    ch.add('wristL', (3.0 * k * b, 0.0, 0.0))
    ch.add('wristR', (3.0 * k * a, 0.0, 0.0))


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))

    def breath(f, ch):  # shallow: four breaths in the loop
        a = wander(f / 360.0, 4, seed=2.1)  # (four breaths, each a little longer or shorter than the last: motion.py)
        ch.add('chest', (-0.8 * a, 0.0, 0.0))
        ch.add('hips', (0.0, 0.002 * a, 0.0))
        ch.add('clavL', (0.0, 0.0, 0.6 * a))
        ch.add('clavR', (0.0, 0.0, 0.6 * a))
    # the head turned slowly to regard what is before him, held, and back
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(80, ease='smooth', head=(-2, 12, 2), neck=(0, 5, 0))
    c.key(140, ease='smooth', head=(-2, 11, 2), neck=(0, 5, 0))
    c.key(200, ease='smooth', head=(1, -3, 0), neck=(0, -1, 0))
    c.key(270, ease='smooth', head=(-1, -13, -2), neck=(0, -5, 0))
    c.key(310, ease='smooth', head=(-1, -12, -2), neck=(0, -5, 0))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    c.layer(breath)
    c.layer(lambda f, ch: fingers(f, ch))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 360)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a - 0.5), -0.05 + 0.012 * cos(2 * (a - 0.3 * tau)), 0.0))  # bent, the knees a little given
    ch.add('hips_rot', (0.0, -5.0 * cos(a), 2.0 * sin(a - 0.5)))
    ch.add('spine', (0.0, 2.5 * cos(a), -1.0 * sin(a - 0.5)))
    ch.add('chest', (0.8 * cos(2 * a), 3.5 * cos(a), -1.0 * sin(a - 0.5)))
    ch.add('head', (0.6 * sin(2 * a), -2.5 * cos(a), 0.8 * sin(a - 0.5)))  # the head carried forward, its regard held ahead
    ch.add('hangL', swung('L', -12.0 * cos(a), 6.0))
    ch.add('hangR', swung('R', 12.0 * cos(a), 6.0))


walk = gaitkit.gait('walk', 66, 1.32, {'L': gaitkit.Foot(0.0, 0.63, lift=0.07, strike=12, push=18, flat=0.14, rise=0.64, yaw=-6),
                                       'R': gaitkit.Foot(0.5, 0.63, lift=0.07, strike=12, push=18, flat=0.14, rise=0.64, yaw=-7)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a - 0.4), -0.08 + 0.026 * cos(2 * (a - 0.27 * tau)), 0.03))
    ch.add('hips_rot', (6.0, -6.0 * cos(a), 2.0 * sin(a - 0.4)))
    ch.add('spine', (4.0, 3.0 * cos(a), -1.0 * sin(a - 0.4)))
    ch.add('chest', (6.0 + 1.5 * cos(2 * a), 5.0 * cos(a), -1.5 * sin(a - 0.4)))  # bent further, hurrying
    ch.add('head', (-8.0, -3.0 * cos(a), 1.0 * sin(a - 1.0)))
    ch.add('hangL', swung('L', 6.0 - 18.0 * cos(a), 14.0) + [0.0, 0.05, 0.0])
    ch.add('hangR', swung('R', 6.0 + 18.0 * cos(a), 14.0) + [0.0, 0.05, 0.0])
    ch['curlL'], ch['curlR'] = (50.0,), (52.0,)


run = gaitkit.gait('run', 44, 2.1, {'L': gaitkit.Foot(0.0, 0.46, lift=0.11, strike=10, push=22, flat=0.12, rise=0.56, yaw=-5),
                                    'R': gaitkit.Foot(0.5, 0.46, lift=0.11, strike=10, push=22, flat=0.12, rise=0.56, yaw=-6)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a), -0.008 + 0.006 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 5.0, 0.0))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (0.0, 10.0, 0.0))  # his regard goes first where he turns
    ch.add('hangL', swung('L', -5.0 * cos(a), 8.0))
    ch.add('hangR', swung('R', 5.0 * cos(a), 4.0))


turn = gaitkit.turn('turn', 50, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05)

hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.004, -0.04), spine=(-4, 0, 0), chest=(-9, 0, 2), neck=(-5, 0, 0), head=(-12, 3, -4),
                            hangL=(0.02, 0.07, -0.03), hangR=(-0.02, 0.06, -0.05))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.01, 0.045), spine=(5, 0, 0), chest=(9, 0, -2), neck=(4, 0, 0), head=(10, -3, 3),
                           hangL=(0.0, 0.03, 0.06), hangR=(0.0, 0.03, 0.06))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.025, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -8, 7), neck=(0, -5, 4), head=(3, -10, 8),
                           hangL=(0.05, 0.05, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.025, -0.01, 0.0), hips_rot=(0, 3, -3), chest=(3, 8, -8), neck=(0, 5, -4), head=(-2, 12, -10),
                            hangL=(0.01, 0.02, 0.0), hangR=(-0.05, 0.06, 0.02))


def speak(sk, mod):
    """His jaw to his words (a loop laid over whatever plays while he speaks): slow, deliberate, the mouth opening wide on the vowels."""
    c = Clip('speak', 60, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 60.0
        ch['jaw'] = (4.0 + 7.0 * max(0.0, sin(tau * k * 3.0)) + 3.0 * max(0.0, sin(tau * k * 5.0 + 1.1)), 0.0, 0.0)
        ch.add('head', (-1.5 * sin(tau * k * 2.0), 0.0, 0.0))
    c.layer(mouth)
    return c


def phase(sk, mod):
    """His phase's change, laid over whatever plays ("The Alchemist"): "suddenly the fiendish glare returned, and with a shocking sound
    like the hissing of a serpent, the stranger raised a glass phial with the evident intent of ending my life". His regard fixed and
    thrust forward, the jaw open on the hiss, the right hand into the tunic at the breast for a phial and raised high before him; held;
    then lowered."""
    b = mod.base(sk)
    c = Clip('phase', 96, base=b)
    hl, hr = np.array(b['hangL']), np.array(b['hangR'])
    rest = dict(hangL=hl, hangR=hr, spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), curlR=b['curlR'], thumbR=b['thumbR'],
                wristR=b['wristR'])
    glare = dict(rest, chest=(2, 0, 0), neck=(10, 0, 0), head=(-12, 0, 0))  # the glare returned: the head thrust forward, lifted to look out from under the brow
    c.key(0, **rest)
    c.key(8, ease='smooth', **glare)
    c.key(16, ease='smooth', **dict(glare, hangR=np.array([0.0, -0.3, 0.17]), wristR=(-20.0, 0.0, -30.0), curlR=(40,)))  # into the tunic at the breast (the wrist before it)
    c.key(22, ease='smooth', **dict(glare, hangR=np.array([-0.06, -0.3, 0.24]), curlR=(70,), thumbR=(44,)))  # out, closed on a phial, below the beard
    raised = dict(glare, spine=(-2, 0, 0), chest=(-6, -4, 0), neck=(8, 0, 0), head=(-16, 4, 0), jaw=(12, 0, 0),
                  hangR=np.array([-0.06, 0.36, 0.14]), curlR=(70,), thumbR=(44,), wristR=(-30.0, 0.0, 0.0))
    c.key(34, ease='out', **raised)  # raised, with the hiss
    c.key(62, ease='smooth', **dict(raised, jaw=(6, 0, 0), head=(-14, 2, 0)))  # held
    c.key(80, ease='smooth', **dict(glare, hangR=hr + [0.0, 0.08, 0.06], curlR=(60,), thumbR=(40,)))
    c.key(96, ease='smooth', **rest)
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import charles_le_sorcier_blows as blows
    import charles_le_sorcier_fall as fall
    import charles_le_sorcier_throw as throw
    from biped_blow import reachable
    more = [fall.stagger(sk, mod).layer(reachable(mod, sk)), fall.death(sk, mod), fall.charles_curse(sk, mod)]
    more += [make(sk, mod) for make in (*blows.blows(), *throw.blows())]
    return carried + more + [phase(sk, mod), speak(sk, mod)]
