"""
The Yekubian beaten back, and its end (docs/creature_models/yekubian.md, Phase 18a). Staggered, its raised half is a hose with a kink in it: it
folds where it was struck and sinks into itself, lolling to one side and the other, the box all but out of its hands, before a swelling runs
up it and stands it up again. Killed, "it rears once to its full length and falls along it": drawn together, then up on its bend as high as it
goes with every spike out and its arms flung wide, the box tumbling out of them; it hangs there, and comes down ahead of itself beside the box;
the last pairs of legs walk on a step or two under a body that does not go; then it is let out like a bladder, and one thing after
another on it goes slack. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import yekubian_gait as gait
import yekubian_life as life
import yekubian_rig as rig_
from keykit import Clip
from yekubian_life import MOVES, bump, held, rung, smooth
from yekubian_rig import CILS, HIND, LEGS, SPIKES, UP
from yekubian_ways import aimed, closed, path, posed, poses, trailed

NONE = [(0, 0, 0)] * 6


def stagger(sk, mod):
    n = 34
    c = Clip('stagger', n, base=life.rest())
    up = poses(UP, (0, NONE), (4, [(-7, 3, 2), (-13, 5, 4), (-17, 5, 6), (3, 2, 3), (20, -4, -2), (21, -9, -8)], 'out'),
               (13, [(14, 2, 5), (10, 4, 9), (-24, 6, 10), (-21, 3, 5), (13, -5, 4), (22, -8, 6)]), (21, [(12, -3, -6), (7, -4, -9), (-18, -6, -7), (-14, -4, -5), (8, 6, -3), (13, 9, -6)]),
               (28, [(1, -1, -2), (-2, -1, -1), (-5, 0, 0), (-1, 1, 1), (3, 1, 1), (4, 0, 2)]), (33, NONE))
    hands = {'R': path((0, (0, 0, 0)), (6, (-0.22, 0.17, -0.12), 'out'), (13, (-0.10, 0.10, -0.20)), (18, (-0.20, -0.06, -0.02)), (24, (-0.03, 0.05, -0.08)), (n, (0, 0, 0))),
             'L': path((0, (0, 0, 0)), (8, (0.15, 0.24, -0.06), 'out'), (15, (0.24, 0.04, -0.10)), (22, (0.08, 0.12, -0.10)), (28, (0.05, -0.02, 0.02)), (n, (0, 0, 0)))}

    def goes(f, ch):
        posed(ch, f, UP, up, 0.35)
        out = 1.0 - smooth(n - 8, n, f)
        ch.add('level', (-0.45 * held(f, 0, 3, 16, 30),))
        ch.add('look', path((0, (0, 0, 0)), (5, (-14, 8, 16), 'out'), (13, (16, -6, 22)), (21, (10, 9, -20)), (29, (-3, -2, 5)), (n, (0, 0, 0)))(f))
        trailed(ch, f, path((0, (0, 0, 0)), (5, (3, 9, 2), 'out'), (12, (-2, -9, -1)), (18, (1, 6, 1)), (24.5, (0, 0, 0))))
        ch.add('root', path((0, (0, 0, 0)), (5, (0.02, 0.01, -0.085), 'out'), (13, (0.045, -0.055, -0.045)), (21, (-0.040, -0.050, 0.010)), (28, (-0.01, -0.01, 0.01)), (n, (0, 0, 0)))(f))
        for s, way in hands.items():
            ch.add('wrist' + s, way(f))
            late = 1.5 if s == 'L' else 0.0
            ch.add('flex' + s, ((-26.0 * held(f - late, 0, 5, 9, 17) + 24.0 * bump(f - late, 9, 29)) * out,))
            ch.add('turn' + s, ((-24.0 * held(f - late, 0, 6, 11, 19) + 18.0 * bump(f - late, 12, 30)) * out,))
            closed(ch, s, (-14.0 * held(f - late, 0, 4, 8, 15) + 34.0 * bump(f - late, 9, 30)) * out)
        ch.add('box', path((0, (0, 0, 0)), (6, (0.02, 0.05, -0.04), 'out'), (14, (0.05, -0.10, 0.02)), (20, (-0.03, -0.05, 0.02)), (n - 1, (0, 0, 0)))(f))
        ch.add('box_rot', path((0, (0, 0, 0)), (6, (-22, 10, 12), 'out'), (14, (26, -8, -27)), (21, (4, 12, 14)), (28, (-4, -3, -3)), (n - 1, (0, 0, 0)))(f))
        for i, s in enumerate(LEGS):  # (they give, and catch it a foot off where they were)
            a = 3.0 + 1.7 * ((5 * i) % 7)
            e = bump(f, a, a + 11.0)
            ch.add('foot' + s, (rig_.sign(s) * 0.055 * e, 0.085 * e, 0.055 * e * (1 if i % 3 else -1)))
            ch.add('knee' + s, (0.0, 0.20 * e, 0.0))
        for i, name in enumerate(life.LINE):  # (what stands it up again)
            life.swell(ch, name, 0.16 * bump(f - 0.75 * i, 11, 23) - 0.05 * held(f, 2, 8, 12, 22))
        life.mouth(ch, float(path((0, 0.0), (4, -0.7, 'out'), (11, 0.9), (20, 0.5), (32, 0.0))(f)[0]))
        ch.add('flat', (0.55 * held(f, 0, 3, 5, 12),))
        for k in range(SPIKES):  # (limp, they hang whichever way the neck does)
            limp = held(f - 0.5 * (k % 5), 4, 12, 18, 31)
            ch.add(f'spk{k}', (13.0 * limp * sin(0.9 * k + 0.25 * f), 9.0 * limp * sin(0.35 * f + k)))
            ch.add(f'spt{k}', (26.0 * limp, 0.0))
        life.shiver(ch, f, 1.0, 16.0, out)
        for i in range(life.COMBS):
            ch.add(f'morph_comb{i}', (0.50 * held(f - 1.5 * i, 1, 8, 16, 26),))
        ch.add('fan_open', (-0.5 * held(f, 3, 12, 18, 31),))
    c.layer(goes)
    c.layer(life.alive(n, 1.0, 0.2, beat=17.0))
    return c


STOOD = ((-22, 3, 1), (-8, 3, 1), (0, 1, 2), (4, -2, 1), (3, -4, 0), (-4, -5, -2))  # up on its bend, as tall as it is long
LYING = ((38, -9, 5), (19, -11, 4), (15, -8, 3), (9, 3, 6), (-2, 12, 8), (-20, 15, 8))  # and down ahead of itself, bent a little to its right and back
SPRAWL = {'R': (-1.06, 0.075, 0.60), 'L': (0.33, 0.085, 0.93), 'R2': (-0.92, 0.070, 0.10), 'L2': (0.41, 0.080, 0.29)}  # where its hands come to lie
CURLED = {'L0': (-0.05, 0.05, 0.10), 'R0': (0.10, 0.10, 0.05), 'L1': (-0.13, 0.13, 0.02), 'R1': (0.02, 0.02, 0.09), 'L2': (0.03, 0.0, -0.07), 'R2': (0.13, 0.11, -0.03),
          'L3': (-0.15, 0.11, -0.05), 'R3': (0.05, 0.04, -0.09), 'L4': (-0.06, 0.03, 0.08), 'R4': (0.08, 0.09, 0.04), 'L5': (-0.12, 0.10, 0.04), 'R5': (0.02, 0.0, -0.10)}  # each dead leg drawn in its own way


def death(sk, mod):
    n = MOVES['death']['frames'] if 'death' in MOVES else 80
    c = Clip('death', n, base=life.rest())
    poser, r = mod.poser(sk), life.rest()
    up = poses(UP, (0, NONE), (5, [(9, -2, 0), (12, -3, -1), (4, -3, -2), (-10, 2, 1), (-14, 5, 3), (-6, 5, 3)], 'out'), (20, STOOD), (28, [(a - 1, b, 2 * c_) for a, b, c_ in STOOD]),
               (52, LYING, 'in'), (n, LYING))
    disc = path((0, (0, 0, 0)), (5, (16, -4, -5), 'out'), (18, (-34, 6, 8)), (29, (-30, -7, -6)), (42, (4, -6, 6)), (52, (40, -10, 14), 'in'), (62, (34, -14, 30)), (n, (33, -14, 32)))
    root = path((0, (0, 0, 0)), (5, (0, -0.045, -0.03), 'out'), (20, (0, 0.085, -0.075)), (29, (0, 0.080, -0.060)), (42, (-0.01, -0.02, 0.03), 'in'), (52, (-0.02, -0.165, 0.08), 'in'), (n, (-0.02, -0.170, 0.08)))
    drop = path((13, (0.03, 1.09, 0.36)), (20, (0.09, 1.04, 0.47), 'linear'), (39, (0.54, 0.185, 0.60), 'in'), (43, (0.60, 0.225, 0.60), 'out'), (47, (0.65, 0.182, 0.60), 'in'), (n, (0.65, 0.182, 0.60)))
    tumbles = path((13, (-10, 6, 0)), (39, (-106, 22, 9), 'in'), (43, (-84, 27, -3), 'out'), (47, (-90, 30, 0), 'in'), (n, (-90, 30, 0)))
    flung = {'R': path((0, r['wristR']), (6, (-0.32, 0.98, 0.50), 'out'), (16, (-0.62, 1.60, 0.00), 'cr'), (28, (-0.70, 1.50, -0.02), 'cr'), (40, (-0.66, 1.02, 0.42), 'cr'), (51, SPRAWL['R'], 'in'), (n, SPRAWL['R'])),
             'L': path((0, r['wristL']), (6, (0.30, 0.92, 0.50), 'out'), (18, (0.58, 1.66, -0.04), 'cr'), (30, (0.70, 1.42, -0.10), 'cr'), (42, (0.60, 0.92, 0.55), 'cr'), (53, SPRAWL['L'], 'in'), (n, SPRAWL['L'])),
             'R2': path((9, (-0.26, 0.80, 0.42)), (19, (-0.56, 1.22, 0.10), 'cr'), (30, (-0.60, 1.02, 0.04), 'cr'), (52, SPRAWL['R2'], 'in'), (n, SPRAWL['R2'])),
             'L2': path((9, (0.26, 0.80, 0.42)), (22, (0.58, 1.14, 0.06), 'cr'), (32, (0.57, 0.96, 0.02), 'cr'), (54, SPRAWL['L2'], 'in'), (n, SPRAWL['L2']))}
    share = {'R': path((0, 0.0), (6, 1.0)), 'L': path((0, 0.0), (7, 1.0)), 'R2': path((12, 0.0), (17, 1.0)), 'L2': path((13, 0.0), (18, 1.0))}

    def goes(f, ch):
        posed(ch, f, UP, up)
        fell = smooth(38, 52, f)
        ch.add('look', disc(f))
        ch.add('level', path((0, 0.0), (18, 0.25), (34, 0.10), (52, -0.05), (n, -0.10))(f))
        ch.add('root', root(f))
        ch.add('root_rot', path((28, (0, 0, 0)), (52, (0, -3, -7), 'in'), (64, (0, -3, -11)), (n, (0, -3, -11)))(f))
        for name, back, lies in zip(HIND, (-8, -6, 5, 6, 3, 0, 0), ((2, 6, -1), (2, 7, 0), (0, 3, 1), (-1, -7, 2), (-1, -12, 3), (-1, -11, 3), (0, -4, 4))):
            ch.add(name, np.array([back * held(f, 6, 20, 29, 46), 0.0, 0.0]) + np.asarray(lies, float) * smooth(36, 64, f))
        # the box let go, and down before it is
        ch.add('grip', (-smooth(11, 16, f),))
        ch.add('lost', (smooth(12, 17, f),))
        ch['fell'], ch['fell_rot'] = drop(f), tumbles(f)
        for s, way in flung.items():
            o = rig_.sign(s)
            aimed(ch, f, poser, s, way, share[s])
            ch.add('elbow' + s, np.array([o * 0.30, 0.55, -0.30]) * held(f, 6, 18, 98, 99))
            wide, limp = held(f, 4, 14, 30, 44), smooth(46, 66, f)
            ch.add('flex' + s, (-26.0 * wide + (30.0 if s in ('R', 'L2') else 12.0) * limp,))
            ch.add('dig' + s, (-15.0 * wide + 4.0 * wide * sin(tau * f / 4.7) + (46.0 if s in ('L', 'R2') else 30.0) * limp,))
            ch.add('thumb' + s, (-10.0 * wide + (30.0 if s in ('L', 'R2') else 18.0) * limp,))
            ch.add('turn' + s, ({'R': -35.0, 'L': 20.0, 'R2': -20.0, 'L2': 40.0}[s] * smooth(36, 54, f),))
        for i, s in enumerate(LEGS):
            k = int(s[1:])
            o = rig_.sign(s)
            if k < 2:  # (up off the ground with the bend, clawing at nothing)
                t = held(f - 1.2 * (o < 0), 8, 17, 30, 44)
                ch.add('foot' + s, np.array([-o * 0.05 + 0.03 * o * sin(tau * f / 7.0 + i), 0.17 - 0.03 * k + 0.035 * sin(tau * f / 6.0 + 2 * i), 0.05 + 0.05 * sin(tau * f / 8.0 + i)]) * t)
            else:  # (and the last pairs walking on by themselves, less and less)
                on = held(f, 38, 43, 52, 68) * (0.6 + 0.13 * k)
                along, lift, _ = gait.step(f / 19.0 - 0.17 * (5 - k) - (0.5 if o < 0 else 0.0), 0.55, 0.115, 0.075)
                ch.add('foot' + s, np.array([0.0, lift, along]) * on)
            slack = smooth(52 + 2.1 * ((5 * i) % 12) * 0.6, 66 + 2.1 * ((5 * i) % 12) * 0.6, f)
            ch.add('foot' + s, np.asarray(CURLED[s], float) * slack + np.array([o * 0.05, 0.0, 0.0]) * fell)
            ch.add('knee' + s, np.array([o * 0.5, -0.1, 0.0]) * fell)
        stretch = held(f, 7, 20, 30, 44)
        for i, name in enumerate(life.LINE):
            life.swell(ch, name, 0.12 * bump(f, 0, 11) - 0.075 * stretch + 0.15 * rung(f - 51.0 - 0.6 * abs(i - 10), 15.0, 6.0) - 0.055 * smooth(56, 78, f))
        ch.add('flat', (0.8 * held(f, 0, 4, 7, 14) - 0.45 * held(f, 9, 20, 34, 48),))
        for k in range(SPIKES):
            limp = smooth(50 + 1.5 * ((3 * k) % 9), 62 + 1.5 * ((3 * k) % 9), f)
            ch.add(f'spk{k}', (6.0 * stretch * sin(tau * f / 3.6 + k) + (30.0 + 14.0 * sin(2.3 * k)) * limp, 16.0 * sin(1.7 * k) * limp))
            ch.add(f'spt{k}', (5.0 * stretch * sin(tau * f / 3.6 + k - 1.0) + 34.0 * limp, 0.0))
        for j in range(CILS):
            ch.add(f'cil{j}', (-24.0 * stretch + (34.0 + 12.0 * sin(1.9 * j)) * smooth(54 + (5 * j) % 12, 70 + (5 * j) % 9, f), 14.0 * sin(2.1 * j) * smooth(54, 72, f)))
        life.mouth(ch, float(path((0, 0.0), (5, -0.8, 'out'), (18, 1.0), (32, 0.9), (52, 0.35), (57, 0.8), (n - 4, 0.42))(f)[0]))
        for i in range(life.COMBS):
            ch.add(f'morph_comb{i}', (-life.LIE * held(f - 1.5 * i, 5, 16, 34, 50) + (0.95 - life.LIE) * smooth(50 + 2.5 * i, 64 + 2.5 * i, f),))
        ch.add('fan_open', (0.9 * held(f, 8, 22, 40, 56) + 0.10 * smooth(56, 74, f),))
        ch.add('fan_flap', (float(path((0, 0.0), (20, 16.0), (40, 20.0), (55, -5.0, 'in'), (60, 4.0, 'out'), (66, -4.0), (n, -4.0))(f)[0]),))
        quiet = 1.0 - smooth(66, 78, f)
        life.shiver(ch, f, 51.0, 22.0, quiet)
        life.runs(ch, f, 51.5, tuple(reversed(UP)), [(-7, 2, 0), (-5, 1, 1), (3, 0, 1), (6, -1, 0), (4, 0, 0), (-3, 0, 0)], 0.8, 14.0, 6.0, quiet)
        life.runs(ch, f, 53.0, HIND, [(3, 1, 0), (4, 2, 0), (3, 2, 0), (-3, 2, 0), (-4, -2, 0), (3, -3, 0), (5, -3, 0)], 1.3, 15.0, 6.0, quiet)
        life.runs(ch, f, 3.0, HIND, [(1, 3, 0), (1, 4, 0), (0, 4, 0), (0, 2, 0), (0, -4, 0), (0, -5, 0), (0, -5, 0)], 1.4, 21.0, 8.0, 1.0)
    c.layer(goes)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (stagger, death)]
