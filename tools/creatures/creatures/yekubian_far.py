"""
What the Yekubian does with its box from afar (docs/creature_models/yekubian.md, Phase 18a: "It comes on without haste, upright, holding out
something bright for you to look at, clicking like a clock"). The spark: it lifts the box and leans out behind it as far as its arms go, and
the front pair of hands plucks at the edge of it, one claw after another, like a harp; at the last note all of it goes still, and the thread of
blue lightning leaves the bright plate and throws the box back in its hands. The mirror: it tumbles the box right over between the two palms
that hold it until the bright plate comes up to you, and holds it there in one place while the length behind it goes on weaving, the front hands
framing it and the blank disc bowed over it. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import yekubian_life as life
import yekubian_rig as rig_
from keykit import Clip
from motion import wander
from yekubian_life import MOVES, bump, held, rung, smooth
from yekubian_rig import HIND, SPIKES, UP
from yekubian_ways import aimed, bent, closed, path, posed, poses, trailed

PLUCKS = ((17, 'R'), (24, 'L'), (31, 'R'), (37, 'L'), (42, 'R'))  # when each hand plucks the box's edge


def _tuned(ch, f, start, end, by=1.0):
    """The spikes laid back one after another round the ring, like strings drawn tight, and let up the same way."""
    for k in range(SPIKES):
        t = f - 0.9 * k
        ch.add(f'spk{k}', (by * 46.0 * held(t, start, start + 6, end, end + 12), 0.0))
        ch.add(f'spt{k}', (by * -14.0 * held(t - 2.0, start, start + 6, end, end + 12), 0.0))


def spark(sk, mod):
    move = MOVES['yekub_spark']
    n, fires = move['frames'], 48
    c = Clip('yekub_spark', n, base=life.rest())
    c.mark(loose=fires)
    poser = mod.poser(sk)
    none = [(0, 0, 0)] * 6
    held_out = [(0.3, 0, 0), (10, 0, 0), (-3.5, 0, 0), (2, 0, 0), (3, 0, 0), (2, 0, 0)]
    up = poses(UP, (0, none), (11, [(-6, 2, 1), (-7, 2, 1), (-4, 2, 1), (1, 1, 1), (3, 0, 1), (3, -1, 1)]), (37, held_out), (45, [(-1, 0, 0), (8, 0, 0), (-4, 0, 0), (1, 0, 0), (2, 0, 0), (2, 0, 0)]),
               (48, held_out, 'out'), (53, [(-6, 1, 0), (1, 1, 0), (-6, 0, 1), (2, -1, 1), (6, -2, 0), (8, -3, 0)], 'out'), (64, [(1, 0, 0), (6, 0, 0), (-1, 0, 0), (1, 0, 0), (0, 0, 0), (-2, 0, 0)]),
               (82, none))
    disc = path((0, (0, 0, 0)), (12, (10, 13, 12)), (24, (7, -8, -9)), (36, (3, 5, 6)), (46, (-2, 0, 0)), (53, (-13, -4, -3), 'out'), (66, (3, 3, 3)), (86, (0, 0, 0)))
    root = path((0, (0, 0, 0)), (11, (0, 0.0, -0.055)), (37, (0, 0.011, 0.184)), (45, (0, 0.006, 0.160)), (48, (0, 0.011, 0.186), 'out'), (54, (0, 0.0, 0.085), 'out'), (66, (0, 0.0, 0.070)), (86, (0, 0, 0)))
    tilt = path((0, 0.0), (37, 2.7), (52, 0.5), (84, 0.0))
    box = path((0, (0, 0, 0)), (10, (0, -0.03, -0.045)), (24, (0, 0.17, 0.030), 'cr'), (37, (0, 0.336, 0.077), 'cr'), (45, (0, 0.326, 0.052)), (48, (0, 0.338, 0.078), 'out'),
               (52, (0, 0.255, 0.020), 'out'), (60, (0, 0.175, 0.045)), (70, (0, 0.08, 0.03)), (84, (0, 0, 0)))
    shows = path((0, (0, 0, 0)), (10, (-12, 6, 3)), (24, (4, -7, -4)), (37, (14.1, 3, 0)), (48, (14.1, 5, 0)), (52, (-24, 9, -7), 'out'), (62, (13, -3, 3)), (72, (-3, 1, -1)), (84, (0, 0, 0)))
    ways = {'R': path((0, (-0.30, 1.12, 0.655)), (10, (-0.42, 1.18, 0.46), 'cr'), (17, (-0.27, 1.19, 0.64), 'cr'), (31, (-0.25, 1.29, 0.80), 'cr'), (42, (-0.24, 1.30, 0.88), 'cr'), (47.5, (-0.26, 1.31, 0.83)),
                      (53, (-0.56, 1.42, 0.50), 'out'), (64, (-0.48, 1.26, 0.60)), (82, (-0.31, 1.12, 0.655))),
            'L': path((0, (0.30, 1.12, 0.655)), (13, (0.44, 1.11, 0.48), 'cr'), (24, (0.29, 1.21, 0.70), 'cr'), (37, (0.27, 1.28, 0.86), 'cr'), (47.5, (0.29, 1.29, 0.82)),
                      (54, (0.60, 1.33, 0.44), 'out'), (67, (0.45, 1.17, 0.62)), (86, (0.31, 1.12, 0.655)))}
    share = {'R': path((2, 0.0), (11, 1.0), (62, 1.0), (82, 0.0)), 'L': path((4, 0.0), (14, 1.0), (65, 1.0), (86, 0.0))}
    palms = {'R': path((8, (0.5, -0.7, 0.4)), (20, (0.35, -0.92, 0.10)), (47, (0.40, -0.90, 0.10)), (54, (0.45, 0.0, 0.89)), (80, (0.6, -0.5, 0.4))),
             'L': path((10, (-0.5, -0.7, 0.4)), (22, (-0.35, -0.92, 0.10)), (47, (-0.40, -0.90, 0.10)), (55, (-0.45, 0.10, 0.88)), (82, (-0.6, -0.5, 0.4)))}

    def goes(f, ch):
        posed(ch, f, UP, up, 0.0)
        trailed(ch, f, path((0, (0, 0, 0)), (12, (2, 9, 0)), (26, (0, -8, 0)), (38, (-2, 3, 0)), (48, (-2, -4, 0)), (55, (3, 7, 0), 'out'), (68, (0, -4, 0)), (82, (0, 0, 0))))
        ch.add('look', disc(f))
        ch.add('level', (0.30 * held(f, 2, 16, 62, 84),))
        ch.add('root', root(f))
        ch.add('root_rot', (float(tilt(f)[0]), 0.0, 0.0))
        still = held(f, 42, 45, 47, 49)  # (everything stops before the last note)
        ch.add('box', box(f))
        ch.add('box_rot', shows(f))
        ch.add('box', 0.0035 * held(f, 14, 38, 47, 48.5) * np.array([sin(tau * f / 3.7), sin(tau * f / 4.9), 0.0]))
        for s in ('R', 'L'):
            o = rig_.sign(s)
            aimed(ch, f, poser, s, ways[s], share[s], palms[s])
            ch.add('elbow' + s, np.array([o * 0.55, 0.75, -0.25]) * held(f, 6, 18, 48, 70))
            ch.add('flex' + s, (22.0 * held(f, 10, 18, 46, 49) - 30.0 * held(f, 48, 52, 58, 78),))
            closed(ch, s, 14.0 * held(f, 8, 16, 45, 48) - 15.0 * held(f, 48, 51, 58, 78))
        for at, s in PLUCKS:  # (the claw hooked under the edge and let fly)
            hook, fly = bump(f, at - 5, at + 1), held(f, at, at + 1.5, at + 2, at + 8)
            closed(ch, s, 22.0 * hook - 26.0 * fly, 10.0 * hook - 10.0 * fly)
            ch.add('flex' + s, (9.0 * hook - 24.0 * fly,))
            ch.add('wrist' + s, np.array([0.0, -0.016 * hook + 0.042 * fly, -0.020 * fly]))
            ch.add('box_rot', (2.2 * rung(f - at, 7.0, 5.0), 0.0, 1.6 * rung(f - at, 6.0, 5.0) * (1 if s == 'R' else -1)))
            life.shiver(ch, f, at, 6.5, 1.0 - still)
        _tuned(ch, f, 1, 40, 0.75)
        life.runs(ch, f, 48.5, tuple(reversed(UP)), [(-5, 1, 0), (-4, 1, 1), (-2, 0, 1), (2, 0, 0), (3, 0, 0), (2, 0, 0)], 1.2, 17.0, 7.0, 1.0 - smooth(70, 86, f))
        life.runs(ch, f, 50.0, HIND, [(2, 1, 0), (2, 2, 0), (2, 3, 0), (0, 2, 0), (-2, -2, 0), (-3, -4, 0), (-4, -5, 0)], 1.3, 19.0, 8.0, 1.0 - smooth(70, 86, f))
        life.shiver(ch, f, 48.0, 24.0, 1.0 - smooth(68, 86, f))
        for j in range(life.CILS):
            ch.add(f'cil{j}', (30.0 * held(f, 26 + j % 4, 42, 46, 48) - 34.0 * held(f, 47.5, 50, 55, 74), 0.0))
        life.mouth(ch, -0.75 * held(f, 8, 40, 47, 48.5) + 0.85 * held(f, 47.5, 50, 54, 74))
        life.raised(ch, f, 6, 34, 4.0, hold=10.0)
        ch.add('fan_open', (0.5 * held(f, 30, 46, 52, 76),))
        for i, name in enumerate(UP):
            life.swell(ch, name, 0.07 * held(f, 24, 44, 47, 49) - 0.09 * bump(f - 0.7 * (5 - i), 47, 58))
    c.layer(goes)
    c.layer(lambda f, ch, more=life.alive(n, 0.9, 0.9): None if 43 <= f <= 48 else more(f, ch))
    return c


HOVERS = (0.0, 1.070, 0.785)  # where in the model it holds the mirror, whatever the length behind it does


def mirror(sk, mod):
    move = MOVES['yekub_mirror']
    n = move['frames']
    c = Clip('yekub_mirror', n, base=life.rest())
    poser = mod.poser(sk)
    bow = path((0, (0, 0, 0)), (12, (-7, 6, -3)), (30, (3, -5, 3)), (46, (9, 1, 0)), (54, (8, -9, 6)), (63, (10, 2, -1)), (71, (8, 10, -7)), (80, (4, 2, 0)), (92, (-3, -2, 1)), (102, (0, 0, 0)))
    disc = path((0, (0, 0, 0)), (11, (24, 8, 6)), (28, (30, -7, -5)), (44, (24, 0, 0)), (54, (17, 7, 6)), (64, (12, -2, -2)), (73, (19, -8, -7)), (84, (22, 0, 2)), (104, (0, 0, 0)))
    box = path((0, (0, 0, 0)), (9, (0, -0.035, -0.040)), (22, (0, 0.11, 0.100), 'cr'), (34, (0, 0.19, 0.125), 'cr'), (46, (0, 0.24, 0.115), 'cr'), (78, (0, 0.24, 0.115)), (90, (0, 0.09, 0.060)), (104, (0, 0, 0)))
    spin = path((8, 0.0), (15, 13.0), (24, -78.0, 'in'), (31, -205.0, 'linear'), (38, -318.0, 'cr'), (44, -372.0, 'cr'), (49, -356.0), (54, -360.0))
    level = path((0, (0, 0, 0)), (12, (6, 5, 4)), (46, (17, 0, 0)), (78, (17, 0, 0)), (88, (-5, 4, -3)), (104, (0, 0, 0)))
    ways = {'R': path((0, (-0.30, 1.12, 0.655)), (14, (-0.50, 1.10, 0.52), 'cr'), (34, (-0.50, 1.28, 0.58), 'cr'), (46, (-0.44, 1.33, 0.70), 'cr'), (60, (-0.47, 1.28, 0.72), 'cr'),
                      (74, (-0.42, 1.36, 0.69), 'cr'), (90, (-0.42, 1.20, 0.56), 'cr'), (103, (-0.31, 1.12, 0.65), 'cr')),
            'L': path((0, (0.30, 1.12, 0.655)), (17, (0.52, 1.02, 0.50), 'cr'), (37, (0.52, 1.17, 0.58), 'cr'), (49, (0.46, 1.24, 0.73), 'cr'), (62, (0.44, 1.33, 0.71), 'cr'),
                      (76, (0.48, 1.22, 0.72), 'cr'), (93, (0.45, 1.12, 0.55), 'cr'), (106, (0.31, 1.12, 0.65), 'cr'))}
    share = {'R': path((3, 0.0), (15, 1.0), (84, 1.0), (103, 0.0)), 'L': path((6, 0.0), (18, 1.0), (87, 1.0), (106, 0.0))}
    palms = {'R': path((10, (0.7, -0.3, 0.5)), (34, (0.90, -0.25, 0.30)), (46, (0.86, -0.45, -0.20)), (78, (0.86, -0.45, -0.20)), (100, (0.7, -0.4, 0.4))),
             'L': path((12, (-0.7, -0.3, 0.5)), (36, (-0.90, -0.15, 0.30)), (48, (-0.90, -0.35, -0.20)), (78, (-0.90, -0.35, -0.20)), (102, (-0.7, -0.4, 0.4)))}

    def goes(f, ch):
        bent(ch, f, bow, 1.1)
        trailed(ch, f, path((0, (0, 0, 0)), (13, (0, -9, 0)), (31, (0, 11, 0)), (47, (0, -8, 0)), (60, (0, 12, 0)), (73, (0, -11, 0)), (86, (0, 6, 0)), (100, (0, 0, 0))))
        ch.add('look', disc(f))
        ch.add('level', (0.30 * held(f, 2, 14, 80, 102),))
        ch.add('root', path((0, (0, 0, 0)), (12, (0, 0, -0.045)), (46, (0, 0.0, 0.110)), (78, (0, 0.0, 0.110)), (100, (0, 0, 0)))(f))
        ch.add('box', box(f))
        ch.add('box_rot', level(f))
        ch.add('box_spin', spin(f))
        fixed = held(f, 40, 50, 74, 84)
        still = np.array([0.006 * sin(tau * f / 41.0), 0.009 * sin(tau * f / 33.0 + 0.7), 0.0])
        ch.add('lost', (fixed,))
        ch['fell'] = np.asarray(HOVERS, float) + still
        ch['fell_rot'] = np.array([19.0 + 1.6 * sin(tau * f / 37.0), 6.0 + 2.2 * sin(tau * f / 45.0 + 1.0), 1.2 * sin(tau * f / 29.0)])
        for i, s in enumerate(('R', 'L')):
            o = rig_.sign(s)
            aimed(ch, f, poser, s, ways[s], share[s], palms[s])
            ch.add('elbow' + s, np.array([o * 0.60, -0.10, -0.15]) * held(f, 8, 30, 78, 100))
            ch.add('flex' + s, (-14.0 * held(f, 10, 26, 40, 50) + 16.0 * held(f, 42, 54, 74, 92) + 7.0 * sin(tau * f / 17.0 + 2 * i) * held(f, 44, 54, 72, 82),))
            closed(ch, s, -10.0 * held(f, 8, 24, 40, 50) + (12.0 + 13.0 * sin(tau * f / 15.0 + 2.3 * i)) * held(f, 44, 54, 72, 88))
        _tuned(ch, f, 8, 70)
        for k in range(SPIKES):  # (they rise again and click, one after another, while it holds you)
            life.clicked(ch, k, f - 50 - 1.9 * k, -26.0, hold=5.0, back=12.0)
        life.raised(ch, f, 10, 40, 5.0, hold=20.0)
        gaze = held(f, 44, 54, 74, 88)
        life.mouth(ch, 0.45 * bump(f, 8, 30) + (0.35 + 0.35 * wander(f / 52.0, 2, 0.4)) * gaze)
        for j in range(life.CILS):
            ch.add(f'cil{j}', (18.0 * gaze, 0.0))
        for i, name in enumerate(UP):
            life.swell(ch, name, 0.05 * gaze * sin(tau * (f / 26.0 - 0.1 * i)))
        ch.add('fan_open', (0.45 * gaze,))
        life.shiver(ch, f, 45.0, 6.0, 1.0 - smooth(80, 100, f))
    c.layer(goes)
    c.layer(life.alive(n, 1.0, 2.8))
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (spark, mirror)]
