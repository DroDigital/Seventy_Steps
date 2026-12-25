"""
What the Daemon Pipers play at whoever comes (src/data/bossMovesLast.ts `pipers_*`; docs/CREATURE_REVIEWS.md §79). None of it is aimed: it is only
that he is standing where it goes. Apart, the first has the phrase's outer notes and the second the one between, late. Together a chord is a chord,
and the second flute answers in its gaps; and the worst they do is to stop.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import daemon_pipers_rig as rig_
from acts import held, of
from daemon_pipers_tune import Tune, creep

SHOTS = {'a': -0.40, 'b': -0.62}  # the slope a flute has when a note is loosed at him
LEVEL = {0: {'a': -30.0, 'b': -34.0}, 1: {'a': 34.0, 'b': 26.0}}  # how far a flute is dipped to lie level, in either half


def drone(stage):
    """W 20, open 20-60, R 33: one note each, a hair apart, for as long as there is breath."""
    n = 93
    a = Tune(of('pipers_drone', stage), n, stage=stage)
    a.keys('swell', (12, 1.9), (20, 1.4), (58, -0.9, 'linear'), (72, 0.5))
    a.keys('lean', (10, (-7, 0, -3)), (22, (9, 0, 2)), (58, (12, 0, -3)), (74, (-2, 0, 0)))
    for s, d in (('a', 0), ('b', 3 * (1 - stage))):
        k = -1.0 if s == 'a' else 1.0
        a.keys('rear_' + s, (10 + d, 0.9), (22 + d, -0.6), (56 + d, -0.8), (74, 0.2))
        a.keys('sway_' + s, (10 + d, (-14, 4 * k, 5 * k)), (22 + d, (9, -7 * k, -4 * k)), (40 + d, (12, -9 * k, 2 * k)), (57 + d, (8, -6 * k, -5 * k)), (76, (-5, 0, 0)))
        a.keys('dip_' + s, (10 + d, (-8, 0, 0)), (24 + d, (0, 0, 0)))
        a.aim(s, (0.16 * k, -0.30, 1.0), (9 + d, 0.0), (22 + d, 0.9), (57 + d, 0.9), (78, 0.0))
    a.keys('paws', (14, 0.0), (60, 0.0), (72, 1.0))

    def hums(f, ch):  # (it is all one trembling column of breath)
        w = held(f, 17, 24, 54, 64)
        for s, p in (('a', 7.0), ('b', 6.0)):
            for i in range(rig_.NECK):
                v = w * (0.10 + 0.05 * sin(tau * (f - 2.0 * i) / p))
                ch[f'scale_neck_{s}{i + 1}'] = ch[f'scale_neck_{s}{i + 1}'] * np.array([1 + v, 1.0, 1 + v])
                ch['neck_' + s][i] += [0.5 * w * sin(tau * (f - 1.5 * i) / p), 0.0, 0.7 * w * sin(tau * (f - 1.5 * i) / (p + 3.0))]
            ch['flute_' + s] += [0.8 * w * sin(tau * f / p), 0.7 * w * sin(tau * f / (p - 2.0)), 0.0]
    a.layer(hums)
    return a.mark(snd_breath=[2], snd_wet=[66])


def phrase(stage, k):
    """Three notes, one after another. The second is the second's, and late."""
    name, n, at, s, o = (('pipers_phrase', 51, 40, 'a', 'b'), ('pipers_phrase_2', 25, 14, 'b', 'a'), ('pipers_phrase_3', 53, 14, 'a', 'b'))[k]
    x = -1.0 if s == 'a' else 1.0
    a = Tune(of(name, stage), n, stage=stage).note(s, at, hard=1.35)
    draw = round(at * 0.60)
    a.keys('swell', (draw, 1.5 if k == 0 else 0.9), (at, -0.7, 'in'), (at + (n - at) * 0.55, 0.15))
    a.keys('lean', (draw, (-8, 2 * x, 5 * x)), (at + 1, (9 + 15 * stage, -3 * x, -4 * x), 'in'), (at + (n - at) * 0.6, (1, 0, 0)))
    a.keys('rear_' + s, (draw, 1.0), (at + 1, 0.0, 'in'), (at + (n - at) * 0.7, 0.1))
    a.keys('sway_' + s, (draw, (-24, 6 * x, 8 * x)), (at + 1, (11, -8 * x, -5 * x), 'in'), (at + (n - at) * 0.6, (2, -2 * x, 0)))
    a.keys('dip_' + s, (draw, (-11, 5 * x, 0)), (at, (0, 0, 0), 'in'))
    a.aim(s, ((0.30 if stage else -0.10) * x, SHOTS[s], 1.0), (draw, 0.0), (at - 1, 1.0, 'in'), (at + 3, 1.0), (at + (n - at) * 0.7, 0.0))
    a.keys('sway_' + o, (at - 4, (-7, 3 * x, -6 * x)), (at + 6, (5, 0, -2 * x)))  # (the other gives way)
    two = [v for v in rig_.ARMS if v[0] == s]
    a.keys('lift_' + two[1], (draw, 0.07), (at - 3, 0.0, 'in'), (at + 1, 0.05, 'out'), (at + (n - at) * 0.5, 0.0))
    return a.mark(loose=[at], **({'snd_breath': [4]} if k == 0 else {}))


def whirl(stage):
    """W 38, open 38-108, R 48: the mass turns under them and they go round, playing. It is the dance they pipe for."""
    n = 156
    a = Tune(of('pipers_whirl', stage), n, stage=stage)
    a.keys('spin', (20, -34.0), (30, -20.0, 'in'), (73, 366.0, 'linear'), (114, 742.0, 'linear'), (124, 760.0, 'out'), (n, 720.0))  # (twice round, and home)
    a.keys('slump', (20, 0.5), (40, -0.7), (104, -0.7), (122, 0.7), (138, -0.1))
    a.keys('lean', (20, (4, 0, -5)), (44, (4, 0, 4)), (74, (-4, 0, -4)), (104, (3, 0, 4)), (122, (-2, 0, -4)))
    for s, d in (('a', 0), ('b', 4)):
        k = -1.0 if s == 'a' else 1.0  # flung out, and behind the turning
        fling = 15.0 if stage else 27.0
        a.keys('sway_' + s, (20 + d, (6, 18, 4 * k)), (40 + d, (4, -38, -fling * k)), (72 + d, (12, -44, -(fling + 6) * k)), (104 + d, (4, -38, -fling * k)), (122 + d, (8, 26, 6 * k)), (138 + d, (-3, -8, -3 * k)))
        a.keys('dip_' + s, (20 + d, (0, 0, 0)), (42 + d, (LEVEL[stage][s] * 0.7 - 34 * stage, 10 * k, 0)), (104 + d, (LEVEL[stage][s] * 0.7 - 34 * stage, 10 * k, 0)), (124 + d, (0, 0, 0)))
        a.keys('rear_' + s, (22 + d, -0.6), (44 + d, 0.7), (102 + d, 0.7), (124 + d, -0.4))
    a.note('a', *range(38, 108, 22), hard=0.9).note('b', *range(49 if not stage else 38, 108, 22), hard=0.9)
    a.keys('paws', (30, 0.4), (110, 0.4))
    a.mark(snd_drag=[8, 118], snd_whirl=[26, 72], snd_wet=[112])
    return creep(a, 0.16, 26, (1.0, 0.2), 0.07)


def chord():
    """W 44, one frame, R 10: the first flute, all its holes at once, and out of the crack."""
    n, at = 55, 44
    a = Tune('pipers_chord', n, stage=1).note('a', at, hard=1.9)
    a.keys('swell', (28, 2.6), (at, -1.2, 'in'), (51, 0.0))
    a.keys('lean', (28, (-12, 6, 5)), (at + 1, (11, -5, -4), 'in'))
    a.keys('rear_a', (28, 1.3), (at + 1, 0.0, 'in'))
    a.keys('sway_a', (28, (-24, 12, 6)), (at + 1, (11, -8, -5), 'in'))
    a.keys('dip_a', (28, (-8, 6, 0)), (at, (0, 0, 0), 'in'))
    a.aim('a', (0.10, -0.30, 1.0), (28, 0.0), (at - 1, 1.0, 'in'), (at + 4, 1.0), (n, 0.0))
    a.keys('sway_b', (32, (-10, 5, 4)), (at + 4, (4, -2, 0)))
    for i, v in enumerate(('a1', 'a2', 'a3')):  # every paw comes off it at once
        a.keys('lift_' + v, (24 + 2 * i, 0.0), (at - 1, 0.0), (at + 2, 0.15 - 0.03 * i, 'out'), (52, 0.02))
    return a.mark(loose=[at], snd_breath=[6], snd_crack=[at - 1])


def chord_2():
    """W 22, one frame, R 40: the second answers, in the gaps of the first."""
    n, at = 63, 22
    a = Tune('pipers_chord_2', n, stage=1).note('b', at, hard=1.7)
    a.keys('swell', (13, 1.8), (at, -1.0, 'in'), (40, 0.3))
    a.keys('lean', (13, (-9, -6, -5)), (at + 1, (10, 5, 4), 'in'), (44, (-2, 0, 0)))
    a.keys('rear_b', (13, 1.1), (at + 1, 0.0, 'in'), (44, 0.2))
    a.keys('sway_b', (13, (-22, -12, -6)), (at + 1, (10, 8, 5), 'in'), (42, (-4, 0, 0)))
    a.keys('dip_b', (13, (-8, -6, 0)), (at, (0, 0, 0), 'in'), (44, (0, 0, 0)))
    a.aim('b', (-0.10, -0.42, 1.0), (13, 0.0), (at - 1, 1.0, 'in'), (at + 5, 1.0), (50, 0.0))
    a.keys('sway_a', (16, (6, 3, 3)), (32, (-5, 0, -3)), (48, (2, 0, 0)))
    for i, v in enumerate(('b1', 'b2')):
        a.keys('lift_' + v, (at - 1, 0.0), (at + 2, 0.15, 'out'), (36 + 5 * i, 0.0))
    return a.mark(loose=[at], snd_wet=[44])


def hush():
    """W 18, one frame, R 30. Both stop. Nothing moves."""
    n = 49
    a = Tune('pipers_hush', n, stage=1)
    a.keys('still', (8, 0.0), (17, 1.0), (38, 1.0), (47, 0.0))
    a.keys('paws', (4, 1.0), (14, 0.0), (40, 0.0), (48, 1.0))
    a.keys('swell', (9, 1.1), (18, -1.3, 'in'), (36, -1.1), (46, 0.1))
    a.keys('slump', (9, 0.0), (19, 0.55, 'in'), (37, 0.5), (47, 0.0))
    a.keys('lean', (9, (-4, 0, 0)), (19, (6, 0, 0), 'in'), (37, (7, 0, 0)))
    for s, d in (('a', 0), ('b', 1)):
        a.keys('sway_' + s, (9 + d, (-12, 0, 0)), (19 + d, (9, 0, 0), 'in'), (37, (11, 0, 0)), (47, (0, 0, 0)))
        a.keys('dip_' + s, (9 + d, (-8, 0, 0)), (20 + d, (26, 0, 0), 'in'), (25 + d, (21, 0, 0)), (37, (23, 0, 0)), (47, (3, 0, 0)))  # (hung before it, not down into it)
        a.keys('rear_' + s, (9 + d, 0.6), (20 + d, -0.7, 'in'), (37, -0.7))
    return a.mark(snd_swallow=[14])


def echo():
    """W 44, one frame, R 46: a note from each, to either side: "aimless waves whose chance combining ..."."""
    n, at = 91, 44
    a = Tune('pipers_echo', n, stage=1).note('a', at, hard=1.6).note('b', at, hard=1.6)
    a.keys('swell', (28, 2.4), (at, -1.0, 'in'), (62, 0.4))
    a.keys('lean', (28, (-7, 0, 0)), (at + 1, (5, 0, 0), 'in'), (64, (-2, 0, 0)))
    for s, k in (('a', -1.0), ('b', 1.0)):  # they turn from one another, as far as they can
        a.keys('sway_' + s, (28, (-14, -12 * k, 8 * k)), (at + 1, (6, 20 * k, -14 * k), 'in'), (56, (4, 14 * k, -9 * k)), (72, (-3, -3 * k, 2 * k)))
        a.aim(s, (k, -0.42, 1.0), (28, 0.0), (at - 1, 1.0, 'in'), (at + 8, 1.0), (72, 0.0))
        a.keys('rear_' + s, (28, 0.9), (at + 1, -0.3, 'in'), (66, 0.1))
    for v in ('a3', 'b2'):
        a.keys('lift_' + v, (at - 1, 0.0), (at + 2, 0.12, 'out'), (60, 0.0))
    return a.mark(loose=[at], snd_breath=[6], snd_wet=[70])


def clips():
    acts = [f(s) for s in (0, 1) for f in (drone, whirl)] + [phrase(s, k) for s in (0, 1) for k in range(3)] + [chord(), chord_2(), hush(), echo()]
    return [c for a in acts for c in a.clips()]
