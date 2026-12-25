"""
What the Exham troglodyte does from afar (docs/CREATURE_MODELS.md §8; data/foeMovesLesser.ts), both from its tale. The gibber: it sits
back on its haunches, its hands still on the ground, growls low in its throat with its head sunk, then lifts its face and gibbers,
the jaw working and the head jerking, the speech its kind has lost (Delapore's "Ungl . . . nngl . . . rrrlh . . . chchch"), and sinks
onto all fours again. The skull: crouched, its right hand gropes on the ground at its right for a gnawed skull of the bone-heaps ("All
the bones were gnawed") and wrenches it loose, draws it back low beside its hip, and flings it underhand up and out, the left hand on
the ground; the right palm is at the point the simulation looses the bolt from, on that frame (check.py, LOOSES).
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from biped_blow import place, reachable
from keykit import Clip

from exham_troglodyte_clips import GAME
from exham_troglodyte_gait import carried

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


def trog_gibber(sk, mod):
    m = GAME['moves']['trog_gibber']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = mod.base(sk)
    c = Clip('trog_gibber', f, base=b)
    c.key(0, **ZERO)
    sat = dict(hips=(0.0, -0.13, -0.06), hips_rot=(-7, 0, 0), spine=(-3, 0, 0), chest=(-2, 0, 0))
    c.key(14, ease='smooth', **sat, neck=(10, 0, 0), head=(14, -6, 0), jaw=(4, 0, 0))  # back on its haunches, its head sunk: it growls
    c.key(30, ease='smooth', **sat, neck=(12, 4, 0), head=(16, 4, 2), jaw=(8, 0, 0))
    c.key(s0 - 4, ease='smooth', **dict(sat, hips_rot=(-9, 0, 0)), neck=(-8, 0, 0), head=(-26, 0, 0), jaw=(16, 0, 0))  # the face lifted
    c.key(s1 + 6, ease='smooth', **dict(sat, hips_rot=(-9, 2, 0)), neck=(-6, 4, 0), head=(-22, 8, 4), jaw=(14, 0, 0))
    c.key(s1 + 18, ease='smooth', **dict(sat, hips_rot=(-4, 0, 0)), neck=(2, 0, 0), head=(4, 0, 0), jaw=(6, 0, 0))
    c.key(f, ease='smooth', **ZERO)

    def gibber(fr, ch):
        if s0 - 6 <= fr <= s1 + 4:  # the jaw working out of time, the head jerking with each sound
            t = (fr - s0 + 6) / (s1 - s0 + 10)
            env = sin(np.pi * t) ** 0.6
            ch.add('jaw', (env * (12 * max(0.0, sin(tau * 3.1 * t)) + 8 * max(0.0, sin(tau * 5.3 * t + 1.0))), 0.0, env * 3 * sin(tau * 4.0 * t)))
            ch.add('head', (env * 5 * sin(tau * 4.6 * t + 0.4), env * 6 * sin(tau * 2.2 * t), env * 4 * sin(tau * 3.4 * t + 2.0)))
        if 10 <= fr <= s0 - 6:  # the growl: a tremor in the throat
            ch.add('neck', (0.0, 0.0, 1.2 * sin(tau * fr / 5)))
    c.layer(gibber)
    carried(c, mod, sk, (0, 1), 0.0, {'handL': (0, 0), 'handR': (0, 0)}, lift=0.0)  # (its hands kept on the ground)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=[12, s0 - 2])
    return c.layer(reachable(mod, sk))


def trog_skull(sk, mod):
    m = GAME['moves']['trog_skull']
    f, loose = m['frames'], m['volley']['frame']
    b = mod.base(sk)
    c = Clip('trog_skull', f, base=b)
    home = np.asarray(b['handR'], float)
    rest = dict(ZERO, handR=home, wristR=b['wristR'], curlR=b['curlR'], elbowR=b['elbowR'])
    c.key(0, **rest)
    grope = dict(hips=(-0.04, -0.08, -0.02), hips_rot=(4, -4, 2), spine=(2, -2, 0), chest=(4, -4, 2), neck=(-4, -4, 0), head=(0, -10, -4), jaw=(8, 0, 0),
                 wristR=(10, 0, 0), elbowR=(-0.6, 0.2, -0.8))
    c.key(8, ease='smooth', **grope, handR=np.array([-0.52, 0.16, 0.48]), curlR=(30,))  # (out beside its long head, 2026-12-09)
    for i, fr in enumerate(range(14, 27, 3)):  # it wrenches the skull loose
        c.key(fr, ease='smooth', **dict(grope, hips_rot=(4, -4 + 2 * (-1) ** i, 2)), handR=np.array([-0.53 + 0.02 * (-1) ** i, 0.12 + 0.02 * (i % 2), 0.47]),
              curlR=(62,))
    drawn = dict(hips=(0.0, -0.11, -0.06), hips_rot=(2, -14, 0), spine=(0, -8, 0), chest=(0, -16, 0), neck=(4, 10, 0), head=(4, 16, 0), jaw=(10, 0, 0),
                 wristR=(30, 0, 0), elbowR=(-0.8, 0.0, -0.5), curlR=(62,))
    c.key(36, ease='smooth', **drawn, handR=np.array([-0.76, 0.55, -0.16]))  # drawn back out beside its hip (clear of its flank)
    flung = dict(hips=(0.0, -0.09, 0.06), hips_rot=(-7, 6, 0), spine=(-4, 4, 0), chest=(-6, 10, 0), neck=(18, 6, 0), head=(-4, 6, 0), jaw=(30, 0, 0),
                 wristR=(-10, 0, 0), elbowR=(-0.8, -0.3, -0.4), handR=np.array([-0.2, 0.6, 0.4]))  # (the head ducked and turned from the arm)
    c.key(loose - 6, ease='smooth', handR=np.array([-0.78, 0.56, 0.24]), elbowR=(-0.8, -0.1, -0.5))  # (swung round wide of its shoulder)
    wound = place(mod, sk, dict(flung, hips_rot=(-8, 0, 0), chest=(-2, 2, 0), curlR=(62,)), 'R', 'palmR', [-0.32, 0.46, 0.84], rounds=4)
    c.key(loose - 4, ease='in', **wound)  # (before its face, not across it: 2026-12-09, the head carried higher)
    c.key(loose, ease='linear', **place(mod, sk, dict(flung, curlR=(40,)), 'R', 'palmR', [0.0, GAME['aim'], GAME['radius'] + 0.3], rounds=6))  # let go
    c.key(loose + 5, ease='out', **place(mod, sk, dict(flung, hips_rot=(-9, 8, 0), curlR=(14,)), 'R', 'palmR', [-0.1, 1.05, 0.7], rounds=4))
    c.key(loose + 12, ease='smooth', **dict(flung, hips_rot=(-6, 4, 0), curlR=(30,), handR=np.array([-0.56, 0.6, 0.56])))  # (down its own side, before its face)
    c.key(loose + 20, ease='smooth', **dict(ZERO, hips=(0.0, -0.03, 0.02), chest=(4, 4, 0), jaw=(12, 0, 0), handR=home + [0.0, 0.1, 0.04], wristR=(20, 0, 0),
                                            curlR=(70,), elbowR=b['elbowR']))
    c.key(loose + 28, ease='smooth', **rest)
    c.key(f, ease='smooth', **rest)
    carried(c, mod, sk, (0, 1), 0.0, {'handL': (0, 0), 'handR': (4, loose + 28)}, lift=0.0)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(loose=loose, cry=[16, loose - 2])
    return c.layer(reachable(mod, sk))


def made():
    return (trog_gibber, trog_skull)
