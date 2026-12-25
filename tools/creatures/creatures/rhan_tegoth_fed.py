"""
Rhan-Tegoth's blows once he has fed (docs/creature_models/rhan_tegoth.md, Phase 18b). The charge: "starting forward from a Cyclopean ivory throne": he
sinks down between his six limbs, draws his head in and claws the floor, and comes at you on all of them with the coat laid flat, and it takes
him his own length to stop. The trumpet, "a sudden baying, trumpeting noise": the gills fill, the head goes down, and up, and it breaks out of
him with the proboscis straight up in the air and every mouth of him open. The pounding, "like the strokes of a battering-ram": he rears up
on four limbs, both front paws go up over his head, and he brings them down flat with all of him behind them. Invented to fit, and listed on
the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import rhan_tegoth_gait as gait
import rhan_tegoth_life as life
from rhan_tegoth_life import FORE, HIND, MID, bump, held, rung, smooth
from rhan_tegoth_rig import LIMBS
from rhan_tegoth_ways import borne, led, lie_flat, path, reaches, shaken, spent, strike, travel, waved

HALF, DUTY = 0.56, 0.36  # half of what a claw covers on the ground in the charge, and how much of a cycle it is down
SCRABBLE = (('fR', 9, 17), ('hL', 14, 21), ('fL', 19, 27), ('mR', 23, 30), ('hR', 27, 34), ('mL', 4, 11))  # the claws set and set again before he goes


def throne(sk, mod):
    c = strike('rhan_throne', 1)
    n, gone = c.frames, travel('rhan_throne')
    stride = 2 * HALF / DUTY
    body = path((0, (0, 0, 0)), (14, (0.03, -0.20, -0.16)), (26, (-0.03, -0.30, -0.36)), (36, (0.0, -0.33, -0.44)), (42, (0, -0.10, 0.10), 'in'), (54, (0, -0.10, 0.14)), (72, (0, -0.10, 0.12)), (80, (0, -0.16, 0.20)),
                (90, (0, -0.02, -0.04)), (n, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (14, (4, 4, 3)), (26, (-3, -4, -3)), (36, (-6, 0, 0)), (42, (8, 0, 0)), (70, (8, 0, 0)), (79, (17, 5, 3)), (92, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (16, (7, 0, 0)), (34, (12, 0, 0)), (42, (0, 0, 0)), (70, (2, 0, 0)), (80, (-9, -4, -4)), (94, (0, 0, 0)))

    def goes(f, ch):
        ch.add('root', body(f))
        ch.add('root_rot', lean(f))
        ch.add('low', -0.6 * lean(f - 4))
        ch.add('breast', 0.3 * lean(f - 2))
        ch.add('look', nod(f))
        crouch = held(f, 2, 24, 36, 41)
        for s, a, z in SCRABBLE:
            t = (f - a) / (z - a)
            if 0.0 < t < 1.0:
                ch.add('claw' + s, (0.0, 0.13 * bump(t, 0.0, 1.0), 0.20 * bump(t, 0.0, 0.6) - 0.05 * bump(t, 0.4, 1.0)))
                gait.lifted(ch, s, t, 0.7)
        running = held(f, 36, 41, 74, 82)
        if running > 0.0:
            u = 0.18 + gone(f) / stride
            was = {k: np.array(v, float) for k, v in ch.items() if k[:-2] in ('claw', 'aim', 'jaw', 'curl', 'bow')}
            gait.strode(ch, u, 1, DUTY, HALF, 0.34)
            for k, v in was.items():
                ch[k] = v + (ch[k] - v) * running
            a = tau * u
            ch.add('root', running * np.array([0.05 * sin(a), 0.085 * sin(2 * a + 0.9), 0.05 * sin(2 * a + 2.4)]))
            ch.add('root_rot', running * np.array([4.5 * sin(2 * a + 2.1), 4.5 * sin(a - 0.7), -5.0 * sin(a - 0.1)]))
            ch.add('low', running * np.array([-6.0 * sin(2 * a + 1.3), -4.0 * sin(a - 1.4), 2.0 * sin(a)]))
            ch.add('look', running * np.array([-4.0 * sin(2 * a + 1.6), 2.0 * sin(a), 3.0 * sin(a - 0.9)]))
            for i, bone in enumerate(('breast', 'root', 'low')):
                life.swell(ch, bone, 0.026 * running * sin(2 * a - 0.8 * i) * np.array([-0.6, 1.0, -0.5]))
        skid = held(f, 72, 78, 82, 92)
        for s in FORE:  # (the front pair out before him, to stop on)
            ch.add('claw' + s, (0.0, 0.0, 0.16 * skid))
        ch.add('thrust', (-0.10 * crouch + 0.06 * running,))
        ch.add('prob', (75.0 * crouch - 6.0 * running, 0.0))
        waved(ch, f, n, 6.0 + 10.0 * running, 6.0, f / 9.0)
        ch.add('prob_long', (-0.06 * crouch,))
        lie_flat(ch, 1.0 * held(f, 6, 28, 74, 90))
        ch.add('comb', (-7.0 * running, 0.0, 0.0))
        ch.add('locks', (-16.0 * crouch + 20.0 * running,))
        ch.add('gill', (-14.0 * crouch + 12.0 * running,))
        for i in range(3):
            ch.add(f'sink{i}', (0.022 * max(crouch, running),))
            ch.add(f'morph_lid{i}', (0.40 * max(crouch, running),))
        ch.add('root', shaken(f, held(f, 24, 30, 36, 39), 0.009, 0, 1, 2))
        life.swell(ch, 'low', 0.05 * crouch)
        life.quakes(ch, f, 78, 0.034)
        spent(ch, f, 82, 92, 98, n, 0.95, 1.0)
    c.layer(goes)
    c.layer(life.alive(n, 0.9, 0.3, beat=20.0))
    return c


def hum(sk, mod):
    c = strike('rhan_hum', 1)
    n = c.frames
    a, b = life.MOVES['rhan_hum']['sanity']['window']
    c.mark(cry=a)
    body = path((0, (0, 0, 0)), (16, (0, -0.14, -0.10)), (22, (0, -0.16, -0.12)), (29, (0, 0.20, -0.05), 'out'), (44, (0, 0.23, -0.08)), (56, (0, 0, 0)), (n, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (16, (9, 2, 2)), (22, (11, 3, 2)), (29, (-13, 0, -1), 'out'), (44, (-17, -3, -3)), (58, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (17, (19, -3, -3)), (22, (22, -3, -3)), (29, (-27, 0, 0), 'out'), (37, (-31, 7, 4)), (46, (-29, -7, -4)), (60, (0, 0, 0)))
    nose = path((0, (0, 0)), (18, (-58, 8)), (23, (-64, 8)), (30, (78, 0), 'out'), (45, (84, 0)), (60, (0, 0)))

    def goes(f, ch):
        ch.add('root', body(f))
        ch.add('root_rot', lean(f))
        ch.add('low', -0.6 * lean(f - 4))
        ch.add('breast', 0.35 * lean(f - 2))
        ch.add('look', nod(f))
        ch.add('level', (-0.25 * held(f, 8, 20, 46, 62),))
        ch.add('prob', nose(f))
        blown = held(f, 26, 30, 45, 56)
        fills = held(f, 3, 24, 29, 46)
        ch.add('prob_long', (-0.05 * fills + 0.20 * blown,))
        ch.add('morph_flare', (1.0 * blown,))
        for i in range(life.PROB):  # (the breath going through it)
            life.swell(ch, f'prob{i}', 0.13 * blown * (0.6 + 0.4 * sin(tau * (f / 4.0 - 0.2 * i))))
        ch.add('morph_gill', (1.0 * fills + 0.30 * blown * (0.5 + 0.5 * sin(tau * f / 5.0)),))
        ch.add('gill', (24.0 * fills + 10.0 * blown + 6.0 * blown * sin(tau * f / 5.0),))
        for i, bone in enumerate(('breast', 'root', 'low')):
            life.swell(ch, bone, 0.075 * held(f - 1.5 * i, 2, 23, 28, 48) - 0.030 * held(f - 1.5 * i, 34, 46, 52, 68))
        ch.add('root', shaken(f, blown, 0.013, 0, 1, 2))
        ch.add('look', shaken(f, blown, 1.6, 3, 4, 5))
        reaches(ch, f, 0.9 * blown)
        for i, fur in enumerate(('furH', 'furT', 'furM', 'furB')):
            life.swell(ch, fur, 0.045 * held(f - 1.6 * i, 25, 30, 46, 62) + 0.070 * held(f - 1.5, 2, 23, 28, 48))
        ch.add('locks', (-14.0 * fills * (1.0 - blown) + 44.0 * blown,))
        life.winds(ch, f / 9.0, 9.0 * blown)
        for i in range(3):
            ch.add(f'eye{i}', (-9.0 * blown, 0.0))
        for i, s in enumerate(FORE):  # (one claw and then the other comes off the floor with it, open)
            t = held(f - 2 * i, 25, 32, 42, 54)
            ch.add('claw' + s, life.sided(s, 0.10 * t, (0.34 - 0.12 * i) * t, 0.10 * t))
            ch.add('aim' + s, (0.0, 0.35 * t, 0.35 * t))
            ch.add('jaw' + s, ((30.0 + 6.0 * sin(tau * f / 5.0 + i)) * t,))
        spent(ch, f, 50, 60, 64, n, 0.65, -1.0)
    c.layer(goes)
    c.layer(life.alive(n, 0.9, 1.7, beat=21.0))
    for s in HIND + MID:
        c.plant('claw' + s, 0, n)
    return c


POUND = {  # both front paws up over his head, and down flat before him; the left a breath after the right all the way
    s: (path((0 + d, life.sided(s, 1.06, 0.0, 1.36)), (9 + d, life.sided(s, 1.16, 0.90, 1.72), 'cr'), (20 + d, life.sided(s, 1.02, 2.30, 1.52), 'cr'), (29 + d, life.sided(s, 0.94, 2.94, 0.98), 'cr'),
             (34 + 0.5 * d, life.sided(s, 0.93, 2.92, 1.12), 'cr'), (37, life.sided(s, 0.92, 1.80, 1.86), 'cr'), (40, life.sided(s, 0.94, 0.085, 1.92), 'linear'), (55 + d, life.sided(s, 0.94, 0.085, 1.92)),
             (62 + d, life.sided(s, 1.02, 0.22, 1.66), 'cr'), (68 + d, life.sided(s, 1.06, 0.0, 1.36), 'cr')),
        path((d, 0.0), (6 + d, 1.0), (62 + d, 1.0), (69 + d, 0.0)),
        path((4, life.sided(s, 0.17, -0.87, 0.47)), (18 + d, life.sided(s, 0.10, 0.75, 0.65)), (31 + d, life.sided(s, 0.05, 0.93, 0.30)), (36, life.sided(s, 0.05, 0.45, 0.90)), (40, life.sided(s, 0.08, -0.12, 1.0)),
             (56 + d, life.sided(s, 0.08, -0.12, 1.0)), (68 + d, life.sided(s, 0.17, -0.87, 0.47))),
        path((4, life.sided(s, -0.35, -0.40, -0.94)), (18 + d, life.sided(s, 0.0, -0.60, 0.80)), (31 + d, life.sided(s, 0.0, -0.25, 0.97)), (36, life.sided(s, 0.0, -0.90, 0.45)), (40, (0.0, -1.0, -0.12)),
             (56 + d, (0.0, -1.0, -0.12)), (68 + d, life.sided(s, -0.35, -0.40, -0.94))),
        path((0, life.sided(s, 0.12, 1.0, 0.33)), (24, life.sided(s, 0.75, 0.35, -0.55)), (35, life.sided(s, 0.75, 0.35, -0.50)), (44, life.sided(s, 0.35, 0.95, 0.0)), (66, life.sided(s, 0.12, 1.0, 0.33))))
    for s, d in (('fR', 0), ('fL', 3))}


def stomp(sk, mod):
    c = strike('rhan_stomp', 1)
    n = c.frames
    fall = life.MOVES['rhan_stomp']['wave']['frame']
    c.mark(pound=fall)
    body = path((0, (0, 0, 0)), (7, (0, -0.10, 0.08)), (22, (0.02, 0.26, -0.22)), (33, (0.03, 0.36, -0.30)), (40, (0, -0.24, 0.24), 'in'), (45, (0, -0.16, 0.20)), (56, (0, -0.10, 0.08)), (74, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (7, (7, 0, 0)), (22, (-24, -3, -4)), (33, (-31, 3, 3)), (40, (19, 0, 0), 'in'), (46, (13, 1, 1)), (58, (6, 0, 0)), (74, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (8, (8, 0, 0)), (24, (4, 4, 4)), (34, (10, -2, -2)), (41, (14, 0, 0)), (48, (4, 3, 3)), (72, (0, 0, 0)))

    def goes(f, ch):
        ch.add('root', body(f))
        ch.add('root_rot', lean(f))
        ch.add('low', -0.55 * lean(f - 4))
        ch.add('breast', 0.30 * lean(f - 2))
        ch.add('look', nod(f))
        up = held(f, 10, 28, 35, 40)
        for i, (s, (place, share, aim, palm, bow)) in enumerate(POUND.items()):
            led(ch, f, s, share, place, aim, palm, bow, path((0, 0.0), (22, 30.0), (36, 34.0), (42, 22.0), (58, 10.0), (68, 0.0)))
            ch.add('claw' + s, shaken(f, held(f, 27, 31, 33, 36), 0.014, i, i + 3, i + 5))
        ch.add('prob', path((0, (0, 0)), (24, (52, 8)), (35, (60, -6)), (42, (-30, 0)), (52, (12, 0)), (66, (0, 0)))(f))
        waved(ch, f, n, 6.0 + 16.0 * held(f, 39, 43, 52, 74), 9.0, f / 12.0)
        reaches(ch, f, 0.35 * up)
        for i, fur in enumerate(('furH', 'furT', 'furM', 'furB')):
            life.swell(ch, fur, 0.040 * held(f - 1.5 * i, 8, 24, 38, 50))
        ch.add('morph_gill', (0.8 * up,))
        ch.add('gill', (18.0 * up + 20.0 * rung(f - fall, 15.0, 9.0),))
        ch.add('locks', (24.0 * up - 30.0 * rung(f - fall - 1, 20.0, 10.0),))
        for s in MID:  # (they take his weight, wide)
            ch.add('curl' + s, (-0.10 * up,))
        life.quakes(ch, f, fall, 0.075, beat=16.0, decay=11.0)
        life.combed(ch, f, fall, (13.0, 0.0, 0.0))
        spent(ch, f, 46, 57, 62, n, 0.80, 1.0)
    c.layer(goes)
    c.layer(life.alive(n, 0.9, 2.6, beat=22.0))
    for s in HIND + MID:
        c.plant('claw' + s, 0, n)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (throne, hum, stomp)]
