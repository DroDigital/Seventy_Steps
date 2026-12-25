"""
The Yekubian's tail coming round after the topple (docs/creature_models/yekubian.md, Phase 18a: "the hind part comes round after it with the
tail spread"). It thrusts itself up off its front hands, winds the hind part a little to its right, and lets it go the whole way round to its
left: it spins on the belly of its bend, its legs taken up, the raised half leaning ahead against the weight of what swings and the neck
leading; the hind part is dragged round in a curve after it, its end rolled so that the open fan goes by upright; the disc keeps to you as long
as it can and then whips round to find you again. The legs catch it one pair after another from the bend to the tail, and the tail
goes on past its place and comes back. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import yekubian_blows as blows
import yekubian_life as life
import yekubian_rig as rig_
from yekubian_life import bump, held, smooth
from yekubian_rig import HIND, LEGS, UP
from yekubian_ways import aimed, bent, closed, path, posed, poses

ROUND = path((0, 0.0), (9, 11.0), (14, 3.0, 'in'), (20, -44.0, 'linear'), (26, -101.0, 'cr'), (30, -143.0, 'cr'), (33, -174.0, 'cr'), (36, -204.0, 'cr'), (40, -242.0, 'cr'),
             (46, -297.0, 'cr'), (52, -336.0, 'cr'), (58, -357.0, 'cr'), (64, -365.0, 'cr'), (71, -362.0, 'cr'), (78, -360.0, 'cr'))  # how far round it is
BEHIND = path((0, 0.0), (9, -20.0), (16, 12.0), (22, 40.0), (29, 54.0), (36, 46.0), (42, 26.0), (48, -10.0), (55, -40.0), (62, -20.0), (69, 8.0), (75, 0.0))  # how far its tail is dragged behind
TAILED = (0.05, 0.10, 0.15, 0.18, 0.20, 0.18, 0.14)  # and how that is shared along it


def _legs(ch, f):
    """The legs taken up as it goes round and put down again, a pair after a pair; while they are up the turning flings them out and back."""
    for s in LEGS:
        k, late = int(s[1:]), 1.2 * (s[0] == 'R')
        up, down = max(6.0, 15.0 - 2.4 * k) + late, 49.0 + 3.6 * k + late
        ride = held(f, up - 5, up, down - 2, down + 4)
        off = held(f, up - 4, up + 3, down - 6, down + 4)
        ch.add('ride' + s, (ride,))
        beat = tau * (f / 11.0 - 0.21 * k + (0.4 if s[0] == 'R' else 0.0))  # (they go on walking on the air, each in its turn)
        ch.add('foot' + s, off * np.array([rig_.sign(s) * (0.06 + 0.02 * sin(beat)), 0.13 + 0.03 * (k % 2) + 0.03 * cos(beat), 0.05 * sin(beat)]))
        ch.add('foot' + s, np.array([0.0, 0.05, 0.0]) * bump(f, down - 3, down + 4))
        ch.add('knee' + s, np.array([0.0, 0.45, 0.0]) * off)


def topple_2(sk, mod):
    c = blows.strike('yekub_topple_2')
    n, poser, r = c.frames, mod.poser(sk), life.rest()
    up = poses(UP, (0, blows.FALLEN), (11, [(8, 0, 0), (14, 0, 0), (15, 0, 0), (7, 0, 0), (-3, 0, 0), (-14, 0, 0)], 'smooth'),
               (26, [(9, 0, 0), (11, 0, 0), (8, 0, 0), (2, 0, 0), (-3, 0, 0), (-9, 0, 0)]), (38, [(8, 0, 0), (9, 0, 0), (5, 0, 0), (0, 0, 0), (-3, 0, 0), (-6, 0, 0)]),
               (49, [(-5, 0, 0), (-8, 0, 0), (-7, 0, 0), (-1, 0, 0), (4, 0, 0), (9, 0, 0)]), (60, [(2, 0, 0), (3, 0, 0), (2, 0, 0), (0, 0, 0), (-1, 0, 0), (-3, 0, 0)]), (72, [(0, 0, 0)] * 6))
    leads = path((0, (0, 0, 0)), (10, (0, 8, -3)), (20, (0, -20, 8)), (30, (0, -36, 14)), (41, (0, -30, 12)), (51, (0, -4, -2)), (59, (0, 12, -5)), (72, (0, 0, 0)))
    spots = path((0, (0, 0, 0)), (12, (4, -4, 0)), (23, (6, 52, 4)), (28, (3, 30, 2)), (34, (0, -48, -5)), (42, (2, -76, -6)), (50, (6, -40, -3)), (57, (4, -8, 0)), (66, (0, 3, 0)), (n, (0, 0, 0)))
    lain = path((0, 1.0), (3, 0.97), (13, 0.0))
    pressed = path((0, 1.0), (8, 1.0), (15, 0.0))

    def goes(f, ch):
        blows.lie(ch, r, float(lain(f)[0]))
        posed(ch, f, UP, up)
        bent(ch, f, leads, -1.0)
        ch.add('look', spots(f))
        ch.add('level', (0.34 * held(f, 8, 18, 52, 70),))
        round_ = float(ROUND(f)[0])
        spin = held(f, 14, 24, 40, 54)  # (how much of it is swinging)
        ch.add('root_rot', (2.0 * spin, round_, 5.0 * spin))
        ch.add('root', np.array([0.0, -0.060, 0.0]) * held(f, 8, 20, 44, 60))
        drag = float(BEHIND(f)[0])
        for i, name in enumerate(HIND):
            ch.add(name, (np.array([6.0, 5.0, 3.5, 2.0, 0.5, -1.0, -2.0])[i] * spin, drag * TAILED[i], (0, 0, 0, 1, 3, 8, 17)[i] * spin))
        _legs(ch, f)
        for s in ('R', 'L'):
            o = rig_.sign(s)
            aimed(ch, f, poser, s, lambda f, s=s: np.asarray(blows.PLANTED[s]), pressed, lambda f, s=s: np.asarray(blows.DOWN[s]))
            ch.add('elbow' + s, np.asarray(blows.ELBOWS[s]) * float(pressed(f)[0]))
            flung = held(f - (1.5 if s == 'L' else 0.0), 11, 24, 38, 55)
            ch.add('wrist' + s, flung * np.array([o * (0.20 if s == 'R' else 0.26), 0.05 if s == 'R' else -0.06, -0.16]) + 0.05 * np.array([-o, 0.6, 1.0]) * bump(f, 46, 66))
            drift = tau * (f / 19.0 + (0.3 if s == 'L' else 0.0))  # (they trail in the turning, up and down)
            ch.add('wrist' + s, 0.055 * flung * np.array([0.6 * o * sin(drift + 0.8), sin(drift), 0.7 * cos(drift)]))
            ch.add('flex' + s, (-22.0 * flung + 9.0 * flung * sin(drift - 1.0) + 18.0 * bump(f, 44, 64),))
            closed(ch, s, -12.0 * flung + 20.0 * bump(f, 45, 68))
        for s in ('R2', 'L2'):
            aimed(ch, f, poser, s, lambda f, s=s: np.asarray(blows.PLANTED[s]), lain, lambda f, s=s: np.asarray(blows.DOWN[s]))
            ch.add('elbow' + s, np.asarray(blows.ELBOWS[s]) * float(lain(f)[0]))
        ch.add('box', np.array([0.0, -0.030, -0.065]) * held(f, 6, 18, 44, 64))
        ch.add('box_rot', path((8, (0, 0, 0)), (22, (6, 14, -6)), (38, (4, 16, -7)), (50, (-4, -14, 6)), (60, (2, 5, -2)), (72, (0, 0, 0)))(f))
        ch.add('flat', (0.85 * held(f, 2, 12, 40, 62),))
        open_ = held(f, 8, 23, 44, 60)
        ch.add('fan_open', (1.25 * open_,))
        ch.add('fan_flap', path((8, 0.0), (18, 12.0), (30, -16.0), (42, -10.0), (50, 18.0), (60, -8.0), (72, 0.0))(f))
        life.raised(ch, f, 4, 26, 3.0, hold=22.0)
        life.mouth(ch, float(path((10, 0.0), (20, -0.6), (33, 0.55), (48, 0.3), (64, 0.0))(f)[0]))
        for i, name in enumerate(HIND):
            life.swell(ch, name, 0.08 * bump(f, 5, 17) - 0.06 * spin)
        life.shiver(ch, f, 47.0, 12.0, 1.0 - smooth(n - 14, n, f))
    c.layer(goes)
    c.layer(life.alive(n, 0.8, 1.6))
    return c
