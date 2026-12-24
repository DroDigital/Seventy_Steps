"""
The Other Gods come, changed, and gone (docs/creature_models/other_gods.md). Found, one of them is part of a dancing cloud, and then a leg; it
stands in the riven symbol with one foot lifted, and puts it down late. At half its strength the dance stops, on a lifted foot, and for a second and
a half nothing of it moves: beyond the crags the tops of others have stopped on the same foot; then all of them put it down together. Killed, it
trips over its own feet, goes over once, and lies where it has rolled till the dark that crossed the moon crosses it. Nothing of it tears or
bleeds. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from other_gods_blows import ARMS, MOVES, bow, lean
from other_gods_dance import HOME, Act, bump, held, ring, smooth
from other_gods_ground import rolled

DOWN = 198  # the scene bids it at 0.1 s (src/data/cutscenesDeep.ts): its foot comes down at 3.4, its name at 5.7
NAMED = 336


def arrive():
    n = 440
    a = Act('arrive', n, over=0.52, life=1.0)
    a.step('R', 6, 30, (-0.30, 0.34, -18.0), high=0.42, stamp=0.3)
    a.step('L', 40, 64, (0.24, 0.18, 16.0), high=0.34, out=0.14, stamp=0.4)
    a.step('R', 82, DOWN, (-0.08, 0.44, -10.0), high=0.74, held=0.96, out=0.22, stamp=1.0, twirl=0.5)
    a.step('L', 232, 260, (0.12, 0.30, 10.0), high=0.24, stamp=0.2)
    a.step('R', 388, 408, high=0.18, out=0.05)
    a.step('L', 412, 430, high=0.16, out=0.05)
    lean(a, (0, (0, 0, 0)), (60, (6, 10, 4)), (110, (-9, -6, -5)), (180, (-12, -4, -6)), (DOWN + 5, (15, 2, 2), 'in'), (DOWN + 24, (3, 0, 0)), (300, (-6, 0, 0)), (NAMED, (24, 0, 0)), (NAMED + 34, (27, 3, 1)), (n - 10, (0, 0, 0)))
    bow(a, (0, (0, 0, 0)), (60, (14, -16, 0)), (116, (-46, 18, 8)), (182, (-58, 22, 10)), (DOWN + 9, (22, 0, 0)), (DOWN + 30, (0, 0, 0)), (296, (-22, 0, 0)), (NAMED + 2, (-34, 0, 0)), (NAMED + 34, (-30, 6, 3)), (n - 8, (0, 0, 0)))
    a.keys('hips', (0, (0, 0, 0)), (120, (0, 0.10, 0)), (DOWN - 4, (0, 0.13, 0)), (DOWN + 5, (0, -0.17, 0.04), 'in'), (DOWN + 24, (0, 0, 0)), (NAMED, (0, -0.10, 0.10)), (NAMED + 34, (0, -0.12, 0.10)), (n - 8, (0, 0, 0)))

    def comes(f, ch):
        up, bent = held(f, 78, 112, DOWN - 3, DOWN + 8), held(f, NAMED - 30, NAMED + 2, NAMED + 36, n - 16)
        for k, arm in enumerate(ARMS):
            slow = tau * (f / 132.0 + 0.27 * k)
            ch.add('lift' + arm, ((34.0, 52.0, 40.0, 30.0)[k] * up + 11.0 * sin(slow) * (1.0 - bent) * smooth(0, 40, f) * smooth(n - 20, n - 70, f) + (18.0, 18.0, 30.0, 30.0)[k] * bent,
                                  12.0 * up * sin(1.3 * slow) + (20.0, 20.0, -10.0, -10.0)[k] * bent))
            ch['tone' + arm] = np.array([4.2 + 3.0 * up])
        go, round_ = tau * (f - DOWN - 26) / 92.0, held(f, DOWN + 20, DOWN + 44, DOWN + 88, DOWN + 122)  # (the head goes round once, when all the rest has done)
        ch.add('t5', (10.0 * round_ * sin(go), 14.0 * round_ * sin(go + 1.5), 0.0))
        ch.add('snout', (9.0 * round_ * sin(go - 0.5), 13.0 * round_ * sin(go + 1.0), 4.0 * round_ * sin(go)))
        ch.add('feel', (24.0 * ring(f - DOWN - 3), 0.0, 22.0 * up + 42.0 * bent + 4.0 * bent * sin(f * 0.7)))
        for i, b in enumerate(('hips', 't1', 't2', 't3')):
            j = 0.09 * ring(f - DOWN - 1.5 * i, 15.0, 9.0)
            ch['swell_' + b] = np.array([1.0 + j, 1.0 - 0.8 * j, 1.0 + j])
        ch['swell_tip'] = np.array([1.0 + 0.12 * bent, 1.0, 1.0 + 0.12 * bent])
    a.layer(comes)
    a.mark(snd_drag=[44], snd_stamp=[DOWN], snd_slap=[DOWN + 7], snd_breath=[NAMED - 14])
    return a


STOPPED, TOGETHER = 32, 112  # the phase: when it has stopped, and when they all put the foot down (render/darkDancers.ts holds the others to it)


def phase():
    n = 156
    a = Act('phase', n, over=0.62, life=0.8)
    a.step('R', 10, TOGETHER, (-0.12, 0.26, -12.0), high=0.98, held=0.97, out=0.12, stamp=1.0)
    a.step('R', 128, 146, high=0.16, out=0.04)
    lean(a, (0, (0, 0, 0)), (STOPPED - 4, (-7, 8, 8)), (TOGETHER - 8, (-8, 8, 9)), (TOGETHER + 4, (20, -5, -3), 'in'), (TOGETHER + 16, (7, -2, 0)), (n - 7, (0, 0, 0)))
    bow(a, (0, (0, 0, 0)), (STOPPED - 2, (-34, 0, 14)), (TOGETHER - 7, (-36, 0, 14)), (TOGETHER + 7, (30, 0, -6)), (TOGETHER + 20, (8, 0, 0)), (n - 7, (0, 0, 0)))
    a.keys('hips', (0, (0, 0, 0)), (STOPPED - 4, (0, 0.11, 0)), (TOGETHER - 6, (0, 0.12, 0)), (TOGETHER + 5, (0, -0.19, 0.06), 'in'), (TOGETHER + 18, (0, -0.02, 0.02)), (n - 7, (0, 0, 0)))

    def stops(f, ch):
        k = held(f, 6, STOPPED - 4, TOGETHER - 2, TOGETHER + 8)
        ch['still'] = np.array([held(f, 14, STOPPED + 4, TOGETHER - 10, TOGETHER)])
        for arm, up, ahead in (('R', 24.0, 20.0), ('L', 66.0, 6.0), ('RR', 40.0, -10.0), ('LL', 28.0, 14.0)):  # (each held as it was when it stopped)
            ch.add('lift' + arm, (up * k - 14.0 * bump(f, TOGETHER, TOGETHER + 18), ahead * k))
            ch['tone' + arm] = np.array([4.2 + 11.0 * k])
        ch.add('feel', (26.0 * ring(f - TOGETHER - 3), 0.0, 30.0 * k))
        for i, b in enumerate(('hips', 't1', 't2', 't3')):
            j = 0.11 * ring(f - TOGETHER - 1.5 * i, 15.0, 9.0)
            ch['swell_' + b] = np.array([1.0 + j, 1.0 - 0.8 * j, 1.0 + j])
    a.layer(stops)
    a.mark(whole=[18], snd_hush=[STOPPED - 6], snd_together=[TOGETHER], snd_slap=[TOGETHER + 7], snd_breath=[TOGETHER + 22])
    return a


def death():
    n = MOVES['death']['frames']
    a = Act('death', n, over=0.40, sway=0.6, life=0.6, home=False)
    a.step('R', 3, 15, (0.78, 1.04, 20.0), high=0.36, out=0.40, stamp=0.3, peel=3)  # (its own feet)
    over = ([0, 14, 22, 30, 40, 50, 59, 80], [0.0, 0.0, 22.0, 74.0, 150.0, 222.0, 272.0, 272.0])  # (over its own head, and down on its back)
    ahead = ([0, 14, 30, 50, 60, 80], [0.0, 0.0, 1.2, 3.5, 4.3, 4.3])

    def goes(f, ch):
        d = np.linspace(-3.0, 3.0, 13)
        th, z = float(np.mean(np.interp(f + d, *over))), float(np.mean(np.interp(f + d, *ahead)))
        th += 8.0 * ring(f - 59, 24.0, 9.0)  # (it rocks where it lies)
        if th > 0.01:
            for k, v in rolled(th, z, 13.0 * smooth(38, 64, f)).items():
                ch.add(k, v)
        ball = held(f, 15, 27, 48, 64)
        for s, late in (('R', 0), ('L', 3)):
            m = 1.0 if s == 'L' else -1.0
            flop = smooth(52 + 2 * late, 70 + 2 * late, f)
            ch['tuck' + s] = np.array([smooth(15 + late, 25 + late, f)])
            ch['tuckat' + s] = np.array([0.05 * m, 0.42, 0.46]) * ball + np.array([0.24 * m, 0.16, 0.10]) * flop
            ch['tuckrot' + s] = np.array([-24.0 * ball + 16.0 * flop + 6.0 * ring(f - 64 - 2 * late, 18.0, 9.0), (6.0 + 20.0 * flop) * m, -14.0 * m * flop])
        for b, k, left in (('t1', 13.0, 0.0), ('t2', 17.0, 0.0), ('t3', 10.0, -6.0), ('t4', 5.0, -10.0), ('t5', 0.0, -18.0), ('snout', -4.0, -22.0), ('tip', -4.0, -16.0)):  # (and lies with its neck out from under it)
            flop = smooth(52, 72, f)
            ch.add(b, (k * ball - (0.5 * k + 16.0) * flop, 0.0, left * flop))
        ch['carry'] = np.array([0.62 + 0.38 * smooth(8, 16, f)])
        for k, arm in enumerate(ARMS):
            w = held(f, 3, 10, 18, 26)
            ch.add('lift' + arm, (w * (64.0 + 26.0 * sin(tau * f / 13.0 + k)), w * 30.0 * sin(tau * f / 13.0 + k + 1.6)))
            ch['tone' + arm] = np.array([4.2 + 8.0 * w - 3.4 * smooth(24, 40, f)])  # (nothing holds them any more)
        ch.add('feel', (104.0 * ball + 70.0 * smooth(48, 60, f), 0.0, -20.0 * ball))
        ch['still'] = np.array([smooth(60, 76, f)])
        for i, b in enumerate(('hips', 't1', 't2', 't3')):
            j = 0.09 * ring(f - 44 - 2 * i, 17.0, 10.0)
            flat = 0.06 * smooth(40, 70, f)
            ch['swell_' + b] = np.array([1.0 + flat + 0.5 * j, 1.0, 1.0 - 0.8 * flat - j])
    a.layer(goes)
    lean(a, (0, (0, 0, 0)), (5, (-14, 0, 6), 'out'), (14, (15, 8, 6)), (22, (22, 0, 0)), (40, (12, 0, 0)), (n, (4, 0, 0)))
    bow(a, (0, (0, 0, 0)), (6, (-44, 0, 10), 'out'), (16, (18, 0, 0)), (30, (8, 0, 0)), (n, (0, 0, 0)))
    a.rolls.append((13, n))
    a.mark(snd_stamp=[15], snd_tumble=[27], snd_slap=[36, 53, 61], snd_breath=[66])
    return a


def acts():
    return [arrive(), phase(), death()]
