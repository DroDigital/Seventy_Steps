"""
How the window opens, and who comes to it (docs/creature_models/zann_window_thing.md, Phase 19b). It is shut when you see it, its curtains drawn and
a light behind them that is no lamp; then the wind has the shutter, the leaves burst in, the light is gone and there is nothing out there at all. At
half its strength something pale is seen far down in it, nodding in time, and grows, and is an old man on a chair with his back to you; the chair
is set down in the window; and he is turned round, and his eyes are open.
"""

from __future__ import annotations

from math import sin

import numpy as np

import zann_kit as kit
import zann_rig as rig
from zann_blows import _jolt
from zann_kit import FAR, breathing, begun, held, path, rest, rung, sheet, shot, smooth

SHUT = 6  # by this frame it is shut
GUST = 72  # the scene's gust, 1.2 seconds in (data/cutscenesMore.ts)
WAIL = 216
NAMED = 348


def arrive():
    n = 430
    c = shot('arrive', n, 0, windL=[(1, 0.0), (GUST - 26, 0.03), (GUST - 8, -0.14), (GUST + 7, 2.5, 'out'), (GUST + 40, 1.9), (GUST + 74, 1.2), (WAIL - 20, 1.3), (WAIL + 16, 0.3), (WAIL + 50, -0.55), (NAMED - 40, -0.35), (NAMED - 6, 0.2), (NAMED + 16, 1.4), (n - 22, 0.62)],
             windR=[(1, 0.0), (GUST - 24, -0.02), (GUST - 7, -0.18), (GUST + 6, 2.6, 'out'), (GUST + 44, 1.7), (GUST + 80, 1.3), (WAIL - 16, 1.0), (WAIL + 18, 0.2), (WAIL + 54, -0.7), (NAMED - 40, -0.4), (NAMED - 4, 0.3), (NAMED + 18, 1.2), (n - 22, 0.62)],
             flutter=[(1, 0.10), (GUST - 20, 0.16), (GUST + 4, 1.3), (GUST + 90, 1.0)], parted=[(1, 0.0), (GUST - 2, 0.0), (GUST + 9, 0.95, 'out'), (GUST + 60, 1.05), (NAMED, 0.9), (n - 20, 0.62)],
             dark=[(1, (1.0, 0, 0)), (24, (0.75, 0, 0)), (44, (1.0, 0, 0)), (GUST - 6, (1.25, 0, 0)), (GUST, (1.5, 0, 0.6)), (GUST + 5, (0.0, 0, 1.6), 'snap'), (GUST + 22, (0, 0, 0.1)), (WAIL - 4, (0, 0, 0)), (WAIL + 2, (0, 0, 0.8), 'snap'), (WAIL + 26, (0, 0, 0)), (NAMED - 12, (0, 0, 0)), (NAMED, (0, 0, 1.4), 'snap'), (NAMED + 34, (0, 0, 0.1)), (NAMED + 50, (0, 0, 0))],
             caseL=[(1, 0.0), (GUST - 9, 0.0), (GUST - 3, 5.0), (GUST + 7, 167.0, 'out'), (GUST + 16, 139.0), (GUST + 27, 152.0), (GUST + 46, 140.0), (WAIL + 40, 112.0), (NAMED, 126.0), (NAMED + 14, 146.0)],
             caseR=[(1, 0.0), (GUST - 7, 0.0), (GUST - 1, 4.0), (GUST + 9, 165.0, 'out'), (GUST + 19, 132.0), (GUST + 30, 146.0), (GUST + 50, 131.0), (WAIL + 44, 98.0), (NAMED, 116.0), (NAMED + 16, 138.0)],
             music=[(1, 0.0), (GUST - 30, 0.12), (GUST - 4, 0.3), (GUST + 6, 0.0), (WAIL - 6, 0.0), (WAIL + 10, 1.1), (WAIL + 70, 0.8), (NAMED - 14, 0.5), (NAMED, 1.4, 'snap'), (NAMED + 40, 0.4), (n - 14, 0.0)], shake=[(GUST, 0.0), (WAIL + 10, 1.4), (WAIL + 70, 1.0), (NAMED, 2.2), (NAMED + 40, 0.3), (n - 14, 0.0)],
             over=[(1, 0.0), (GUST + 6, 0.0), (GUST + 60, 0.5), (WAIL + 40, 0.2), (NAMED - 6, 0.6), (NAMED + 16, 1.1), (n - 16, 0.35)])
    for name in ('windL', 'windR', 'flutter', 'parted', 'dark', 'caseL', 'caseR', 'music', 'over'):  # (it is shut before there is anything to see: the first frames go from the pose it is carried in)
        first = min((k for k in c.keys[name] if k[0] > 0), key=lambda k: k[0])
        c.keys[name] = [k for k in c.keys[name] if k[0] != 1] + [(float(SHUT), first[1], 'linear')]
    rattles = path((0, 0.0), (GUST - 34, 0.3), (GUST - 9, 1.0), (GUST - 7, 0.0), (n, 0.0))

    def layer(f, ch):
        k = float(rattles(f)[0])
        flap = 7.0 * k * max(0.0, sin(0.71 * f)) + 3.0 * k * max(0.0, sin(1.13 * f + 1.0))  # (it is tried, and tried again, before it goes)
        gone = smooth(GUST - 7, GUST + 5, f) ** 1.6
        closed = min(1.0, f / SHUT)
        ch['shut'] = np.array([kit.AWAY * (1.0 - closed) + (2.0 + flap + (kit.AWAY + 9.0 * rung(f - GUST - 4, 34, 16) - 2.0) * gone) * closed])
        ch.add('caseL', (0.5 * flap,)).add('caseR', (0.35 * flap,)).add('frame_rot', (0.03 * flap, 0.0, 0.05 * flap))
        for s in range(rig.PAGES):  # (they are up off the floor with the gust, and one after another go round; as it ends they are where their own loop begins)
            sheet(ch, s, begun(s) + (f - n) / kit.WAY - 0.16 * (1.0 - smooth(GUST, n, f)) ** 2, smooth(GUST + 2 + 7 * s, GUST + 16 + 7 * s, f))
    c.layer(layer)
    lean = path((0, (0, 0, 0)), (GUST - 6, (-1.5, 0, 0)), (GUST + 6, (6.5, 0, 0), 'out'), (GUST + 30, (1.0, 0, 0)), (WAIL, (0, 0, 0)), (WAIL + 40, (-4.0, 1.0, 1.6)), (NAMED - 8, (-5.0, 0, -1.0)), (NAMED + 10, (5.0, 0, 0), 'out'), (n - 16, (0, 0, 0)))
    c.layer(lambda f, ch: ch.add('frame_rot', lean(f)))
    _jolt(_jolt(c, GUST + 6, 2.2, 0.02, 2.0), NAMED, 1.4, 0.0, 1.0)
    c.mark(whole=10, snd_creak=[20, WAIL + 30], snd_shutter=[GUST - 40, GUST - 20, GUST + 2], snd_glass=GUST + 6, snd_paper=[GUST + 12, GUST + 60], snd_west=[NAMED + 30])
    return breathing(c, 0, 0.6)


SEEN, SET, ROUND = 18, 124, (138, 172)  # the frames at which he is first seen, his chair is set down, and he is turned round


def phase():
    n = 214
    c = shot('phase', n, 0, windL=[(12, -0.3), (40, -0.9), (SET - 12, -1.2), (SET + 5, 1.5, 'out'), (ROUND[0] + 4, 0.2), (ROUND[1], 2.2, 'out'), (n - 16, 0.7)], windR=[(10, -0.4), (44, -1.0), (SET - 10, -1.1), (SET + 6, 1.7, 'out'), (ROUND[0] + 6, 0.1), (ROUND[1] + 2, 2.0, 'out'), (n - 16, 0.6)],
             music=[(10, 0.3), (50, 0.7), (SET - 6, 1.2), (SET + 8, 0.6), (ROUND[1], 1.5), (n - 12, 0.42)], shake=[(20, 0.4), (SET, 1.6), (SET + 12, 0.4), (ROUND[1], 2.6), (n - 12, 0.0)],
             dark=[(SEEN - 6, (0, 0, 0)), (SEEN + 4, (0, 0, 1.0)), (SEEN + 26, (0, 0, 0.45)), (SEEN + 44, (0, 0, 0.9)), (SET - 30, (0, 0, 0.35)), (SET, (0, 0, 0.7)), (ROUND[0], (0, 0, 0.1)), (ROUND[1] - 6, (0, 0, 0.2)), (ROUND[1] + 2, (0, 0, 1.5), 'snap'), (n - 14, (0, 0, 0))],
             caseL=[(30, 120.0), (SET - 8, 112.0), (SET + 6, 158.0, 'out'), (ROUND[1], 163.0), (n - 12, 140.0)], caseR=[(34, 108.0), (SET - 8, 100.0), (SET + 8, 154.0, 'out'), (ROUND[1], 160.0), (n - 12, 130.0)],
             parted=[(26, 0.95), (SET, 1.1), (n - 20, 1.05)], over=[(20, 0.05), (SET - 14, 0.0), (SET + 8, 1.3, 'out'), (n - 20, 0.5)])
    end = rest(1)
    for name in ('music', 'parted', 'over', 'windL', 'windR', 'caseL', 'caseR'):
        c.keys[name] = [k for k in c.keys[name] if k[0] < n] + [(float(n), np.ravel(np.asarray(end[name], float)), 'cr')]
    comes = path((SEEN - 4, FAR), (SEEN + 30, (0.30, -0.42, -9.2)), (SEEN + 62, (0.10, -0.24, -5.0)), (SET - 14, (0.0, 0.05, -1.35)), (SET - 6, (0.0, 0.085, -0.72)), (SET, (0.0, 0.0, -0.46), 'in'), (ROUND[0], (0.0, 0.0, -0.46)),
                 (ROUND[0] + 14, (0.02, 0.035, -0.36)), (ROUND[1], (0.0, 0.0, 0.0), 'smooth'))
    yaw = path((ROUND[0] - 2, 180.0), (ROUND[1], 0.0, 'smooth'))

    def layer(f, ch):
        late = rung(f - SET, 20, 8)
        ch['size_man'] = np.array([smooth(SEEN - 6, SEEN + 4, f)])
        ch['seat'] = comes(f) + [0.0, 0.05 * sin(0.105 * f) * (1.0 - smooth(SEEN + 30, SET - 20, f)), 0.0]
        turn = held(f, ROUND[0], ROUND[0] + 12, ROUND[1] - 8, ROUND[1] + 2)
        ch['seat_rot'] = np.array([4.0 * late, float(yaw(f)[0]), 6.0 * turn * sin(0.5 * (f - ROUND[0])) + 5.0 * sin(0.09 * f) * (1.0 - smooth(SET - 30, SET - 4, f))])
        ch.add('hips_rot', (7.0 * late, 0.0, 0.0)).add('head', (12.0 * late, 0.0, 0.0))
    c.layer(layer)
    # he is a dead weight on the chair as it is turned: his head is left behind, comes round last, and comes up, and he looks
    trunk = path((ROUND[0], (0, 0, 0)), (ROUND[0] + 14, (3, -14, 5)), (ROUND[1] - 4, (2, -9, 3)), (ROUND[1] + 7, (-3, 7, -4)), (ROUND[1] + 18, (0, 0, 0)), (n, (0, 0, 0)))
    head = path((ROUND[0], (0, 0, 0)), (ROUND[0] + 16, (9, -30, 9)), (ROUND[1], (14, -24, 12)), (ROUND[1] + 10, (-12, 14, -8), 'out'), (ROUND[1] + 26, (-16, 6, 0)), (n - 6, (-2, 0, 0)), (n, (0, 0, 0)))
    c.layer(lambda f, ch: ch.add('spine', trunk(f)).add('chest', 0.7 * trunk(f)).add('head', head(f)).add('neck', 0.3 * head(f)))
    lean = path((0, (0, 0, 0)), (50, (-3.5, 0, 1.0)), (SET - 6, (-6.0, 0, -1.0)), (SET + 4, (4.0, 0, 0), 'out'), (ROUND[0] + 6, (-1.0, 0, 0)), (ROUND[1] + 4, (4.5, 0, 0), 'out'), (n - 12, (0, 0, 0)))
    c.layer(lambda f, ch: ch.add('frame_rot', lean(f)))
    _jolt(_jolt(c, SET, 1.8, 0.016, 1.4), ROUND[1], 1.2, 0.006, -1.0)
    from zann_life import shutter
    shutter(c, SET + 1)
    c.mark(whole=10, swap=n - 26, snd_viol=2, snd_west=SEEN, snd_chair=SET, snd_shutter=SET + 2, snd_creak=ROUND[0], snd_string=ROUND[1], snd_glass=ROUND[1] + 3)
    return breathing(c, 1, 0.8, per=46.0, vigour=lambda f: smooth(0, SEEN - 6, f) + 0.35 * held(f, 0, 30, SET, n - 30) - 0.8 * held(f, ROUND[0], ROUND[0] + 8, ROUND[1] - 6, ROUND[1] + 8))


def clips(sk, mod):
    return [arrive(), phase()]
