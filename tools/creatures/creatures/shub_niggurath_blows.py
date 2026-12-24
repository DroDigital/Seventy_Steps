"""
Shub-Niggurath's blows (docs/creature_models/shub_niggurath.md; docs/CREATURE_REVIEWS.md §77), "made of her name: goat, wood, young, and the
mother of them": the ropes round in one bundle, the charge her legs run to stay under, black water let down, one of her young let down, the wood's
roots called up, the breath of all her mouths, one hoof drawn up into the cloud and brought down out of it, the bleating, her young sent under the
leaves, and her underside that opens and shuts. Their frames are the game's (src/data/bossMovesLast.ts). What both halves of the fight play is
made for each (`@1`).
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from shub_niggurath_clips import of
from shub_niggurath_weather import MOUTHS, SLACK, Act, bump, held, ring, smooth

WIDE = (11.0, 12.6)  # metres out, where the bundle leaves her and where it goes round: outside of her legs
LAYER = (0.9, -0.2, 2.0, -0.8)  # and how high each lies in it: as their roots stand round her, so that none has to pass another
APART = (0.7, 0.0, 1.3, -0.4)  # and how much farther out it goes round than its fellows
LEAD = 17.0  # degrees her roots go ahead by its end, so that what hangs from them is where the blow is
FIRST, LAST = 68, 110  # the ropes' sweep


def ropes(stage):
    n = 145
    a = Act(of('shub_ropes', stage), n, stage=stage)
    a.keys('twist', (30, -30), (54, -62), (66, -58), (89, 5, 'linear'), (110, 62), (122, 66), (n, 0))
    a.keys('lean', (26, (-4, 0, 6)), (56, (-9, 0, 15)), (68, (2, 0, 10)), (89, (11, 0, 0)), (110, (5, 0, -14)), (124, (0, 0, -9)))
    a.keys('go', (40, (-0.7, -0.3, -0.5)), (60, (-1.0, -0.5, -0.6)), (89, (0, -0.75, 0.6)), (112, (0.9, -0.4, 0)))
    #       how far behind the bundle each comes, how high it goes, where it falls out of it (degrees), and how far out
    for k, (late, high, drops, far) in enumerate(((4.0, 2.0, 118, 14.3), (0.0, 1.25, 92, 13.6), (9.0, 2.9, 128, 14.6), (-5.0, 0.55, 62, 13.2))):
        def bundle(b, up=0.0, out=0.0, bow=1.0, k=k, late=late, high=high, far=far):
            b = b - late
            root = SLACK[k][0][0]
            near = root + (b - root) * 0.62
            return [(near, WIDE[0], 5.2 + LAYER[k] + 0.5 * up), (b + 2 * bow, WIDE[1] + APART[k] + out - 0.8 * (1 - abs(bow)), high + 1.4 + up), (b - 4 * bow, far + APART[k] + out - 2.4 * (1 - abs(bow)), high + 0.8 * up), (b - 17 * bow, far + APART[k] - 0.4 + out, high + 0.5 * up)]
        start = {0: 5, 1: 9, 2: 2, 3: 6}[k]
        rest = SLACK[k]
        lifted = [(rest[0][0] - 8, 9.4, 6.0), (rest[1][0] - 26, 11.5, 3.2), (rest[2][0] - 36, 12.8, 2.0), (rest[3][0] - 30, 12.0, 0.9)]
        if k == 3:
            lifted = [(-72, 9.4, 6.0), (-84, 11.5, 3.0), (-98, 12.8, 1.6), (-112, 12.0, 0.9)]
        a.rope(k, (start, None), (start + 13, lifted), *([(36 if k == 2 else 33, bundle(-14 if k == 2 else -34, 2.4, -0.6, -1.0))] if k in (0, 2) else []), (47 if k == 3 else 50, bundle(-96, 0.9 if k == 3 else 2.6, -0.6, -0.7)), (55 if k == 3 else 58, bundle(-108, 1.2 if k == 3 else 2.6, 0.3, 0.0)), (FIRST, bundle(-90, 0.4 if k == 3 else 0.7, 0.8, 0.30 if k == 3 else 0.45), 'in'),
               *((FIRST + (LAST - FIRST) * t, bundle(-90 + 180 * t + LEAD * smooth(0.1, 0.8, t), 0.0, 1.0, min(1.0, 0.45 + 3.0 * t)), 'linear') for t in (0.12, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1.0) if -90 + 180 * t <= drops + 1),
               (min(LAST + 9, FIRST + (LAST - FIRST) * (drops + 90) / 180 + 9), bundle(drops + 6, 0.4, 0.8, 0.1), 'out'), (n, None))
    a.step(2, 34, 52, (0.7, 0.2), high=1.3).step(6, 44, 60, (0.8, -0.3), high=1.2).step(0, 84, 98, (0.4, 0.5), high=0.9)
    a.step(2, 114, 128, None, high=0.9).step(6, 120, 136, None, high=0.9).step(0, 126, 142, None, high=0.8)
    a.cry(0, 58, 44, 24, 3).cry(2, 70, 34, 22, 3)
    a.mark(hit0=FIRST, hit1=LAST, snd_creak=[16, 44], snd_ropes=[62, 84], snd_breath=[30], snd_drag=[122])
    return a


def stampede(stage):
    n, go, stop, far = 135, 62, 98, 18.4676
    a = Act(of('shub_stampede', stage), n, stage=stage, travel=lambda f: 0.0)
    a.keys('lean', (22, (-7, 0, 2)), (58, (19, 0, -2)), (66, (24, 0, 0)), (94, (17, 0, 1)), (103, (-15, 0, -2), 'out'), (118, (6, 0, 1)))
    a.keys('go', (22, (0, 0.2, -0.8)), (58, (0, -0.35, 1.2)), (70, (0, -0.55, 1.7)), (96, (0, -0.5, 1.3)), (103, (0, -1.0, 0.7), 'out'), (116, (0, 0.15, -0.25)))
    a.keys('puff', (24, 0.07), (62, -0.02), (98, 0.0), (104, 0.10, 'out'), (118, -0.03))
    steps = 18.0  # (frames a bound: two legs' bounds, and every hoof found under her late)

    def runs(f, ch):
        w = held(f, go - 2, go + 5, stop - 4, stop + 3)
        if w <= 0.0:
            return
        for k in range(8):
            u = ((f - go) / steps + (0.0, 0.42, 0.2, 0.62, 0.1, 0.55, 0.28, 0.8)[k]) % 1.0
            lead = 2.3 * (1.0 - 2.0 * u / 0.45) if u < 0.45 else 2.3 * (-1.0 + 2.0 * smooth(0.45, 1.0, u))
            up = 1.9 * sin(np.pi * (u - 0.45) / 0.55) if u > 0.45 else 0.0
            ch['hoof'][k] = ch['hoof'][k] + np.array([0.0, up, lead]) * w
            ch['hoofturn'][k] = ch['hoofturn'][k] + np.array([(26.0 * sin(np.pi * (u - 0.45) / 0.55) if u > 0.45 else 0.0) * w, 0.0, 0.0])
        beat = tau * (f - go) / steps
        ch['low'] = ch['low'] + np.array([0.12 * sin(beat), 0.28 * sin(2 * beat), 0.0]) * w
        ch['low_rot'] = ch['low_rot'] + np.array([2.5 * sin(2 * beat + 0.8), 0.0, 3.0 * sin(beat)]) * w
        ch['mid_rot'] = ch['mid_rot'] + np.array([2.5 * sin(2 * beat - 0.2), 0.0, 3.0 * sin(beat - 0.8)]) * w
        for i in range(12):
            ch['lobe'][i] += [0.0, 0.32 * sin(2 * beat - 0.7 - 0.4 * i) * w, -0.35 * w]
        b = np.radians(30.0 * np.arange(12) + 15.0)
        ch['hang'] = np.clip(ch['hang'] + np.stack([-30.0 * np.cos(b) + 9.0 * np.sin(2 * beat + b), 22.0 * np.sin(b)], 1) * w, -48, 48)
        for k in range(4):
            s = (1.0, -1.0, 1.0, -1.0)[k]
            for j in range(4):
                ch['rope'][k][j] += np.array([s * 11.0 * j, -0.2 * j, 0.35 * j * (1.0 + sin(2 * beat - j + k))]) * w
    a.layer(runs)
    for k in (4, 3, 5):  # she bears back on her hind hoofs, and catches herself on the fore ones
        a.step(k, 8 + 3 * k, 22 + 3 * k, (0.5, 0.0), high=0.8).step(k, 106 + 2 * k, 118 + 3 * k, None, high=0.8)
    for k in (0, 1, 7):
        a.step(k, 40 + k, 52 + k, (-0.3, 0.0), high=0.7).step(k, 100 + (k % 3), 108 + (k % 3), (0.9, 0.0), high=0.9, stamp=0.8).step(k, 116 + (k % 5), 128 + (k % 5), None, high=0.8)
    for k in range(MOUTHS):
        a.cry(k, 64 + (5 * k) % 11, 30, 24, 4)
    a.mark(hit0=68, hit1=98, snd_breath=[14], snd_bleats=[64], snd_gallop=[62], snd_stamp=[102], snd_creak=[40])
    assert far > 0
    return a


def birth(stage):
    n = 70
    a = Act(of('shub_birth', stage), n, stage=stage)
    a.keys('go', (17, (0.3, 0.75, -0.5)), (34, (-0.1, -1.45, 0.4)), (41, (0, -1.15, 0.3)), (54, (0, 0.40, 0)))
    a.keys('heave', (22, 0.75), (34, 1.0), (38, 0.1, 'out'), (50, 0.2))
    a.keys('bags', (22, (0, 0.5, 0)), (35, (0, -0.7, 0)), (41, (0, 0.8, 0), 'out'))
    a.keys('puff', (19, 0.075), (36, -0.065), (52, 0.03))
    a.keys('lean', (18, (-10, 0, 5)), (36, (12, 0, -3)), (52, (-4, 0, 1)))
    a.keys('draw', (26, -12), (37, 12), (52, -3))
    a.keys('turnover', (16, 0.8), (36, 0.3))
    a.step(2, 10, 22, (0.5, 0.1), high=0.8).step(6, 15, 28, (0.5, -0.1), high=0.8).step(2, 46, 58, None, high=0.7).step(6, 52, 66, None, high=0.7)
    a.cry(4, 30, 22, 16, 3)
    a.mark(snd_young=[14], snd_water=[36], snd_breath=[4])
    return a


def summon(stage):
    n, falls = 74, 40
    a = Act(of('summon', stage), n, stage=stage)
    a.keys('go', (20, (0.9, 0.7, 0)), (38, (0.3, -1.4, 0.2)), (52, (0, 0.4, 0)))
    a.keys('lean', (20, (-6, 0, -12)), (38, (9, 0, 8)), (54, (-3, 0, -2)))
    a.keys('heave', (20, 0.35), (38, 0.8), (43, 0.0, 'out'))
    a.keys('draw', (30, -8), (42, 16), (56, -3))
    a.keys('puff', (20, 0.07), (42, -0.055), (56, 0.02))

    def drops(f, ch):  # the one that has been turning over comes down through her, and is out
        w = held(f, 6, falls - 4, falls, falls + 6)
        ch['young'][1] += np.array([-1.5, -1.9, -0.6]) * w
        ch['scale_young1'] = ch['scale_young1'] * (1.0 + 0.55 * held(f, 2, 22, falls, falls + 5))
        ch['scale_womb'] = ch['scale_womb'] * np.array([1.0 + 0.22 * w, 1.0 - 0.1 * w, 1.0 + 0.22 * w])
        j = ring(f - falls, 17.0, 9.0) * (1.0 - smooth(n - 12, n, f))
        ch['womb'] = ch['womb'] + [0.0, 0.5 * j, 0.0]
    a.layer(drops)
    a.step(3, 14, 28, (0.5, 0.2), high=0.8).step(3, 52, 68, None, high=0.8).step(7, 20, 33, (0.5, 0.0), high=0.8).step(7, 56, 70, None, high=0.7)
    for k, at in ((0, 10), (3, 19), (5, 26), (1, 30)):
        a.cry(k, at, 26, 24)
    a.mark(snd_young=[6, 26], snd_bleat=[10], snd_bleats=[26], snd_water=[40])
    return a


def roots():
    n, calls = 77, 32
    a = Act('shub_roots', n)
    a.keys('go', (12, (0, 0.35, 0)), (31, (0, -1.75, 0.2)), (42, (0, -1.6, 0.1)), (60, (0, 0.2, 0)))
    a.keys('lean', (12, (-4, 0, -2)), (31, (8, 0, 2)), (46, (5, 0, 1)), (62, (-3, 0, 0)))
    a.keys('puff', (12, 0.03), (32, 0.05), (48, 0.02))
    a.keys('draw', (28, 26), (46, 30), (62, -4))
    a.keys('bags', (30, (0, 1.2, 0)), (46, (0, 1.1, 0)), (62, (0, 0, 0)))
    for k in range(4):  # the ropes' ends go down among the leaves, and pull
        b = (30, -20, 78, -72)[k]
        s = (1, -1, 1, -1)[k]
        up = [(b, 9.6, 6.4), (b + 6 * s, 11.6, 4.0), (b + 9 * s, 13.2, 3.4), (b + 11 * s, 14.4, 2.2)]
        in_ = [(b, 9.4, 4.2), (b + 5 * s, 11.6, 1.8), (b + 8 * s, 13.4, 0.5), (b + 9 * s, 14.8, 0.3)]
        a.rope(k, (4 + 2 * k, None), (18 + 2 * k, up), (30 + k, in_, 'in'), (48, [(p[0], p[1] - 0.3, p[2] + 0.5) for p in in_]), (n, None))
    a.step(1, 44, 56, None, high=0.6).step(5, 50, 64, None, high=0.6)
    a.cry(4, 26, 34, 20, 3).cry(1, 34, 28, 18, 3)
    a.mark(snd_creak=[8, 40], snd_roots=[31], snd_breath=[2], snd_drag=[56])
    return a


def musk(stage):
    n, out = 87, 40
    a = Act(of('shub_musk', stage), n, stage=stage)
    a.keys('puff', (12, 0.03), (36, 0.115), (50, -0.06, 'out'), (68, 0.015))
    a.keys('go', (34, (0, 0.8, -0.6)), (48, (0, -0.7, 0.5)), (66, (0, 0.2, 0)))
    a.keys('lean', (32, (-11, 0, 3)), (47, (11, 0, -2)), (66, (-3, 0, 0)))
    a.keys('draw', (32, -14), (46, 20), (66, -3))
    a.keys('billow', (34, -0.35), (52, 1.6), (74, 0.4))

    def breathe(f, ch):  # all of them together, or nearly
        for k in range(MOUTHS):
            t = f - (3 * k) % 8
            ch['gape'][k] += -4.0 * held(t, 4, 26, 30, 36) + 38.0 * held(t, out - 7, out + 1, out + 16, out + 34)
            ch['lift'][k] += 17.0 * held(t, out - 7, out + 1, out + 14, out + 32) + 2.0 * sin(1.1 * f + k) * held(t, out, out + 4, out + 14, out + 24)
            ch['mouthturn'][k] += [-12.0 * held(t, out - 8, out + 2, out + 16, out + 34), 0.0, 0.0]
            ch['beard'][k] += 18.0 * bump(t, out - 2, out + 26)
    a.layer(breathe)
    a.step(2, 50, 64, (0.4, 0.2), high=0.7).step(2, 68, 82, None, high=0.6)
    a.mark(snd_breath=[6], snd_musk=[39])
    return a


def hoof(stage):
    n, falls = 122, 72
    a = Act(of('shub_hoof', stage), n, stage=stage)
    a.keys('lean', (30, (-10, 0, 3)), (58, (-14, 0, 4)), (72, (14, 0, -2), 'in'), (84, (9, 0, -1)), (102, (-2, 0, 0)))
    a.keys('go', (30, (0.1, 0.3, -0.9)), (58, (0.1, 0.65, -1.2)), (72, (0, -0.6, 2.1), 'in'), (84, (0, -0.4, 1.9)), (104, (0, 0, 0.1)))
    a.keys('puff', (56, 0.05), (74, -0.04, 'out'), (90, 0.02))
    a.keys('twist', (50, 10), (72, -5), (90, 0))
    a.step(3, 6, 20, (0.6, 0.0), high=0.8).step(4, 12, 26, (0.7, 0.0), high=0.8)

    def falls_(f, ch):  # drawn up into the cloud, and out of it
        home = ch['hoof'][0].copy()
        up, high, down = np.array([0.6, 4.6, 6.2]), np.array([0.5, 6.4, 6.6]), np.array([0.4, 0.0, 11.0])
        if f < 14:
            return
        if f < 40:
            t = smooth(14, 40, f)
            p = home + (up - home) * t + [0.0, 0.7 * sin(np.pi * t), 0.0]
        elif f < 62:
            p = up + (high - up) * smooth(40, 60, f)
        elif f < falls:
            t = (f - 62) / (falls - 62)
            p = high + (down - high) * [1, t ** 2.4, t ** 1.2]
        elif f < 92:
            p = down
        else:
            t = smooth(92, 114, f)
            p = down + (home - down) * t + [0.0, 1.5 * sin(np.pi * t), 0.0]
        ch['hoof'][0] = p
        curl = 46.0 * held(f, 14, 34, 62, falls - 1) + 24.0 * bump(f, 92, 114)
        ch['hoofturn'][0] = ch['hoofturn'][0] + [curl, 0.0, 6.0 * sin(0.2 * f) * held(f, 30, 40, 56, 62)]
        ch['hip'][0] += np.array([0.0, 1.0, -0.4]) * held(f, 14, 40, 60, 72) + np.array([0.0, -0.4, 1.2]) * held(f, 64, 72, 88, 108)
        j = ring(f - falls, 20.0, 12.0) * (1.0 - smooth(n - 14, n, f))
        for i in range(12):
            ch['lobe'][i] += [0.0, -0.5 * j * (1.0 if i % 2 else 0.6), 0.0]
        ch['belly'] = ch['belly'] + [0.0, -0.5 * j, 0.0]
    a.layer(falls_)
    a.step(3, 94, 108, None, high=0.7).step(4, 100, 116, None, high=0.7)
    a.cry(0, 44, 22, 20, 3)
    a.mark(hit0=72, hit1=78, hoof1=[72, 114], snd_creak=[16, 48], snd_breath=[26], snd_stamp=[72], snd_drag=[94])
    return a


def bleat():
    n = 81
    a = Act('shub_bleat', n, stage=1)
    a.keys('go', (14, (0, 0.7, -0.7)), (30, (0, -0.3, 0.9)), (54, (0, -0.1, 0.5)))
    a.keys('lean', (14, (-11, 0, 4)), (30, (11, 0, -4)), (42, (7, 0, 1)), (56, (9, 0, 3)))
    a.keys('puff', (15, 0.085), (34, 0.0), (44, 0.03), (56, -0.05))
    a.keys('turnover', (24, 0.7), (56, 0.4))
    for k, at, long, wide in ((0, 18, 34, 34), (3, 26, 30, 30), (6, 29, 36, 30), (1, 33, 28, 32), (5, 36, 31, 28), (2, 38, 33, 30), (4, 41, 27, 32)):  # one of the mouths, then all
        a.cry(k, at, long, wide, 7.0)
    a.step(6, 48, 62, (0.3, 0.3), high=0.7).step(6, 64, 77, None, high=0.6)
    a.mark(snd_breath=[2], snd_bleat=[20], snd_bleats=[27, 38])
    return a


def young():
    n = 87
    a = Act('shub_young', n, stage=1)
    a.keys('go', (16, (-0.4, 0.7, 0)), (38, (0.3, -0.7, 0.2)), (60, (0, -0.45, 0)))
    a.keys('lean', (16, (-8, 0, 7)), (38, (11, 0, -7)), (60, (4, 0, 4)))
    a.keys('turnover', (10, 0.9), (36, 1.1), (60, 0.4))
    a.keys('draw', (34, 14), (56, 18), (72, 0))
    a.keys('puff', (20, 0.06), (44, -0.05))

    def creep(f, ch):  # one after another they go down through her, and out under the leaves
        for i in range(5):
            at = 26 + 6 * i
            w = held(f, at - 16, at + 8, at + 10, at + 20)
            b = 1.257 * i + 0.4
            ch['young'][i] += np.array([1.3 * sin(b), -2.0, 1.3 * np.cos(b)]) * w
            ch['scale_young%d' % i] = ch['scale_young%d' % i] * (1.0 + 0.4 * held(f, at - 18, at - 4, at + 6, at + 14))
            hung = ring(f - at - 10, 16.0, 9.0) * (1.0 - smooth(n - 14, n, f))
            ch['belly'] = ch['belly'] + [0.0, 0.10 * hung, 0.0]
    a.layer(creep)
    a.step(2, 12, 26, (0.5, 0.0), high=0.8).step(5, 18, 32, (0.5, 0.0), high=0.8).step(2, 62, 76, None, high=0.7).step(5, 68, 82, None, high=0.7)
    a.cry(3, 30, 24, 18, 3).cry(0, 50, 22, 16, 3)
    a.mark(snd_young=[8, 40], snd_water=[38], snd_drag=[44])
    return a


def womb():
    first, n = 89, 159
    shut = first + 20
    a = Act('shub_womb', n, stage=1)
    a.keys('go', (32, (0, 1.6, 0)), (60, (0, 1.75, 0.15)), (first, (0, 1.9, 0)), (first + 12, (0, 2.1, 0)), (shut, (0, -0.55, 0), 'in'), (shut + 12, (0, -0.35, 0)), (shut + 32, (0, 0.15, 0)))
    a.keys('lean', (30, (-5, 0, 3)), (62, (-2, 0, -3)), (first, (-5, 0, 2)), (shut, (4, 0, 0), 'in'), (shut + 26, (-2, 0, 0)))
    a.keys('heave', (34, 0.6), (62, 0.75), (first + 8, 0.95), (shut, -0.15, 'in'), (shut + 20, 0.1))
    a.keys('bags', (34, (0, 0.5, 0)), (first + 10, (0, 0.95, 0)), (shut, (0, -0.2, 0), 'in'), (shut + 24, (0, 0, 0)))
    a.keys('draw', (34, -20), (first, -30), (first + 13, -34), (shut + 5, 42, 'out'), (shut + 28, -6))
    a.keys('puff', (34, -0.03), (first + 12, -0.065), (shut + 4, 0.13, 'out'), (shut + 22, -0.02))
    a.keys('billow', (40, -0.5), (first + 12, -0.6), (shut + 8, 1.9), (shut + 36, 0.3))
    a.keys('boil', (0, 1.0), (40, 1.7), (first, 1.9), (shut, 0.6), (n, 1.0))
    a.keys('turnover', (30, 0.4), (first, 0.9), (shut, 0.2))

    def opens(f, ch):  # the dark of her underside: it draws, a pull after a pull
        w = held(f, 14, 40, first + 10, shut)
        pull = 0.5 + 0.5 * sin(tau * (f - 34) / 27.0)
        ch['scale_womb'] = ch['scale_womb'] * np.array([1.0 + (0.42 + 0.12 * pull) * w, 1.0 - 0.18 * w, 1.0 + (0.42 + 0.12 * pull) * w])
        ch['scale_belly'] = ch['scale_belly'] * (1.0 + 0.05 * pull * w)
        ch['hang'] = np.clip(ch['hang'] + [-8.0 * pull * w, 0.0], -48, 48)
        for i in range(MOUTHS):
            ch['gape'][i] += (-9.0 * w + 40.0 * held(f, shut - 3, shut + 3, shut + 14, shut + 34))
            ch['lift'][i] += 14.0 * held(f, shut - 3, shut + 3, shut + 12, shut + 30)
        for k in range(4):
            s = (1, -1, 1, -1)[k]
            thrown = held(f, shut - 2, shut + 9, shut + 14, shut + 44)
            for j in range(4):
                ch['rope'][k][j] += np.array([-s * 5.0 * j, -0.5 * j, 0.25 * j]) * w + np.array([s * 3.0 * j, 0.9 * j, 0.55 * j]) * thrown
    a.layer(opens)
    for k, at in ((1, 10), (4, 16), (6, 23)):
        a.step(k, at, at + 13, (0.35, 0.0), high=0.8).step(k, shut + 26 + k, shut + 38 + k, None, high=0.7)
    a.cut(('shub_womb', 0, first), ('shub_womb_burst', first, 70))
    a.mark(hit0=shut, hit1=shut + 6, snd_breath=[4], snd_draw=[34, 61], snd_young=[first - 8], snd_shut=[shut], snd_bleats=[shut + 4])
    return a


def clips():
    out = []
    for stage in (0, 1):
        for make in (ropes, stampede, birth, summon, musk, hoof):
            out += make(stage).clips()
    for make in (roots, bleat, young, womb):
        out += make().clips()
    return out
