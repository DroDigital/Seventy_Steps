"""
Rhan-Tegoth's blows of both halves (docs/creature_models/rhan_tegoth.md, Phase 18b). The embrace: "sucked it dry with a million mouths": he
sits up on his haunches, opens his claws wide and holds them there shaking while the whole coat stretches out to you, then shuts them on you
one after the other, palms in, and presses you to his breast; once he has fed the central pair takes you too, lower down. The stab: the
"foot-long and evidently flexible proboscis", coiled up under the eyes, the head drawn in after it, and all of it let go at once with his
weight behind. The rake, with his meal still held: twisted to his right with one claw far behind him and the other across his face, he lets
both go round before him like a scythe. After each he sits back and his front comes down. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import rhan_tegoth_life as life
from rhan_tegoth_life import HIND, MID, bump, held, rung, smooth
from rhan_tegoth_rig import LIMBS
from rhan_tegoth_ways import borne, led, lie_flat, path, reaches, shaken, spent, strike, travel, waved


def tucked(ch, f, on, full, off, end):
    """The central pair draws what it holds down and in to the belly, out of the way of a blow."""
    for i, s in enumerate(MID):
        e = held(f - 1.5 * i, on, full, off, end)
        ch.add('claw' + s, life.sided(s, -0.02 * e, -0.10 * e, -0.17 * e))
        ch.add('aim' + s, (0.0, -0.15 * e, 0.0))
    ch.add('sag', (0.03 * held(f - 3, on, full, off, end),))
    ch.add('twist', (12.0 * bump(f, on, off) - 9.0 * bump(f, off - 6, end),))


EMBRACE = {  # each claw's way, when it has it, the way it points and the way its palm faces
    'fR': (path((0, (-1.08, 0.0, 1.33)), (10, (-1.42, 0.85, 1.30), 'cr'), (21, (-2.00, 1.86, 0.92), 'cr'), (31, (-2.05, 1.74, 1.02), 'cr'), (35, (-1.60, 1.42, 1.78), 'cr'),
                (38, (-1.02, 1.30, 2.16), 'cr'), (41.5, (-0.46, 1.20, 2.20), 'cr'), (46, (-0.26, 1.14, 1.92), 'cr'), (53, (-0.34, 1.12, 1.66), 'cr'), (60, (-0.40, 1.02, 1.64), 'cr'),
                (68, (-0.92, 0.42, 1.60), 'cr'), (75, (-1.08, 0.0, 1.33), 'cr')),
           path((0, 0.0), (6, 1.0), (68, 1.0), (76, 0.0)),
           path((4, (-0.17, -0.87, 0.47)), (20, (-0.62, 0.55, 0.55)), (32, (-0.55, 0.45, 0.70)), (38, (0.25, 0.0, 0.97)), (45, (0.90, -0.15, 0.40)), (54, (0.86, -0.42, -0.25)), (68, (-0.1, -0.9, 0.3))),
           path((4, (0.35, -0.40, -0.94)), (20, (0.62, -0.10, 0.78)), (32, (0.70, -0.10, 0.70)), (38, (0.97, -0.10, -0.20)), (45, (0.45, -0.10, -0.90)), (54, (0.0, -0.15, -1.0)), (68, (0.4, -0.3, -0.9))),
           path((0, (-0.12, 1.0, 0.33)), (18, (-0.80, 0.60, -0.10)), (36, (-0.95, 0.45, 0.10)), (50, (-0.90, 0.50, 0.30)), (70, (-0.12, 1.0, 0.33)))),
    'fL': (path((0, (1.05, 0.0, 1.38)), (13, (1.36, 0.80, 1.34), 'cr'), (24, (1.92, 1.66, 0.98), 'cr'), (33, (2.02, 1.55, 1.04), 'cr'), (37.5, (1.90, 1.42, 1.52), 'cr'),
                (42, (1.27, 1.29, 2.02), 'cr'), (45.5, (0.90, 1.20, 2.12), 'cr'), (50, (0.50, 1.08, 1.98), 'cr'), (56, (0.36, 0.98, 1.68), 'cr'), (63, (0.44, 0.90, 1.66), 'cr'),
                (71, (0.90, 0.38, 1.62), 'cr'), (79, (1.05, 0.0, 1.38), 'cr')),
           path((2, 0.0), (9, 1.0), (72, 1.0), (80, 0.0)),
           path((6, (0.17, -0.87, 0.47)), (23, (0.64, 0.50, 0.58)), (34, (0.60, 0.40, 0.70)), (42, (0.10, 0.0, 1.0)), (49, (-0.85, -0.15, 0.50)), (57, (-0.86, -0.42, -0.25)), (71, (0.1, -0.9, 0.3))),
           path((6, (-0.35, -0.40, -0.94)), (23, (-0.60, -0.10, 0.80)), (34, (-0.70, -0.10, 0.70)), (42, (-0.98, -0.10, 0.0)), (49, (-0.50, -0.10, -0.87)), (57, (0.0, -0.15, -1.0)), (71, (-0.4, -0.3, -0.9))),
           path((0, (0.12, 1.0, 0.33)), (21, (0.80, 0.60, -0.10)), (38, (0.95, 0.45, 0.10)), (53, (0.90, 0.50, 0.30)), (73, (0.12, 1.0, 0.33)))),
}
LOWER = {  # the central pair's, in the second half
    'mR': (path((0, (-1.74, 0.0, 0.16)), (14, (-1.92, 0.40, 0.24), 'cr'), (26, (-2.16, 0.80, 0.34), 'cr'), (34, (-2.18, 0.74, 0.40), 'cr'), (39.5, (-1.92, 0.62, 1.16), 'cr'), (46, (-0.98, 0.52, 1.90), 'cr'),
                (52, (-0.48, 0.42, 1.62), 'cr'), (62, (-0.56, 0.36, 1.54), 'cr'), (72, (-1.45, 0.32, 0.80), 'cr'), (81, (-1.74, 0.0, 0.16), 'cr')),
           path((2, 0.0), (9, 1.0), (73, 1.0), (82, 0.0)),
           path((6, (-0.46, -0.88, 0.08)), (24, (-0.80, 0.10, 0.60)), (36, (-0.60, 0.0, 0.80)), (44, (0.55, -0.10, 0.83)), (53, (0.92, -0.30, -0.20)), (72, (-0.4, -0.9, 0.1))),
           path((6, (0.98, -0.40, -0.17)), (24, (0.60, 0.05, 0.80)), (36, (0.80, 0.0, 0.60)), (44, (0.85, 0.0, -0.55)), (53, (0.1, 0.1, -1.0)), (72, (0.9, -0.4, -0.3))),
           path((0, (-0.34, 1.0, 0.06)), (14, (-0.95, 0.10, -0.40)), (70, (-0.95, 0.10, -0.40)), (81, (-0.34, 1.0, 0.06)))),
    'mL': (path((0, (1.70, 0.0, 0.10)), (12, (1.90, 0.42, 0.20), 'cr'), (24, (2.14, 0.84, 0.30), 'cr'), (35, (2.18, 0.76, 0.38), 'cr'), (41.5, (1.92, 0.60, 1.12), 'cr'), (48, (1.08, 0.48, 1.88), 'cr'),
                (55, (0.50, 0.38, 1.66), 'cr'), (64, (0.58, 0.34, 1.56), 'cr'), (74, (1.45, 0.30, 0.76), 'cr'), (84, (1.70, 0.0, 0.10), 'cr')),
           path((0, 0.0), (7, 1.0), (75, 1.0), (85, 0.0)),
           path((4, (0.46, -0.88, 0.08)), (21, (0.80, 0.10, 0.60)), (38, (0.60, 0.0, 0.80)), (46, (-0.55, -0.10, 0.83)), (56, (-0.92, -0.30, -0.20)), (74, (0.4, -0.9, 0.1))),
           path((4, (-0.98, -0.40, -0.17)), (21, (-0.60, 0.05, 0.80)), (38, (-0.80, 0.0, 0.60)), (46, (-0.85, 0.0, -0.55)), (56, (-0.1, 0.1, -1.0)), (74, (-0.9, -0.4, -0.3))),
           path((0, (0.34, 1.0, 0.06)), (12, (0.95, 0.10, -0.40)), (72, (0.95, 0.10, -0.40)), (84, (0.34, 1.0, 0.06)))),
}
SHUT = path((0, 0.0), (18, 34.0), (35, 40.0), (46, 24.0), (54, 4.0), (63, 6.0), (70, 26.0), (77, 0.0))


def suckers(stage):
    def make(sk, mod):
        c = strike('rhan_suckers' + ('@1' if stage else ''), stage)
        n = c.frames
        body = path((0, (0, 0, 0)), (8, (0, -0.07, 0.05)), (22, (0.02, 0.10, -0.24)), (32, (0.02, 0.12, -0.27)), (43, (0.0, -0.02, 0.16)), (52, (0, -0.04, 0.06)), (60, (0.01, -0.05, 0.10)), (76, (0, 0, 0)))
        lean = path((0, (0, 0, 0)), (8, (5, 1, 0)), (22, (-19, 4, -3)), (32, (-21, 3, -2)), (43, (6, -4, 3)), (52, (2, 2, -2)), (60, (7, -2, 2)), (76, (0, 0, 0)))
        nod = path((0, (0, 0, 0)), (8, (6, 0, 0)), (24, (-6, -4, -4)), (33, (-4, -2, -3)), (44, (13, 3, 4)), (53, (20, -4, -5)), (62, (18, 5, 4)), (80, (0, 0, 0)))
        nose = path((0, (0, 0)), (20, (38, 12)), (33, (46, -8)), (43, (4, 0)), (52, (-24, -12)), (64, (-20, 14)), (82, (0, 0)))

        def goes(f, ch):
            ch.add('root', body(f))
            ch.add('root_rot', lean(f))
            ch.add('low', -0.55 * lean(f - 4))
            ch.add('breast', 0.30 * lean(f - 2))
            ch.add('look', nod(f))
            ch.add('prob', nose(f))
            open_ = held(f, 8, 22, 34, 44)
            shake = held(f, 18, 25, 32, 37)
            for i, (s, (place, share, aim, palm, bow)) in enumerate(EMBRACE.items()):
                led(ch, f, s, share, place, aim, palm, bow, SHUT)
                ch.add('claw' + s, shaken(f, shake, 0.012, i, i + 3, i + 5))
                ch.add('ripple' + s, (0.10 * open_, 0.0))
            if stage == 0:
                tucked(ch, f, 2, 18, 60, 82)
            else:
                for i, (s, (place, share, aim, palm, bow)) in enumerate(LOWER.items()):
                    led(ch, f, s, share, place, aim, palm, bow, SHUT)
                    ch.add('claw' + s, shaken(f, shake, 0.012, i + 2, i + 4, i + 1))
            press = held(f, 42, 50, 58, 70)
            reaches(ch, f, max(open_, 0.85 * press))
            for i, bone in enumerate(('breast', 'root', 'low')):  # (what is drawn goes in in gulps)
                life.swell(ch, bone, -0.035 * bump(f, 45, 52) + 0.050 * bump(f - 2.0 * i, 49, 59) + 0.045 * bump(f - 2.0 * i, 57, 68) + 0.030 * open_)
            ch.add('morph_gill', (0.65 * open_ + 0.5 * press * (0.5 + 0.5 * sin(tau * f / 8.0)),))
            ch.add('gill', (14.0 * open_ + 7.0 * press * sin(tau * f / 8.0),))
            ch.add('locks', (26.0 * open_ - 12.0 * press,))
            waved(ch, f, n, 10.0 + 12.0 * press, 9.0, f / 13.0)
            ch.add('morph_flare', (0.8 * open_,))
            life.quakes(ch, f, 45, 0.030)
            spent(ch, f, 62, 71, 74, n, 0.55, -1.0)
        c.layer(goes)
        c.layer(life.alive(n, 0.9, 0.4 + stage, beat=22.0))
        for s in HIND:
            c.plant('claw' + s, 0, n)
        c.mark(snd_suck=[51, 60])  # (the two gulps after it)
        return c
    return make


def _stab(ch, f, n, launch, bite, back):
    """What the head and the proboscis do in a stab: coiled by `launch`, straight out at `bite`, drawn in again by `back`; the blow is `n` frames."""
    coil = held(f, 0 if launch < 40 else launch - 26, launch - 10, launch - 1, launch + 4)
    out = held(f, launch, bite, bite + 5, back)
    ch.add('thrust', (-0.11 * coil + 0.17 * out,))
    ch.add('prob', (98.0 * coil, 10.0 * coil))
    ch.add('prob_long', (-0.10 * coil + 0.31 * out,))
    ch.add('morph_flare', (0.9 * held(f, launch - 1, bite - 1, bite + 7, back + 4) + 0.4 * coil * (0.5 + 0.5 * sin(tau * f / 7.0)),))
    waved(ch, f, n, 5.0 + 9.0 * coil + 16.0 * bump(f, bite + 4, back + 14), 6.0 + 10.0 * bump(f, bite + 4, back + 14), f / 12.0)
    for k in range(2):  # (two draughts of you, on the way back)
        life.swallowed(ch, (f - bite - 4 - 9 * k) / 13.0, 0.30 * held(f, bite + 2, bite + 5, back + 16, back + 24))
    for i in range(3):
        ch.add(f'eye{i}', (7.0 * out, 0.0))
        ch.add(f'sink{i}', (0.020 * coil,))
        ch.add(f'morph_lid{i}', (0.35 * coil,))
    return coil, out


def proboscis(stage):
    def make(sk, mod):
        c = strike('rhan_proboscis' + ('@1' if stage else ''), stage)
        n, gone = c.frames, travel('rhan_proboscis')
        far = gone(n)
        body = path((0, (0, 0, 0)), (17, (-0.05, -0.06, -0.30)), (26, (-0.06, -0.09, -0.32)), (35, (0.0, -0.07, 0.24), 'in'), (41, (0.02, -0.09, 0.26)), (52, (0.01, 0, 0.02)), (n, (0, 0, 0)))
        lean = path((0, (0, 0, 0)), (17, (-6, 5, 4)), (27, (-7, 6, 5)), (35, (13, -2, -2)), (41, (15, -3, -3)), (54, (0, 0, 0)))
        nod = path((0, (0, 0, 0)), (16, (-5, -5, -7)), (27, (-3, -3, -8)), (34, (5, 0, 1)), (41, (6, 0, 2)), (56, (0, 0, 0)))
        steps = {'fR': ((27, 34.5, far),), 'fL': ((27, 36.5, far),), 'hL': ((31, 40, far),), 'hR': ((34, 43.5, far),)}
        if stage:
            steps.update(mR=((28, 37.5, far),), mL=((30, 41, far),))

        def goes(f, ch):
            ch.add('root', body(f))
            ch.add('root_rot', lean(f))
            ch.add('low', -0.6 * lean(f - 4))
            ch.add('breast', 0.25 * lean(f - 1))
            ch.add('look', nod(f))
            coil, out = _stab(ch, f, n, 28, 34, 48)
            borne(ch, f, gone(f), steps)
            if stage == 0:
                tucked(ch, f, 3, 22, 44, 66)
            ch.add('root', shaken(f, held(f, 15, 20, 26, 29), 0.007, 0, 1, 2))
            lie_flat(ch, held(f, 4, 18, 30, 44))
            ch.add('gill', (-12.0 * coil + 24.0 * out,))
            ch.add('morph_gill', (0.7 * out,))
            ch.add('locks', (-18.0 * coil + 30.0 * out,))
            life.swell(ch, 'breast', 0.05 * coil - 0.04 * out)
            life.quakes(ch, f, 36, 0.024)
            spent(ch, f, 44, 54, 60, n, 0.85, 1.0)
        c.layer(goes)
        c.layer(life.alive(n, 0.9, 1.2 + stage, beat=20.0))
        return c
    return make


SCYTHE = {  # both claws from his right round to his left, the left one ahead of the other all the way
    'fR': (path((0, (-1.08, 0.0, 1.33)), (9, (-1.55, 0.75, 0.95), 'cr'), (20, (-2.12, 1.52, 0.02), 'cr'), (28, (-2.20, 1.56, -0.12), 'cr'), (32, (-2.16, 1.36, 0.46), 'cr'), (35.5, (-1.62, 1.24, 1.46), 'cr'),
                (39, (-0.70, 1.16, 2.06), 'cr'), (42.5, (0.16, 1.10, 2.12), 'cr'), (46, (0.70, 0.96, 2.00), 'cr'), (51, (0.72, 0.70, 1.92), 'cr'), (58, (0.00, 0.36, 2.10), 'cr'), (68, (-1.08, 0.0, 1.33), 'cr')),
           path((0, 0.0), (6, 1.0), (60, 1.0), (69, 0.0)),
           path((4, (-0.17, -0.87, 0.47)), (18, (-0.85, 0.15, -0.35)), (29, (-0.90, 0.10, -0.30)), (33, (-1.0, 0.0, 0.25)), (36, (-0.70, -0.10, 0.75)), (40, (-0.10, -0.15, 1.0)), (46, (0.55, -0.25, 0.80)),
                (58, (0.0, -0.75, 0.6)), (68, (-0.17, -0.87, 0.47))),
           path((4, (0.35, -0.40, -0.94)), (18, (0.0, -0.20, 1.0)), (29, (0.1, -0.15, 1.0)), (33, (0.25, -0.10, 0.97)), (36, (0.75, -0.10, 0.65)), (40, (1.0, -0.10, 0.10)), (46, (0.80, -0.10, -0.60)),
                (58, (0.7, -0.5, -0.5)), (68, (0.35, -0.40, -0.94))),
           path((0, (-0.12, 1.0, 0.33)), (20, (-0.45, 0.90, 0.20)), (38, (-0.60, 0.80, 0.20)), (66, (-0.12, 1.0, 0.33)))),
    'fL': (path((0, (1.05, 0.0, 1.38)), (11, (0.72, 0.85, 1.86), 'cr'), (22, (-0.40, 1.16, 1.98), 'cr'), (29, (-0.64, 1.14, 1.88), 'cr'), (33, (-0.36, 1.18, 2.14), 'cr'), (36.5, (0.46, 1.32, 2.28), 'cr'),
                (40, (1.34, 1.24, 1.92), 'cr'), (43.5, (1.94, 1.20, 1.22), 'cr'), (47, (2.24, 1.16, 0.42), 'cr'), (52, (2.22, 1.08, 0.02), 'cr'), (60, (1.86, 0.72, 0.62), 'cr'), (73, (1.05, 0.0, 1.38), 'cr')),
           path((1, 0.0), (8, 1.0), (64, 1.0), (74, 0.0)),
           path((5, (0.17, -0.87, 0.47)), (20, (-0.80, 0.25, 0.55)), (30, (-0.82, 0.25, 0.50)), (34, (-0.35, 0.05, 0.95)), (38, (0.25, 0.0, 0.97)), (42, (0.78, 0.0, 0.62)), (47, (1.0, 0.0, 0.0)), (53, (0.92, -0.10, -0.35)),
                (62, (0.55, -0.80, 0.2)), (73, (0.17, -0.87, 0.47))),
           path((5, (-0.35, -0.40, -0.94)), (20, (0.30, -0.35, 0.90)), (30, (0.45, -0.30, 0.85)), (34, (0.95, -0.15, 0.30)), (38, (0.97, -0.10, -0.25)), (42, (0.60, -0.10, -0.78)), (47, (0.0, -0.10, -1.0)), (53, (-0.35, -0.10, -0.92)),
                (62, (-0.5, -0.4, -0.75)), (73, (-0.35, -0.40, -0.94))),
           path((0, (0.12, 1.0, 0.33)), (22, (0.10, 0.95, 0.45)), (40, (0.45, 0.90, 0.20)), (50, (0.50, 0.90, -0.10)), (70, (0.12, 1.0, 0.33)))),
}


def claws(sk, mod):
    c = strike('rhan_claws')
    n = c.frames
    body = path((0, (0, 0, 0)), (20, (-0.12, 0.05, -0.20)), (29, (-0.14, 0.05, -0.22)), (39, (0.02, 0.0, 0.08)), (47, (0.13, -0.03, 0.04)), (64, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (19, (-9, -25, -7)), (29, (-10, -29, -8)), (33, (-6, -20, -4), 'in'), (39, (2, 8, 3), 'linear'), (46, (3, 28, 8), 'out'), (52, (3, 30, 7)), (72, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (12, (0, 6, 0)), (28, (4, 11, 5)), (37, (4, 0, 0)), (46, (6, -8, -5)), (56, (8, -4, -2)), (76, (0, 0, 0)))

    def goes(f, ch):
        ch.add('root', body(f))
        ch.add('root_rot', lean(f))
        ch.add('low', -0.45 * lean(f - 4))
        ch.add('breast', 0.28 * lean(f - 1) - 0.20 * lean(f - 5))
        ch.add('look', nod(f))
        for i, (s, (place, share, aim, palm, bow)) in enumerate(SCYTHE.items()):
            led(ch, f, s, share, place, aim, palm, bow, path((0, 0.0), (20, 30.0), (33, 34.0), (40, 20.0), (48, 2.0), (58, 12.0), (70, 0.0)))
            ch.add('claw' + s, shaken(f, held(f, 17, 22, 28, 31), 0.010, i, i + 3, i + 5))
        tucked(ch, f, 4, 20, 50, 74)
        drag = path((0, 0.0), (28, 0.0), (40, -1.0), (48, 0.6), (60, 0.0))
        for s in MID:  # (what it holds is left behind by the swing, and comes after)
            ch.add('claw' + s, (0.07 * float(drag(f)[0]), 0.0, 0.02 * float(drag(f - 3)[0])))
        ch.add('prob', path((0, (0, 0)), (22, (46, 22)), (33, (40, 20)), (46, (30, -30)), (56, (24, 10)), (78, (0, 0)))(f))
        waved(ch, f, n, 9.0, 12.0 * held(f, 0, 10, 56, 80), f / 16.0)
        for k in range(8):
            ch.add(f'lock{k}', (0.0, (26.0 + 4.0 * sin(2.1 * k)) * float(path((30, 0.0), (41, -1.0), (52, 0.55), (62, -0.2), (74, 0.0))(f - 0.5 * k)[0])))
        ch.add('gill', (12.0 * held(f, 6, 20, 30, 40) + 16.0 * rung(f - 46, 18.0, 9.0),))
        lie_flat(ch, 0.6 * held(f, 4, 18, 34, 50))
        for s in HIND:
            ch.add('curl' + s, (0.12 * held(f, 6, 20, 44, 66),))
        spent(ch, f, 50, 60, 66, n, 0.70, 1.0)
    c.layer(goes)
    c.layer(life.alive(n, 0.9, 2.0, beat=21.0))
    for s in HIND:
        c.plant('claw' + s, 0, n)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (suckers(0), proboscis(0), claws, suckers(1), proboscis(1))]
