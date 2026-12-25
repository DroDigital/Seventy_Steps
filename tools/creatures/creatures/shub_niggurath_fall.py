"""
Shub-Niggurath come, brought down, and gone (docs/creature_models/shub_niggurath.md). Found, she is the dark over the trees: it leans, and the
first cloven leg comes down out of it beside the altar. At half her strength the cloud comes down: it sinks and spreads, the mouths that were high
are at the height of a face, one after another they stop bleating, and in the quiet her young turn over all at once; then the first of them drops.
Nothing tears and nothing bleeds: it is black water. Killed, there is less and less in her: the lobes go each its own way, and she is her thousand
young (src/data/bossDeathsDeep.ts). Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

import numpy as np

from shub_niggurath_weather import LOBE_OUT, LOBE_UP, MOUTHS, Act, bump, held, ring, smooth

DOWN = 138  # the scene bids it at 0.1 s (src/data/cutscenesBoss.ts): the first leg is down at 2.4, her name at 3.6
QUIET, TURNS, DROPS = 96, 108, 126  # the change: the last mouth has stopped; the thousand turn over; the first of them drops


def arrive():
    n = 372
    a = Act('arrive', n)
    a.keys('lean', (60, (-12, 0, 5)), (112, (-6, 0, 3)), (DOWN, (15, 0, -2), 'in'), (DOWN + 26, (4, 0, 1)), (216, (-4, 0, -3)), (270, (7, 0, 2)), (330, (0, 0, 0)))
    a.keys('go', (60, (0.2, 1.1, -1.6)), (112, (0.2, 1.3, -1.9)), (DOWN, (0, -0.7, 1.7), 'in'), (DOWN + 24, (0, -0.2, 1.3)), (216, (0, 0.2, 0.6)), (270, (0, -0.2, 0.5)), (340, (0, 0, 0)))
    a.keys('puff', (70, 0.07), (DOWN + 4, -0.05, 'out'), (180, 0.03), (240, 0.0))
    a.keys('billow', (60, 0.9), (DOWN + 6, -0.3), (DOWN + 30, 1.2), (280, 0.2))
    a.keys('boil', (0, 1.0), (80, 1.8), (200, 1.3), (n, 1.0))
    a.keys('turnover', (170, 0.1), (200, 1.0), (250, 0.3))

    def first(f, ch):
        home = ch['hoof'][0].copy()
        up, down = np.array([0.5, 6.2, 6.4]), np.array([0.6, 0.0, 10.4])
        if 10 < f < 58:
            t = smooth(10, 58, f)
            ch['hoof'][0] = home + (up - home) * t
        elif 58 <= f < 112:
            ch['hoof'][0] = up + [0.0, 0.25 * np.sin(0.09 * (f - 58)) * smooth(58, 70, f), 0.0]
        elif 112 <= f < DOWN:
            t = (f - 112) / (DOWN - 112)
            was = up + [0.0, 0.25 * np.sin(0.09 * 54), 0.0]
            ch['hoof'][0] = was + (down - was) * [1, t ** 2.0, t ** 1.1]
        elif DOWN <= f < 300:
            ch['hoof'][0] = down
        elif f >= 300:
            t = smooth(300, 336, f)
            ch['hoof'][0] = down + (home - down) * t + [0.0, 1.3 * np.sin(np.pi * t), 0.0]
        ch['hoofturn'][0] = ch['hoofturn'][0] + [48.0 * held(f, 10, 50, 116, DOWN - 1) + 26.0 * bump(f, 300, 336), 0.0, 0.0]
        ch['hip'][0] += np.array([0.0, 1.0, -0.4]) * held(f, 10, 58, 112, DOWN) + np.array([0.0, -0.4, 1.0]) * held(f, 120, DOWN, 290, 330)
        j = ring(f - DOWN, 24.0, 16.0)
        for i in range(12):
            ch['lobe'][i] += [0.0, -0.55 * j * (1.0 if i % 2 else 0.6), 0.0]
    a.layer(first)
    for k, off, on, to in ((1, 150, 176, (0.5, 0.1)), (7, 168, 192, (0.4, 0.0)), (4, 200, 226, (-0.3, 0.2)), (1, 306, 330, None), (7, 318, 344, None), (4, 330, 354, None)):
        a.step(k, off, on, to, high=1.4, stamp=0.4)
    for k, at, long, wide in ((0, 198, 54, 34), (3, 226, 40, 24), (5, 238, 44, 26), (1, 246, 40, 28), (6, 262, 36, 24)):
        a.cry(k, at, long, wide, 6.0)
    for k in range(4):
        s = (1, -1, 1, -1)[k]
        b = (31, -18, 75, -66)[k]
        up = [(b, 9.6, 7.4), (b + 7 * s, 11.8, 5.6), (b + 16 * s, 13.0, 4.2), (b + 25 * s, 12.6, 2.4)]
        a.rope(k, (4 + 5 * k, None), (74 + 4 * k, up), (118 + 3 * k, [(p[0] + 6 * s, p[1], p[2] + 0.5) for p in up]), (DOWN + 18 + 4 * k, None, 'in'), (n, None))
    a.mark(hoof1=[DOWN, 336], snd_breath=[6, 74], snd_creak=[40], snd_stamp=[DOWN], snd_bleat=[200], snd_bleats=[232, 252], snd_young=[188])
    return a


def phase():
    n = 156
    a = Act('phase', n, stage=0, to=1)
    a.keys('lean', (16, (-7, 0, 3)), (60, (4, 0, -4)), (QUIET, (-1, 0, 2)), (TURNS + 7, (6, 0, 5), 'out'), (DROPS, (-4, 0, -3)), (142, (2, 0, 1)))
    a.keys('go', (14, (0, 0.6, 0)), (50, (0.2, 0.1, 0)), (QUIET, (0, -0.15, 0)), (TURNS + 6, (-0.3, 0.55, 0.1), 'out'), (DROPS, (0.1, -0.6, 0), 'in'), (DROPS + 10, (0, 0.12, 0)))
    a.keys('puff', (14, 0.06), (66, 0.02), (QUIET, -0.02), (TURNS + 6, 0.09, 'out'), (DROPS + 4, -0.045, 'out'), (144, 0.01))
    a.keys('boil', (0, 1.0), (40, 1.7), (QUIET - 6, 0.25), (TURNS, 0.25), (TURNS + 8, 2.6), (136, 1.3), (n, 1.0))
    a.keys('turnover', (30, 0.5), (QUIET, 0.0), (TURNS, 0.0), (TURNS + 7, 2.1, 'out'), (DROPS, 1.2), (142, 0.2))
    a.keys('heave', (QUIET, 0.2), (DROPS - 3, 1.05), (DROPS + 3, 0.0, 'out'))
    a.keys('billow', (20, 0.4), (80, 1.7), (n - 12, 0.3))
    a.keys('draw', (60, 14), (QUIET, 4), (DROPS + 4, 16), (145, 0))

    def drops(f, ch):
        w = held(f, TURNS, DROPS - 3, DROPS, DROPS + 6)
        ch['young'][1] += np.array([-1.5, -2.0, -0.6]) * w
        ch['scale_young1'] = ch['scale_young1'] * (1.0 + 0.5 * w)
        j = ring(f - DROPS, 17.0, 9.0) * (1.0 - smooth(n - 12, n, f))
        ch['womb'] = ch['womb'] + [0.0, 0.5 * j, 0.0]
        t = f - TURNS  # (all at once, and all of her)
        for i in range(12):
            k = ring(t - 0.6 * (i % 4), 15.0, 10.0) * (1.0 - smooth(n - 14, n, f))
            ch['lobe'][i] += LOBE_OUT[i] * 0.7 * k + [0.45 * k * (1 if i % 2 else -1), 0.0, 0.45 * k * (1 if i % 3 else -1)]
    a.layer(drops)
    for k, stops in enumerate((95, 60, 84, 42, 76, 52, 68)):  # one after another they stop
        a.cry(k, 8 + (5 * k) % 13, stops - 8 - (5 * k) % 13, 27, 5.0)
    for k in range(8):
        off = 22 + (11 * k) % 62
        a.step(k, off, off + 16, None, high=0.8)
    a.mark(snd_bleats=[8, 30, 54], snd_breath=[18], snd_sink=[24], snd_turn=[TURNS], snd_water=[DROPS], swap=[100])  # (`swap`: she has sunk, and the clips of the second half take over)
    return a


def death():
    n = 80
    a = Act('death', n, stage=1, home=False)
    a.keys('lean', (10, (-9, 0, 5), 'out'), (44, (6, 0, -6)), (n, (9, 0, -9)))
    a.keys('go', (9, (0, 0.5, -0.3), 'out'), (40, (0.2, -1.7, 0)), (n, (0.3, -2.9, 0.1)))
    a.keys('puff', (8, 0.08, 'out'), (34, -0.06), (n, -0.20))
    a.keys('turnover', (8, 1.8, 'out'), (60, 1.4), (n, 0.5))
    a.keys('billow', (30, 1.5), (n, 3.0))
    a.keys('draw', (30, 24), (n, 40))
    a.keys('bags', (30, (0, 1.0, 0)), (n, (0, 1.9, 0)))

    def parts(f, ch):  # there is less and less in her, and what there is goes its own way
        for i in range(12):
            t = smooth(8 + 3 * (i % 5), 56 + 5 * (i % 5), f)
            up = (LOBE_UP[i] - 0.44) / 0.40
            ch['lobe'][i] += LOBE_OUT[i] * [1.5 * t, 0.0, 1.5 * t] - [0.0, (0.7 + 2.6 * up) * t * t, 0.0]
        for i in range(MOUTHS):
            ch['gape'][i] += 26.0 * smooth(4 + 4 * i, 14 + 4 * i, f) * (1.0 - 0.6 * smooth(40, 70, f))
            ch['beard'][i] += -10.0 * smooth(20, 60, f)
        ch['mid'] = ch['mid'] - [0.0, 0.9 * smooth(16, 70, f), 0.0]
        ch['top'] = ch['top'] - [0.0, 1.7 * smooth(12, 66, f), 0.0]
        ch['horn'] = ch['horn'] + np.array([[0.0, 0.0, -16.0], [0.0, 0.0, 16.0]]) * smooth(14, 70, f)
        for k in range(8):
            ch['hoof'][k] += 0.9 * LOBE_OUT[0] * 0.0
            ch['hip'][k] += [0.0, 0.8 * smooth(20, 70, f), 0.0]
    a.layer(parts)
    for k, off in ((0, 14), (3, 22), (5, 30), (6, 38)):
        a.step(k, off, off + 15, (0.9, 0.2), high=0.8, stamp=0.6)
    a.mark(snd_give=[2], snd_turn=[10], snd_bleats=[6, 26], snd_sink=[20], snd_water=[44])
    return a


def clips():
    return [c for a in (arrive(), phase(), death()) for c in a.clips()]
