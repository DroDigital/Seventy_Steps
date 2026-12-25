"""
The Black Man's carried clips (docs/CREATURE_MODELS.md §8). The tale shows him standing still and pointing ("The Dreams in the Witch
House"): "The man did not speak, and bore no trace of expression on his small, regular features"; "there was a clicking whenever he
changed position". So he waits as no living man does: upright, the hands open at his sides, nothing in him moving but the regard he
turns on what is before him, slowly; his robe alone stirs (its chains). He walks upright with long, even, silent strides, the arms
hanging; hurried, the strides lengthen and he leans a little, no more. His recorded lines play over a still face (decided 2026-12-05:
no `speak` loop; his model's `still`). His regard, his door, his phase (he points, as he pointed to the book), his stagger and his
end are here; his hands' blows are in black_man_blows.py. Made for the game's frame data (build/game.json); his feet are
biped_gait.py's.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import held, place, reachable
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['black_man']


def swung(s, forward, out=0.0):
    import black_man as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    """Still: the regard turned slowly, held long, and back; no breath seen, no hand stirring."""
    c = Clip('idle', 360, loop=True, base=mod.base(sk))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(90, ease='smooth', head=(0, 8, 0), neck=(0, 3, 0))
    c.key(170, ease='smooth', head=(0, 8, 0), neck=(0, 3, 0))
    c.key(260, ease='smooth', head=(0, -7, 0), neck=(0, -3, 0))
    c.key(320, ease='smooth', head=(0, -7, 0), neck=(0, -3, 0))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 360)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a - 0.5), -0.085 + 0.012 * cos(2 * (a - 0.3 * tau)), 0.0))  # (lower than the clay body's: the Tripo body's legs are 2 cm shorter)
    ch.add('hips_rot', (0.0, -4.0 * cos(a), 1.5 * sin(a - 0.5)))
    ch.add('spine', (0.0, 2.0 * cos(a), -0.8 * sin(a - 0.5)))
    ch.add('chest', (0.0, 2.5 * cos(a), -0.8 * sin(a - 0.5)))
    ch.add('head', (0.0, -2.0 * cos(a), 0.6 * sin(a - 0.5)))  # the regard held level ahead
    ch.add('hangL', swung('L', -8.0 * cos(a), 4.0))
    ch.add('hangR', swung('R', 8.0 * cos(a), 4.0))


walk = gaitkit.gait('walk', 70, 1.44, {'L': gaitkit.Foot(0.0, 0.62, lift=0.07, strike=12, push=18, flat=0.14, rise=0.62, yaw=-4),
                                      'R': gaitkit.Foot(0.5, 0.62, lift=0.07, strike=12, push=18, flat=0.14, rise=0.62, yaw=-4)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a - 0.4), -0.145 + 0.024 * cos(2 * (a - 0.27 * tau)), 0.03))  # (lower: the shorter legs)
    ch.add('hips_rot', (4.0, -5.0 * cos(a), 1.5 * sin(a - 0.4)))
    ch.add('spine', (2.0, 2.5 * cos(a), -0.8 * sin(a - 0.4)))
    ch.add('chest', (3.0, 3.5 * cos(a), -1.0 * sin(a - 0.4)))
    ch.add('head', (-5.0, -2.5 * cos(a), 0.0))
    ch.add('hangL', swung('L', 2.0 - 14.0 * cos(a), 6.0))
    ch.add('hangR', swung('R', 2.0 + 14.0 * cos(a), 6.0))


run = gaitkit.gait('run', 48, 2.2, {'L': gaitkit.Foot(0.0, 0.46, lift=0.1, strike=10, push=20, flat=0.12, rise=0.56, yaw=-4),
                                    'R': gaitkit.Foot(0.5, 0.46, lift=0.1, strike=10, push=20, flat=0.12, rise=0.56, yaw=-4)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.006 * sin(a), -0.006 + 0.004 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 4.0, 0.0))
    ch.add('neck', (0.0, 5.0, 0.0))
    ch.add('head', (0.0, 9.0, 0.0))
    ch.add('hangL', swung('L', -4.0 * cos(a), 4.0))
    ch.add('hangR', swung('R', 4.0 * cos(a), 4.0))


turn = gaitkit.turn('turn', 50, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05)

# struck, he gives a little and no more: no flinch of the face
hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.0, -0.03), spine=(-2, 0, 0), chest=(-5, 0, 0), head=(-4, 0, 0), hangL=(0.03, 0.03, -0.02), hangR=(-0.03, 0.03, -0.02))
hurt_back = gaitkit.flinch('hurt_back', 22, 4, hips=(0.0, 0.0, 0.03), spine=(3, 0, 0), chest=(5, 0, 0), head=(3, 0, 0), hangL=(0.03, 0.02, 0.03), hangR=(-0.03, 0.02, 0.03))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.02, 0.0, 0.0), hips_rot=(0, -2, 2), chest=(0, -5, 4), head=(0, -5, 3), hangL=(0.05, 0.03, 0.0), hangR=(-0.03, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 4, hips=(0.02, 0.0, 0.0), hips_rot=(0, 2, -2), chest=(0, 5, -4), head=(0, 5, -3), hangL=(0.03, 0.02, 0.0), hangR=(-0.05, 0.03, 0.0))


def pointing(mod, sk, b, rest, at):
    """His right arm raised straight out at `at`, the forefinger leading, the other fingers closed."""
    keys = dict(rest, curlR=(0.0,), thumbR=(30.0,), wristR=(-4.0, 0.0, 0.0), elbowR=(-0.6, -0.2, -0.8), f2R=(70.0, 0.0, 0.0))
    return place(mod, sk, keys, 'R', 'palmR', at)


def phase(sk, mod):
    """His phase's change, laid over whatever plays: he points, as he "merely pointed to a book of prodigious size", and holds it, and
    lowers the arm. Nothing else of him moves."""
    b = mod.base(sk, hang=False)
    c = Clip('phase', 96, base=b)
    rest = dict(held(b), f2R=(0.0, 0.0, 0.0))
    c.key(0, **rest)
    c.key(12, ease='smooth', **pointing(mod, sk, b, rest, [-0.36, 1.3, 0.36]))
    point = pointing(mod, sk, b, rest, [-0.22, 1.42, 0.68])
    c.key(24, ease='out', **point)
    c.key(70, ease='smooth', **point)
    c.key(84, ease='smooth', **dict(rest, handR=b['handR'] + [0.0, 0.06, 0.06]))
    c.key(96, ease='smooth', **rest)
    return c.layer(reachable(mod, sk))


def blackman_regard(sk, mod):
    """He stands still and looks: the head turned full on the investigator and held over the gaze's frames, nothing in the face moving."""
    m = GAME['moves']['blackman_regard']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk)
    c = Clip('blackman_regard', f, base=b)
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.key(s0 - 16, ease='smooth', head=(-3, 0, 0), neck=(2, 0, 0), chest=(1, 0, 0))
    c.key(s1 + 10, ease='smooth', head=(-3, 0, 0), neck=(2, 0, 0), chest=(1, 0, 0))
    c.key(f, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=s0 - 2)
    return c


def blackman_door(sk, mod):
    """He is simply there: still before he goes (the teleport's frame), and still where he stands after it, waiting."""
    m = GAME['moves']['blackman_door']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk)
    c = Clip('blackman_door', f, base=b)
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(at, ease='smooth', head=(-2, 0, 0), neck=(1, 0, 0))
    c.key(f, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, at)
        c.plant(a, at + 1, f)
    c.mark(cry=at + 1)
    return c


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = b['hangL'], b['hangR']
    c = Clip('stagger', f, base=b)
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), hangL=hl, hangR=hr)
    c.key(0, **rest)
    c.key(6, ease='out', hips=(0.0, 0.0, -0.08), hips_rot=(-5, 2, 1), spine=(-4, 0, 0), chest=(-8, 3, -2), neck=(-3, 0, 0), head=(-6, 3, -2),
          hangL=hl + [0.09, 0.16, 0.06], hangR=hr + [-0.09, 0.18, 0.06])
    c.key(14, ease='smooth', hips=(0.0, 0.0, -0.08), hips_rot=(-4, 3, 1), spine=(-3, 0, 0), chest=(-6, 4, -2), neck=(-2, 1, 0), head=(-4, 4, -2),
          hangL=hl + [0.08, 0.12, 0.05], hangR=hr + [-0.08, 0.12, 0.05])
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def death(sk, mod):
    """He is not wounded: he stands, and the head bows a little and the arms hang, as the dead black of him goes into the dark (the
    death's treatment, data/bossDeathsWaking.ts)."""
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    c = Clip('death', f, base=b)
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), chest=(0, 0, 0))
    c.key(30, ease='smooth', head=(6, 0, 0), neck=(4, 0, 0), chest=(1, 0, 0))
    c.key(f, ease='hold', head=(6, 0, 0), neck=(4, 0, 0), chest=(1, 0, 0))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import black_man_blows as blows
    more = [stagger(sk, mod), death(sk, mod), blackman_regard(sk, mod), blackman_door(sk, mod)]
    more += [make(sk, mod) for make in blows.blows()]
    import black_man_arrive
    return carried + more + [phase(sk, mod), black_man_arrive.arrive(sk, mod)]
