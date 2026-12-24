"""
What strikes whoever is standing in the rite (src/data/bossMovesLast.ts `ancients_*`; docs/CREATURE_REVIEWS.md §78). None of it is done in anger.
Awake, it regards him, as one regards somebody expected; nods and is chanted to; greets him with the sceptre, and the light goes round with it;
and lets the sceptre down on whoever stands at the foot of the stone. Asleep it does none of this: the sceptre does.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from acts import held, of, ring, smooth
from ancient_ones_rite import HEMS, Rite, stone_beats



def regard(stage):
    """W 30, open 30-60, R 33. The hood turns to him. There is nothing in it."""
    n = 93
    a = Rite(of('ancients_regard', stage), n, stage=stage, sway=0.45)
    if not stage:
        a.keys('nod', (10, (9, -13, -5)), (30, (-13, 5, 13)), (46, (-10, 2, 16)), (60, (-9, -3, 13)), (74, (12, 0, 2)))
        a.keys('lean', (12, (-4, -9, -4)), (30, (10, 4, 5)), (60, (13, 2, 7)), (77, (1, 0, -2)))
        a.keys('go', (12, (0, 0.0, -0.03)), (30, (0, 0.035, 0.03)), (60, (0, 0.04, 0.04)))
        a.keys('grip', (12, (-0.02, 0.0, -0.04)), (32, (-0.05, 0.05, 0.04)), (60, (-0.05, 0.03, 0.05)))
        a.keys('light', (14, -0.25), (32, 0.32), (58, 0.38), (78, -0.05))
        a.mark(snd_cloth=[4, 66], snd_stone=[14])
    else:  # it does not lift its head: the mitre is brought round and points
        a.keys('nod', (13, (5, 9, 9)), (30, (-15, -7, -11)), (45, (-19, -3, -7)), (60, (-17, 2, -9)), (72, (9, 0, 3), 'in'))
        a.keys('lean', (12, (4, 6, 4)), (30, (-8, -5, -5)), (60, (-10, 1, -3)), (74, (4, 0, 1), 'in'))
        a.keys('swell', (12, -0.4), (30, 1.4), (60, 1.6), (74, -0.6))
        a.keys('still', (28, 0.0), (32, 1.0), (58, 1.0), (66, 0.0))
        a.mark(snd_breath=[6], snd_cloth=[70])

    def looks(f, ch):  # the whole of it draws itself together toward him, and hums with it
        w = held(f, 20, 32, 58, 70)
        for i in range(6):
            ch['spine'][i] += [0.0, 0.35 * w * sin(tau * (f - 3 * i) / 7.0), 0.0]
        ch['mitre'][1] += [0.5 * w * sin(tau * f / 6.0), 0.0, 0.5 * w * sin(tau * f / 5.0)]
        ch['cape'] = ch['cape'] + 4.0 * w
    return a.layer(looks)


def chant(stage):
    """W 36, open 36-50, R 33. Chanted and nodded: three nods, each lower, and the sceptre let down on the stone with the last."""
    n = 83
    a = Rite(of('ancients_chant', stage), n, stage=stage, sway=0.25)
    s = 1.0 - 0.62 * stage
    a.keys('nod', (8, (13 * s, 0, 0)), (13, (-3 * s, 0, 0)), (21, (19 * s, 0, 0)), (28, (-9 * s, 0, 0)), (37, (27 * s, 0, 0), 'in'), (50, (21 * s, 0, 0)), (60, (-5 * s, 0, 0)), (70, (5 * s, 0, 0)))
    a.keys('lean', (9, (4 * s, 0, 3)), (14, (-3 * s, 0, 1)), (22, (8 * s, 0, -3)), (30, (-8 * s, 0, 0)), (39, (19 * s, 0, 1), 'in'), (51, (14 * s, 0, 0)), (66, (-3 * s, 0, 0)))
    a.keys('swell', (13, 0.6), (21, 0.0), (30, 1.5), (38, -0.9, 'in'), (54, 0.2))
    a.keys('free', (6, 0.0), (18, 1.0), (52, 1.0), (68, 0.0))
    a.keys('rod', (18, (-3, 0, -3)), (28, (-8, 0, -5)), (36, (1, 0, 1), 'in'), (52, (0, 0, 0)))
    a.keys('grip', (10, (0, 0.03, 0)), (15, (0, 0.0, 0)), (28, (-0.01, 0.17, -0.02)), (36, (0, -0.005 + 0.045 * stage, 0.02), 'in'), (41, (0, 0.01 + 0.04 * stage, 0.02)), (54, (0, 0.015 * stage, 0.0)))  # (asleep it hangs lower, and its foot is on the stone already)
    a.keys('light', (28, -0.35 * (1 - stage)), (38, 0.65 * (1 - stage), 'out'), (54, 0.1 * (1 - stage)))
    a.keys('flare', (28, 0.1), (38, 0.9, 'out'), (54, 0.0))
    a.mark(snd_cloth=[2, 24], snd_thump=[36], snd_breath=[14])
    return stone_beats(a, 36, 1.0)


def _toward(f, ch, bearing, pitch, w):
    """The sceptre dipped toward a bearing (degrees from ahead, + to its left)."""
    b = np.radians(bearing)
    ch['rod'] = np.array([np.degrees(np.arctan2(np.sin(np.radians(pitch)) * np.cos(b), np.cos(np.radians(pitch)))), 0.0, -np.degrees(np.arcsin(np.sin(np.radians(pitch)) * np.sin(b)))])
    ch['free'] = np.array([w])


def arc():
    """W 46, open 46-90, R 35: the light goes out from the sceptre's head and is carried round, from its right to behind its left, with a nod."""
    n = 125
    a = Rite('ancients_arc', n, sway=0.2)
    a.keys('lean', (20, (-7, 13, -4)), (44, (3, -33, -9)), (56, (12, -20, -7)), (72, (14, 22, 2)), (90, (6, 60, 9)), (100, (3, 46, 5)), (112, (-3, 10, -2)))
    a.keys('nod', (18, (-9, 8, 0)), (44, (2, -18, -6)), (66, (22, 4, 0)), (90, (6, 26, 6)), (104, (-6, 10, 0)))
    a.keys('go', (24, (0, 0.03, -0.03)), (46, (0, 0.01, 0.02)), (68, (0, -0.015, 0.03)), (92, (0, 0, 0)))
    a.keys('grip', (22, (0.04, 0.20, -0.10)), (44, (-0.10, 0.14, -0.10)), (58, (0.05, 0.10, 0.18)), (70, (0.36, 0.10, 0.27)), (82, (0.66, 0.13, 0.10)), (90, (0.80, 0.16, -0.10)), (103, (0.40, 0.13, 0.16)), (117, (0.02, 0.02, 0.04)))
    a.keys('light', (30, -0.5), (47, 0.5, 'out'), (90, 0.3), (106, -0.1))

    def carried(f, ch):
        w = held(f, 5, 22, 98, 118)
        bearing = np.interp(f, [0, 22, 44, 46, 90, 94, 112, n], [-40, 10, -62, -60, 120, 128, 40, 0])
        dip = 14.0 * held(f, 6, 22, 24, 34) + 50.0 * held(f, 32, 47, 91, 114)
        _toward(f, ch, bearing, dip, w)
        ch['slide'] = np.array([0.16 * held(f, 30, 46, 92, 112)])
        g = f - 90
        ch['mitre'][1] += [0.0, 0.0, -7.0 * ring(g, 24.0, 10.0) * (1.0 - smooth(110, 122, f))]
        for k in range(3):
            v = held(f, 46, 58, 84, 96)
            ch['drape'][k, 0] += [3.0 * v, -9.0 * v]
            ch['drape'][k, 1] += [4.0 * v, -13.0 * v]
    a.layer(carried)
    a.mark(snd_cloth=[8, 48, 96], snd_stone=[30, 70])
    return a


def sceptre(stage):
    """W 33, open 33-39, R 36: let down on whoever stands at the foot of the stone. A greeting that weighs a hundredweight."""
    n = 75
    a = Rite(of('ancients_sceptre', stage), n, stage=stage, sway=0.0)
    if not stage:
        a.keys('lean', (8, (5, 0, 0)), (24, (-13, -9, 5)), (28, (-14, -10, 5)), (35, (25, 13, -5), 'in'), (42, (28, 14, -5)), (58, (6, 4, 0)))
        a.keys('nod', (24, (-7, 5, 0)), (36, (20, -4, 0), 'in'), (46, (24, -3, 2)), (62, (-4, 0, 0)))
        a.keys('go', (24, (0, 0.03, -0.07)), (35, (0.02, -0.02, 0.08), 'in'), (46, (0.02, -0.02, 0.08)), (62, (0, 0, 0)))
        a.keys('light', (24, -0.3), (36, 0.3, 'out'), (50, 0.0))
    else:  # it slips from the sleeper's lap, and is drawn up again by nobody
        a.keys('lean', (22, (-5, 0, 6)), (29, (-6, 0, 7)), (36, (8, 3, -6), 'in'), (46, (9, 3, -6)), (62, (0, 0, 2)))
        a.keys('nod', (24, (-6, 3, 5)), (37, (6, -2, -6), 'in'), (56, (0, 0, 0)))
        a.keys('still', (24, 0.0), (28, 1.0), (38, 0.0))
    y = 0.10 * stage
    a.keys('grip', (8, (0.0, 0.03, 0.02)), (24, (0.03, 0.30 + y, -0.16)), (28, (0.03, 0.32 + y, -0.17)), (33, (0.14, 0.11 + y, 0.32), 'in'), (36, (0.17, -0.03 + y, 0.40), 'out'), (45, (0.17, -0.05 + y, 0.40)), (58, (0.06, 0.12 + y, 0.12)), (68, (0.0, 0.01, 0.01)))
    a.keys('free', (4, 0.0), (15, 1.0), (60, 1.0), (72, 0.0))
    a.keys('rod', (8, (3, 0, 0)), (24, (-27, 0, -9)), (28, (-30, 0, -10)), (33, (76, 0, 3), 'in'), (36, (103, 0, 5), 'linear'), (39, (109, 0, 5), 'out'), (43, (106, 0, 5)), (47, (107, 0, 5)), (60, (24, 0, -4)), (70, (0, 0, 0)))
    a.keys('slide', (24, 0.0), (33, 0.14, 'in'), (46, 0.17), (60, 0.0))
    a.keys('flare', (28, 0.0), (37, 1.0, 'out'), (52, 0.0))
    a.mark(hit0=[33], hit1=[39], snd_cloth=[6, 48], snd_thump=[37])

    def heavy(f, ch):
        for k in range(3):
            up, fall = held(f, 10, 24, 28, 34), held(f, 31, 36, 42, 58)
            ch['drape'][k, 0] += [10.0 * up - 16.0 * fall, 0.0]
            ch['drape'][k, 1] += [16.0 * up - 24.0 * fall, 0.0]
    a.layer(heavy)
    return stone_beats(a, 37, 0.8)


def pillar():
    """W 50, one frame, R 40. Asleep: the sceptre dips toward him until it is level, and the light goes straight out of it."""
    n = 91
    a = Rite('ancients_pillar', n, stage=1, sway=0.0)
    a.keys('free', (5, 0.0), (20, 1.0), (70, 1.0), (86, 0.0))
    a.keys('rod', (18, (-9, 0, 4)), (26, (-12, 0, 5)), (44, (84, 0, 2)), (49, (90, 0, 1)), (52, (81, 0, 1), 'out'), (57, (91, 0, 1)), (66, (70, 0, 0)), (82, (4, 0, 0)))
    a.keys('grip', (18, (0.02, 0.20, -0.03)), (26, (0.02, 0.24, -0.04)), (44, (0.12, 0.13, 0.20)), (49, (0.13, 0.12, 0.23)), (52, (0.12, 0.14, 0.12), 'out'), (62, (0.12, 0.10, 0.18)), (82, (0.0, 0.02, 0.0)))
    a.keys('slide', (26, 0.0), (46, 0.10), (60, 0.08), (76, 0.0))
    a.keys('lean', (24, (4, 0, 4)), (47, (-3, 5, -5)), (52, (-10, 7, -6), 'out'), (68, (3, 0, 1)))
    a.keys('nod', (26, (5, 2, 3)), (48, (-5, -3, -4)), (53, (-12, -4, -3), 'out'), (66, (7, 0, 2)))
    a.keys('swell', (26, -0.6), (47, 1.6), (53, -0.7, 'out'), (72, 0.0))
    a.keys('flare', (49, 0.0), (53, 1.3, 'out'), (70, 0.0))

    def hums(f, ch):
        w = held(f, 30, 47, 49, 51)
        ch['rod'] = ch['rod'] + np.array([1.2 * sin(tau * f / 5.0), 0.0, 1.0 * sin(tau * f / 4.0)]) * w
        ch['mitre'][1] += [0.6 * w * sin(tau * f / 6.0), 0.0, 0.0]
    a.layer(hums)
    a.mark(snd_breath=[10], snd_cloth=[14, 52], snd_stone=[30])
    return stone_beats(a, 51, 0.7)


def pedestals():
    """W 46, one frame, R 50. Asleep: the sceptre is lifted and let fall on the stone, and other stones answer it."""
    n = 97
    a = Rite('ancients_pedestals', n, stage=1, sway=0.0)
    a.keys('free', (4, 0.0), (18, 1.0), (62, 1.0), (84, 0.0))
    a.keys('rod', (18, (-6, 0, 3)), (32, (-10, 0, 5)), (38, (-11, 0, 5)), (46, (1, 0, 0), 'in'), (62, (0, 0, 0)))
    a.keys('grip', (14, (0.0, 0.05, 0.0)), (32, (0.03, 0.34, -0.03)), (39, (0.03, 0.36, -0.03)), (46, (0.0, -0.005, 0.03), 'in'), (50, (0.0, 0.035, 0.02), 'out'), (55, (0.0, 0.0, 0.02), 'in'), (74, (0, 0, 0)))
    a.keys('lean', (30, (-7, 0, 5)), (39, (-9, 0, 5)), (47, (9, 0, -3), 'in'), (64, (2, 0, 1)))
    a.keys('nod', (30, (-6, 3, 4)), (48, (10, -2, -4), 'in'), (66, (1, 0, 0)))
    a.keys('swell', (36, 1.9), (47, -1.0, 'in'), (72, 0.4))
    a.keys('flare', (44, 0.0), (49, 1.2, 'out'), (66, 0.0))
    a.mark(snd_breath=[12], snd_cloth=[20], snd_thump=[46], snd_stone=[50, 64])

    def answers(f, ch):  # (it stirs with each of the three as it comes up: 14 frames apart)
        for i in range(3):
            j = ring(f - 58 - 13 * i, 12.0, 5.0) * (1.0 - smooth(84, 96, f))
            ch['stone'] = ch['stone'] - [0.0, 0.004 * j, 0.0]
            for k in range(HEMS):
                ch['hem'][k, 1] += [1.2 * max(0.0, j), 0.0]
    a.layer(answers)
    return stone_beats(a, 46, 1.5)


def clips():
    return [c for a in (regard(0), regard(1), chant(0), chant(1), arc(), sceptre(0), sceptre(1), pillar(), pedestals()) for c in a.clips()]
