"""
Wilbur Whateley's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json), each made twice: as he is in his first phase (the coat buttoned tight, the book in his left hand) and in his second
(`<clip>@1`: the coat flung wide, the book tucked under his arm, the feelers and the trunk hanging out and stirring). The tale gives how he
goes: "The bent, goatish giant"; "stooping at each doorway"; "Whateley's gorilla-like lope"; "he muttered in his heavy bass voice". So
he waits bent and heavy, breathing slow, his long arms hanging before him; he walks a slow, rolling, heavy-footed stride, the shoulders
swinging over each foot and the long arms after them; he runs in a long, low, loping bound, the trunk thrown forward over his bent legs.
Two clips the game lays over whatever plays (render/models/modelPlayer.ts): `speak`, his thick lips moving to his lines, and `phase`, in
wilbur_whateley_fall.py. His blows are wilbur_whateley_blows.py; his stagger, his fall and his coming wilbur_whateley_fall.py. Every pose
and timing beyond the tale's words is invented, fitting (the sheet lists it).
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

import wilbur_whateley_feelers as feelers
from wilbur_whateley_poses import staged, stir

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['wilbur_whateley']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def swung(s, forward, out=0.0):
    import wilbur_whateley as made
    return biped.swung(made, s, forward, out)


def idle(sk, mod):
    """Bent and heavy, a slow deep breath heaving his chest, the weight eased from one foot to the other, the head turned slowly and
    held, the long fingers closing and opening; in his second phase the feelers stir and the trunk sways behind him."""
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))

    def life(f, ch):
        u = f / n
        ch.add('chest', (1.6 * sin(tau * u * 3.0) + 0.8 * wander(u, 2, seed=1.1), 0.0, 0.0))  # (a deep breath, three a loop)
        ch.add('hips', (0.014 * sin(tau * u), -0.006 * cos(tau * u * 2.0), 0.0))
        ch.add('hips_rot', (0.0, 0.0, -2.0 * sin(tau * u)))
        ch.add('curlL', (8.0 * max(0.0, sin(tau * u * 2.0)) ** 2,))
        ch.add('curlR', (8.0 * max(0.0, sin(tau * u * 2.0 + 1.7)) ** 2,))
        ch.add('feel', (0.02 * sin(tau * u), 0.0, 0.0))
        ch.add('tail', (0.03 * sin(tau * u + 1.0), 0.0, 0.0))
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(70, ease='smooth', head=(2, 10, 2), neck=(0, 5, 0))
    c.key(150, ease='smooth', head=(2, 10, 2), neck=(0, 5, 0))
    c.key(200, ease='smooth', head=(-1, -7, -2), neck=(0, -4, 0))
    c.key(260, ease='smooth', head=(-1, -7, -2), neck=(0, -4, 0))
    c.key(n, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    c.layer(life)
    c.layer(stir(n))
    for a in FEET:
        c.plant(a, 0, n)
    return c


def cos2(a):
    return cos(2 * a)


def _walk(u, ch, swing):
    """The heavy rolling stride: the hips dropping onto each foot, the shoulders swung over it, the long arms swinging after them."""
    a = tau * u
    ch.add('hips', (0.03 * sin(a - 0.4), -0.02 + 0.012 * cos2(a), 0.0))
    ch.add('hips_rot', (2.0, -6.0 * sin(a + pi / 2), 5.0 * sin(a - 0.4)))
    ch.add('spine', (0.0, 3.0 * sin(a + pi / 2), -2.5 * sin(a - 0.4)))
    ch.add('chest', (1.0 * cos2(a), 5.0 * sin(a + pi / 2), -3.0 * sin(a - 0.4)))
    ch.add('head', (0.0, -4.0 * sin(a + pi / 2), 2.0 * sin(a - 0.4)))
    ch.add('hangL', swung('L', -12.0 * sin(a + pi / 2), 7.0))
    ch.add('hangR', swung('R', 12.0 * sin(a + pi / 2), 7.0))  # (swung out past his knees)
    ch.add('feel', (0.04 + 0.02 * cos2(a), 0.0, 0.0))  # (the feelers carried a little forward as he goes, swinging after his hips)
    ch.add('tail', (0.03, 0.0, 0.0))
    for k, name in enumerate(feelers.NAMES):
        ch.add('rope_' + name, (0.04 * sin(a + pi / 2 - 0.4 - 0.08 * k), 0.015 * cos2(a), 0.0))


walk = gaitkit.gait('walk', 72, 1.5, {'L': gaitkit.Foot(0.0, 0.62, lift=0.11, strike=10, push=22, flat=0.16, rise=0.6, yaw=-4),
                                      'R': gaitkit.Foot(0.5, 0.62, lift=0.11, strike=10, push=22, flat=0.16, rise=0.6, yaw=-4)},
                    _walk)


def _run(u, ch, swing):
    """The gorilla-like lope: thrown forward over his bent legs, the long arms swung low and wide, the head thrust forward."""
    a = tau * u
    ch.add('hips', (0.02 * sin(a - 0.4), -0.09 + 0.04 * cos2(a - 0.6), 0.04))
    ch.add('hips_rot', (12.0, -7.0 * sin(a + pi / 2), 3.0 * sin(a - 0.4)))
    ch.add('spine', (6.0, 4.0 * sin(a + pi / 2), 0.0))
    ch.add('chest', (6.0 + 2.0 * cos2(a), 5.0 * sin(a + pi / 2), 0.0))
    ch.add('neck', (-10.0, 0.0, 0.0))
    ch.add('head', (-12.0, -3.0 * sin(a + pi / 2), 0.0))
    ch.add('hangL', swung('L', 4.0 - 26.0 * sin(a + pi / 2), 14.0))
    ch.add('hangR', swung('R', 4.0 + 26.0 * sin(a + pi / 2), 14.0))
    ch.add('curlL', (12.0,))
    ch.add('curlR', (12.0,))
    ch.add('feel', (0.16 + 0.04 * cos2(a), 0.0, 0.1))  # (the feelers streamed back under him, the trunk out behind)
    ch.add('tail', (0.2, 0.0, 0.12))
    for k, name in enumerate(feelers.NAMES):
        ch.add('rope_' + name, (0.03 * sin(a * 2 + 0.3 * k), 0.04 * sin(a * 2 + 0.3 * k + 1.0), 0.0))


run = gaitkit.gait('run', 40, 2.6, {'L': gaitkit.Foot(0.0, 0.42, lift=0.14, strike=12, push=30, flat=0.12, rise=0.55, yaw=-3),
                                    'R': gaitkit.Foot(0.5, 0.42, lift=0.14, strike=12, push=30, flat=0.12, rise=0.55, yaw=-3)},
                   _run)


def _turn(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a), 0.0, 0.0))
    ch.add('chest', (0.0, 5.0, 0.0))
    ch.add('neck', (0.0, 7.0, 0.0))
    ch.add('head', (-2.0, 12.0, 0.0))  # the dark eyes go round first, the heavy body after them
    ch.add('hangL', swung('L', 4.0 - 6.0 * sin(a), 5.0))
    ch.add('hangR', swung('R', 4.0 + 6.0 * sin(a), 5.0))
    for name in feelers.NAMES:  # (the feelers swung a little behind the turn)
        ch.add('rope_' + name, (-0.06, 0.0, 0.0))


turn = gaitkit.turn('turn', 48, 0.7, {'L': 0.0, 'R': 0.5}, _turn, lift=0.07)

# struck, he is jarred, the head snapping, the long arms flung, and he gathers himself (in his second phase the feelers jerk with him)
hurt_front = gaitkit.flinch('hurt_front', 26, 5, hips=(0.0, 0.0, -0.06), spine=(-5, 0, 0), chest=(-9, 0, 3), neck=(-5, 0, 0), head=(-11, 5, -6), jaw=(9, 0, 0),
                            hangL=(0.07, 0.1, -0.06), hangR=(-0.06, 0.09, -0.07), feel=(-0.12, 0.04, 0.06))
hurt_back = gaitkit.flinch('hurt_back', 26, 5, hips=(0.0, -0.01, 0.06), spine=(7, 0, 0), chest=(9, 0, -3), neck=(5, 0, 0), head=(8, -4, 5), jaw=(6, 0, 0),
                           hangL=(0.03, 0.06, 0.09), hangR=(-0.03, 0.06, 0.09), feel=(0.1, 0.0, 0.04), tail=(-0.1, 0.0, 0.08))
hurt_left = gaitkit.flinch('hurt_left', 26, 5, hips=(-0.05, -0.01, 0.0), hips_rot=(0, -5, 5), chest=(2, -10, 8), neck=(0, -5, 5), head=(3, -10, 10), jaw=(8, 0, 0),
                           hangL=(0.09, 0.08, 0.0), hangR=(-0.02, 0.03, 0.02), feel=(0.0, 0.08, 0.04))
hurt_right = gaitkit.flinch('hurt_right', 26, 5, hips=(0.05, -0.01, 0.0), hips_rot=(0, 5, -5), chest=(2, 10, -8), neck=(0, 5, -5), head=(3, 10, -10), jaw=(8, 0, 0),
                            hangL=(0.02, 0.03, 0.02), hangR=(-0.09, 0.08, 0.0), feel=(0.0, 0.08, 0.04))


def speak(sk, mod):
    """His thick lips moving to his lines (a loop laid over whatever plays while he speaks): the jaw heavy and slow, the head nodding
    a little with the words, as one who mutters in a heavy bass voice."""
    n = 64
    c = Clip('speak', n, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / n
        open_ = max(0.0, sin(tau * k * 4.0)) ** 0.8 * (0.6 + 0.4 * max(0.0, sin(tau * k * 2.0 + 0.5)))
        ch['jaw'] = (3.0 + 9.0 * open_, 0.0, 0.0)
        ch.add('head', (2.0 * open_, 2.0 * sin(tau * k), 2.0 * sin(tau * k + 0.4)))
        ch.add('neck', (0.0, 1.5 * sin(tau * k - 0.5), 0.0))
    c.layer(mouth)
    return c


def evade(sk, mod):
    """His step aside (the game carries him 3.2 m over its first 14 frames, whichever way he goes): one long, low, loping bound, both
    feet off the ground from its second frame to the frame the carry ends, so nothing slides; he lands crouched and rises."""
    from biped_blow import place
    from wilbur_whateley_poses import rest
    m = GAME['moves']['evade']
    f, (m0, m1) = m['frames'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('evade', f, base=b)
    r = rest(b)
    up = lambda k, dy, dz=0.0: np.asarray(r[k], float) + [0.0, dy, dz]
    c.key(0, **r)
    spring = dict(r, hips=(0.0, 0.03, 0.0), hips_rot=(10, 0, 0), chest=(6, 0, 0), footL=up('footL', 0.05), footR=up('footR', 0.05))
    c.key(m0 + 2, ease='out', **spring)  # (the push off: his feet already leaving the ground)
    flown = dict(r, hips=(0.0, 0.2, 0.0), hips_rot=(14, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(-6, 0, 0), head=(-8, 0, 0), jaw=(6, 0, 0),
                 footL=up('footL', 0.34, 0.12), footR=up('footR', 0.3, -0.1), kneeL=(0.3, 0, 1), kneeR=(-0.3, 0, 1), feel=(-0.2, 0.1, 0.15), tail=(-0.1, 0.0, 0.2))
    flown = place(mod, sk, flown, 'L', 'palmL', [0.95, 1.75, 0.3])
    flown = place(mod, sk, flown, 'R', 'palmR', [-0.95, 1.75, 0.3])  # aloft, the long arms out, the knees drawn up
    c.key((m0 + m1) // 2, ease='smooth', **flown)
    c.key(m1 - 1, ease='smooth', **dict(flown, hips=(0.0, 0.03, 0.0), footL=up('footL', 0.02), footR=up('footR', 0.02)))
    landed = dict(r, hips=(0.0, -0.14, 0.0), hips_rot=(12, 0, 0), chest=(8, 0, 0), head=(4, 0, 0), curlL=(40.0,), curlR=(40.0,), feel=(0.08, 0.0, -0.05))
    landed = place(mod, sk, landed, 'L', 'palmL', [0.7, 1.1, 0.5])
    landed = place(mod, sk, landed, 'R', 'palmR', [-0.7, 1.1, 0.5])  # down where the carry ends, crouched, the long hands low
    c.key(m1, ease='linear', **landed)
    c.key(m1 + 6, ease='smooth', **dict(landed, hips=(0.0, -0.06, 0.0)))
    c.key(f, ease='smooth', **r)
    c.layer(stir(f, 0.9, loop=False, f0=0, f1=f, phase=9.0))
    for a in FEET:
        c.plant(a, 0, 0)
        c.plant(a, m1, f)
    return c


CARRIED = (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, evade)


def clips(sk, mod):
    import wilbur_whateley_blows as blows
    import wilbur_whateley_fall as fall
    from biped_blow import reachable
    first = [make(sk, mod) for make in CARRIED]
    second = [staged(make)(sk, mod) for make in CARRIED]
    for c in second[4:8]:  # (a flinch in his second phase: the feelers stir through it)
        c.layer(stir(c.frames, 0.6, loop=False, f0=0, f1=c.frames, phase=3.0))
    more = [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made())]
    return first + second + more + [speak(sk, mod)]
