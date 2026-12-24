"""
One of the Ancient Ones come, gone to sleep, and gone (docs/creature_models/ancient_ones.md). Found, it is one more heap of cloth on a stone, until
the heap sits up straighter, and has a mitre; it greets him, once. At half its strength the swaying slows and stops, the light round its head goes
out, and it is let down into itself until the mitre's point hangs over its knees: "the now drooping and motionless heads". Nothing is torn and there
is no blood. Killed, the rocking stops, and the cloth is left lying over the stone with the mitre on it (src/data/bossDeathsDeep.ts).
"""

from __future__ import annotations

import numpy as np

import ancient_ones_rig as rig_
from acts import held, ring, smooth
from ancient_ones_rite import HEMS, Rite

UP_FROM, SITS, DIPS = 168, 262, 318  # its scene bids it at 0.1 s: the heap stirs under the second caption, the greeting is before the name


def heap(ch, w):
    """Let down to a heap of cloth on the stone, by `w`: no mitre, no sceptre held up, nobody."""
    if w <= 0.0:
        return
    ch['spine'][:, 0] += w * np.array([9.0, 17.0, 23.0, 21.0, 14.0, 8.0])
    ch['head'] = ch['head'] + w * np.array([24.0, 0.0, 8.0])
    ch['seat'] = ch['seat'] + w * np.array([0.0, -0.13, -0.10])
    for i, s in enumerate((0.78, 0.66, 0.58, 0.58, 0.66, 0.80)):
        ch['scale_' + rig_.SPINE[i]] = ch['scale_' + rig_.SPINE[i]] * (1.0 + (np.array([1.12, s, 1.10]) - 1.0) * w)


def arrive():
    n = 420
    a = Rite('arrive', n, sway=1.0)
    a.keys('light', (0, -1.0), (238, -1.0), (300, 0.25), (330, 0.0))
    a.keys('lean', (UP_FROM, (3, 0, 4)), (218, (-5, -6, -5)), (SITS, (-8, 5, 3)), (290, (-2, 0, 0)), (DIPS, (17, 3, 0)), (346, (13, 2, 0)), (384, (0, 0, 0)))
    a.keys('nod', (UP_FROM, (0, 0, 0)), (226, (9, 7, 4)), (SITS + 6, (-14, -6, 0)), (292, (-4, 0, 0)), (DIPS, (21, 0, 0)), (346, (15, 0, 0)), (388, (0, 0, 0)))
    a.keys('go', (UP_FROM, (0, 0, 0)), (SITS, (0, 0.045, 0)), (300, (0, 0, 0)))
    a.keys('knees', (110, (0, 0, 0, 0, 0, 0)), (132, (0, 0, 0, 0.10, 0.05, 0.06)), (160, (0, 0, 0, 0.0, 0.0, 0.0)), (204, (0.08, 0.05, 0.03, 0, 0, 0)), (240, (0, 0, 0, 0, 0, 0)))
    a.keys('free', (0, 1.0), (246, 1.0), (276, 0.0), (296, 0.0), (306, 1.0), (350, 1.0), (384, 0.0))
    a.keys('rod', (0, (74, 0, 58)), (194, (74, 0, 58)), (232, (22, 0, 12)), (258, (-4, 0, -2)), (278, (0, 0, 0)), (304, (-6, 0, 0)), (DIPS, (34, 0, 3)), (346, (28, 0, 3)), (384, (0, 0, 0)))
    a.keys('grip', (0, (0.20, -0.19, -0.20)), (188, (0.20, -0.22, -0.20)), (226, (0.05, 0.0, -0.02)), (256, (0.0, 0.07, 0.0)), (282, (0, 0, 0)), (304, (0, 0.05, -0.02)), (DIPS, (0.05, 0.04, 0.20)), (346, (0.04, 0.03, 0.16)), (384, (0, 0, 0)))
    a.keys('slide', (0, -0.30), (200, -0.30), (250, 0.0), (300, 0.0))
    a.keys('flare', (170, 0.0), (214, 0.5), (250, 0.0), (DIPS, 0.4), (350, 0.0))

    def comes(f, ch):
        w = 1.0 - smooth(UP_FROM, SITS - 14, f)
        heap(ch, w)
        there = smooth(206, 268, f)  # "Upon their cloaked heads there now seemed to rest tall, uncertainly coloured mitres"
        for b, s in (('mitre1', there), ('mitre2', smooth(222, 276, f))):
            ch['scale_' + b] = np.array([0.10 + 0.90 * s, 0.03 + 0.97 * s, 0.10 + 0.90 * s])
        ch['tall'] = np.array([0.03 + 0.97 * there])
        j = ring(f - 58, 60.0, 40.0) * 0.6 + ring(f - 126, 50.0, 30.0)  # (something settles in the heap)
        for i in range(6):
            ch['spine'][i] += [1.4 * j * w, 0.0, 1.8 * j * w * (1 if i % 2 else -1)]
    a.layer(comes)
    a.mark(snd_cloth=[52, 122, 176, 236, 306], snd_stone=[8, 256], snd_breath=[150], rises=[0], whole=[12])
    return a


def phase():
    """To sleep. Two seconds and a little."""
    n = 144
    a = Rite('phase', n, stage=0, to=1, sway=1.0)
    a.keys('lean', (14, (-6, 0, 6)), (42, (3, 0, -7)), (66, (-4, 0, 3)), (84, (0, 0, 0)), (104, (9, 0, 2), 'in'), (118, (-2, 0, -1)), (130, (1, 0, 0)))
    a.keys('nod', (14, (-7, 0, 3)), (40, (5, 0, -4)), (62, (-10, 0, 0)), (92, (-4, 0, 0)), (106, (16, 0, 3), 'in'), (118, (-5, 0, -2)), (130, (2, 0, 0)))
    a.keys('light', (10, 0.35), (30, 0.0), (44, 0.18), (60, -0.15), (74, 0.0))
    a.keys('swell', (64, 2.2), (104, -1.3, 'in'), (126, 0.5))
    a.keys('grip', (62, (0.0, 0.05, 0.0)), (104, (0.0, -0.06, 0.03), 'in'), (120, (0, 0.01, 0)))
    a.keys('still', (50, 0.0), (90, 0.8), (112, 0.0))
    a.keys('flare', (96, 0.0), (108, 1.0, 'out'), (128, 0.0))

    def lets_go(f, ch):  # from the crown down: the hood first, the seat last; it is let down in itself, not thrown
        j = ring(f - 104, 22.0, 9.0) * (1.0 - smooth(130, n, f))
        ch['seat'] = ch['seat'] - [0.0, 0.020 * j, 0.0]
        for i in range(6):
            s = 1.0 - 0.10 * held(f, 84, 104, 106, 126) - 0.05 * j
            ch['scale_' + rig_.SPINE[i]] = ch['scale_' + rig_.SPINE[i]] * np.array([2.0 - s, s, 2.0 - s])
        for k in range(HEMS):
            ch['hem'][k, 1] += [7.0 * max(0.0, ring(f - 105 - 0.8 * min(k, HEMS - k), 24.0, 10.0)) * (1.0 - smooth(130, n, f)), 0.0]
    a.layer(lets_go)
    a.mark(swap=[116], snd_cloth=[16, 84], snd_breath=[52], snd_slump=[100], snd_stone=[106])
    return a


def death():
    """The rocking stops. There was nobody in it."""
    n = 80
    a = Rite('death', n, stage=1, home=False, sway=0.0)
    a.keys('lean', (9, (-22, 0, 9), 'out'), (18, (-25, 0, 11)), (40, (14, 0, 4), 'in'), (52, (9, 0, 2)), (n, (11, 0, 2)))
    a.keys('nod', (10, (-34, 0, 5), 'out'), (18, (-38, 0, 6)), (42, (8, 0, 14), 'in'), (n, (12, 0, 20)))
    a.keys('free', (10, 0.0), (22, 1.0), (n, 1.0))
    a.keys('rod', (16, (8, 0, 8)), (26, (18, 0, 24)), (44, (52, 0, 74), 'in'), (49, (50, 0, 71)), (55, (52, 0, 75)), (n, (52, 0, 75)))
    a.keys('grip', (12, (0.0, 0.05, 0.0), 'out'), (28, (-0.02, -0.12, 0.05)), (44, (0.02, -0.56, 0.06), 'in'), (n, (0.02, -0.58, 0.06)))
    a.keys('slide', (22, 0.0), (44, -0.25), (n, -0.27))
    a.keys('flare', (30, 0.0), (42, 1.6, 'out'), (60, 0.0), (n, 0.0))

    def emptied(f, ch):
        w = smooth(17, 42, f)
        heap(ch, 0.95 * w)
        more = smooth(20, 60, f)
        for i in range(6):
            ch['scale_' + rig_.SPINE[i]] = ch['scale_' + rig_.SPINE[i]] * np.array([1.0 + 0.10 * more, 1.0 - 0.34 * more, 1.0 + 0.08 * more])
        ch['mitre'][0] += [0.0, 0.0, 14.0 * smooth(38, 48, f) - 5.0 * ring(f - 46, 15.0, 7.0)]
        for k in range(HEMS):
            ch['hem'][k, 1] += [9.0 * max(0.0, ring(f - 41 - 0.8 * min(k, HEMS - k), 24.0, 11.0)), 0.0]
    a.layer(emptied)
    a.mark(snd_breath=[4], snd_slump=[38], snd_cloth=[20, 52], snd_thump=[45])
    return a


def clips():
    return [c for a in (arrive(), phase(), death()) for c in a.clips()]
