"""
Rhan-Tegoth's three blows in a row (docs/creature_models/rhan_tegoth.md, Phase 18b): his right claw across you, his left claw back across you,
and the proboscis between them, a step taken with each. One motion keyed once from its first frame to its last and cut into the game's three
moves, so that each goes on where the one before it left off: while a claw strikes the other is already on its way to the ground or off it,
and the globe is thrown round after the one and then after the other. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin

import numpy as np

import rhan_tegoth_life as life
from keykit import Clip
from rhan_tegoth_blows import _stab, tucked
from rhan_tegoth_life import FORE, MOVES, held, rung
from rhan_tegoth_ways import borne, led, lie_flat, path, shaken, spent, travel

NAMES = ('rhan_feast', 'rhan_feast_2', 'rhan_feast_3')
CUT = (0, MOVES['rhan_feast']['frames'], MOVES['rhan_feast']['frames'] + MOVES['rhan_feast_2']['frames'])  # the frame of the whole each begins at: 0, 49, 85
WHOLE = CUT[2] + MOVES['rhan_feast_3']['frames']
GONE = [travel(n) for n in NAMES]
FAR = [g(999) for g in GONE]
AT = (FAR[0], FAR[0] + FAR[1], sum(FAR))  # how far he has come after each


def gone(f):
    return sum(g(f - a) for g, a in zip(GONE, CUT))


RIGHT = (path((0, (-1.08, 0.0, 1.33)), (9, (-1.62, 0.90, 1.05), 'cr'), (20, (-2.05, 1.72, 0.30), 'cr'), (29, (-2.12, 1.62, 0.36), 'cr'), (33, (-1.82, 1.34, 1.16), 'cr'), (36, (-1.02, 1.22, 1.94), 'cr'),
              (39.5, (0.10, 0.98, 2.24), 'cr'), (43, (0.98, 0.82, 1.92), 'cr'), (47, (0.92, 0.62, 1.86), 'cr'), (52, (-0.10, 0.34, 2.02), 'cr'), (58, (-1.08, 0.0, 1.33), 'cr')),
         path((0, 0.0), (6, 1.0), (51, 1.0), (58, 0.0)),
         path((4, (-0.17, -0.87, 0.47)), (18, (-0.80, 0.35, 0.10)), (30, (-0.88, 0.20, 0.15)), (34, (-0.75, -0.05, 0.65)), (39, (-0.05, -0.15, 1.0)), (45, (0.60, -0.30, 0.70)), (57, (-0.17, -0.87, 0.47))),
         path((4, (0.35, -0.40, -0.94)), (18, (0.30, 0.0, 0.95)), (30, (0.35, 0.0, 0.93)), (34, (0.70, -0.10, 0.70)), (39, (1.0, -0.10, 0.05)), (45, (0.70, -0.20, -0.68)), (57, (0.35, -0.40, -0.94))),
         path((0, (-0.12, 1.0, 0.33)), (20, (-0.55, 0.85, 0.15)), (34, (-0.85, 0.45, 0.20)), (41, (-0.95, -0.10, 0.30)), (49, (-0.95, 0.0, 0.30)), (57, (-0.12, 1.0, 0.33))))
LEFT = (path((44, (1.05, 0.0, 1.38)), (50, (1.60, 0.75, 1.20), 'cr'), (57, (2.04, 1.52, 0.52), 'cr'), (63, (2.08, 1.48, 0.62), 'cr'), (67, (1.66, 1.30, 1.36), 'cr'), (70, (0.86, 1.20, 2.04), 'cr'),
             (73, (-0.34, 0.96, 2.22), 'cr'), (77, (-1.32, 0.82, 1.64), 'cr'), (81, (-1.20, 0.60, 1.60), 'cr'), (87, (0.00, 0.32, 2.00), 'cr'), (96, (1.05, 0.0, 1.38), 'cr')),
        path((43, 0.0), (48, 1.0), (88, 1.0), (96, 0.0)),
        path((45, (0.17, -0.87, 0.47)), (55, (0.80, 0.25, 0.20)), (64, (0.86, 0.15, 0.25)), (68, (0.72, -0.05, 0.68)), (73, (0.0, -0.15, 1.0)), (79, (-0.62, -0.30, 0.70)), (94, (0.17, -0.87, 0.47))),
        path((45, (-0.35, -0.40, -0.94)), (55, (-0.35, 0.0, 0.93)), (64, (-0.40, 0.0, 0.90)), (68, (-0.72, -0.10, 0.68)), (73, (-1.0, -0.10, 0.0)), (79, (-0.70, -0.20, -0.68)), (94, (-0.35, -0.40, -0.94))),
        path((44, (0.12, 1.0, 0.33)), (57, (0.55, 0.85, 0.15)), (68, (0.85, 0.45, 0.20)), (75, (0.95, -0.10, 0.30)), (84, (0.95, 0.0, 0.30)), (94, (0.12, 1.0, 0.33))))
BODY = path((0, (0, 0, 0)), (19, (-0.10, 0.03, -0.22)), (29, (-0.12, 0.03, -0.24)), (39, (0.03, -0.02, 0.15)), (46, (0.08, -0.04, 0.10)), (58, (0.12, 0.03, -0.14)), (64, (0.12, 0.03, -0.16)), (72, (-0.04, -0.02, 0.15)),
            (79, (-0.09, -0.05, 0.08)), (96, (-0.05, -0.07, -0.26)), (107, (-0.04, -0.09, -0.30)), (116, (0.0, -0.07, 0.24), 'in'), (122, (0.02, -0.09, 0.25)), (135, (0, 0, 0)))
LEAN = path((0, (0, 0, 0)), (18, (-10, -19, -7)), (29, (-10, -23, -8)), (34, (-3, -10, -2), 'in'), (39, (4, 9, 3), 'linear'), (45, (5, 19, 7), 'out'), (57, (-9, 20, 8)), (64, (-9, 22, 8)), (68, (-3, 9, 2), 'in'),
            (73, (4, -9, -3), 'linear'), (79, (5, -19, -7), 'out'), (95, (-6, -4, -5)), (107, (-7, 4, 4)), (116, (14, 1, 1)), (122, (16, 2, 2)), (138, (0, 0, 0)))
NOD = path((0, (0, 0, 0)), (14, (1, 5, 1)), (29, (3, 8, 4)), (37, (4, 0, 0)), (46, (7, -5, -4)), (62, (3, -8, -4)), (71, (4, 0, 0)), (80, (7, 6, 4)), (96, (-5, 3, 6)), (107, (-4, 0, 6)), (115, (5, 0, 0)),
           (122, (6, 0, -2)), (140, (0, 0, 0)))
STEPS = {'fL': ((28, 38, AT[0]), (108, 117, AT[2])), 'fR': ((66, 74, AT[1]), (108, 115.5, AT[2])),
         'hL': ((29, 37, AT[0]), (62, 70, AT[1]), (110, 121, AT[2])), 'hR': ((35, 44, AT[0]), (69, 77, AT[1]), (113, 124, AT[2]))}


def goes(f, ch):
    ch.add('root', BODY(f))
    ch.add('root_rot', LEAN(f))
    ch.add('low', -0.45 * LEAN(f - 4))
    ch.add('breast', 0.28 * LEAN(f - 1) - 0.20 * LEAN(f - 5))
    ch.add('look', NOD(f))
    here = gone(f)
    borne(ch, f, here, {**STEPS, 'fR': ((52, 58, AT[1] if f >= 60 else here), *STEPS['fR'])} if f > 51 else {k: v for k, v in STEPS.items() if k != 'fR'})
    held_ = path((17, 0.0), (22, 1.0), (28, 1.0), (31, 0.0), (56, 0.0), (59, 1.0), (62, 1.0), (65, 0.0))
    shut = path((0, 0.0), (20, 30.0), (34, 32.0), (42, 14.0), (47, 2.0), (54, 12.0), (58, 0.0))
    led(ch, f, 'fR', RIGHT[1], *(RIGHT[0], *RIGHT[2:]), shut)
    led(ch, f, 'fL', LEFT[1], *(LEFT[0], *LEFT[2:]), lambda f: shut(f - 34 + 2))
    for s in ('fR', 'fL'):
        ch.add('claw' + s, shaken(f, float(held_(f)[0]), 0.010, len(s), 3, 5))
    tucked(ch, f, 4, 20, 128, 150)
    aside = held(f, 66, 74, 86, 98)  # (his right one steps out of the way of the left as that comes across)
    ch.add('clawfR', np.array([-0.34, 0.0, -0.12]) * aside)
    ch.add('bowfR', np.array([-0.45, 0.0, -0.20]) * aside)
    for s in FORE:  # (set down wide of what the central pair holds, as he crouches over it)
        ch.add('claw' + s, life.sided(s, 0.14 * held(f, 86, 98, 120, 136), 0.0, 0.0))
    coil, out = _stab(ch, f, WHOLE, 109, 115, 129)
    ch.add('prob', path((0, (0, 0)), (24, (38, 20)), (43, (34, -22)), (60, (38, -18)), (77, (34, 22)), (92, (0, 0)))(f))
    for k in range(8):
        a = path((30, 0.0), (40, -1.0), (50, 0.4), (64, 0.5), (74, 1.1), (84, -0.5), (94, 0.2), (106, 0.0))
        ch.add(f'lock{k}', (0.0, (23.0 + 4.0 * sin(2.1 * k)) * float(a(f - 0.5 * k)[0])))
    ch.add('gill', (10.0 * held(f, 6, 20, 80, 95) + 13.0 * rung(f - 43, 18.0, 9.0) + 13.0 * rung(f - 77, 18.0, 9.0) - 10.0 * coil + 22.0 * out,))
    ch.add('morph_gill', (0.7 * out + 0.25 * held(f, 6, 20, 80, 95),))
    lie_flat(ch, 0.6 * held(f, 4, 18, 70, 84) + 0.8 * held(f, 90, 102, 112, 126))
    ch.add('locks', (-14.0 * coil + 26.0 * out,))
    life.quakes(ch, f, 44, 0.016)
    life.quakes(ch, f, 78, 0.016)
    life.quakes(ch, f, 117, 0.026)
    spent(ch, f, 126, 137, 144, WHOLE, 0.95, -1.0)


def cut(k):
    """The `k`th of the three: the whole from where it begins."""
    move = MOVES[NAMES[k]]
    alive = life.alive(WHOLE, 0.9, 0.9, beat=21.0)
    c = Clip(NAMES[k], move['frames'], base=life.rest())
    a, b = move['hit']['window']
    c.mark(hit0=a, hit1=b)
    c.layer(lambda f, ch: goes(CUT[k] + f, ch))
    c.layer(lambda f, ch: alive(CUT[k] + f, ch))
    return c


def clips(sk, mod):
    return [cut(k) for k in range(3)]
