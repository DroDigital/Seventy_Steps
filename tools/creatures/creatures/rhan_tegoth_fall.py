"""
Rhan-Tegoth broken off his balance, and his end (docs/creature_models/rhan_tegoth.md, Phase 18b). Staggered, what holds him up goes from under
him: he is thrown back on his haunches with his claws off the floor, rolls there like a full skin, and catches himself. His end, on the wax
figure's own model: he goes up on his limbs once more with the proboscis high, sits back, and the limbs fold in to him one after another
until he sits as the thing on the throne sat; the fur goes flat, the locks go down, and the three eyes set. What the game then does to him,
from the head down, is src/data/bossDeathsDeep.ts. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import rhan_tegoth_life as life
from rhan_tegoth_life import FORE, HIND, MID, held, rung, smooth
from rhan_tegoth_rig import LIMBS, LOCKS
from rhan_tegoth_ways import led, lie_flat, path, strike

FLUNG = {  # the claws thrown up as he goes back: the way each goes, when, and when it is down again
    'fR': ((-0.42, 1.15, 0.22), 1, 9, 13, 25), 'fL': ((0.34, 0.86, 0.34), 3, 11, 16, 28), 'mL': ((0.40, 0.55, 0.20), 2, 10, 14, 26), 'mR': ((-0.42, 0.72, 0.12), 4, 12, 17, 29)}
SHAKEN = {'mL': (0.02, -0.12, -0.10), 'mR': (0.04, -0.20, -0.14)}  # the same two while they hold his meal: jolted down and in to him


def stagger(stage):
    def make(sk, mod):
        c = strike('stagger' + ('@1' if stage else ''), stage)
        n = c.frames
        side = 1.0 if stage else -1.0
        body = path((0, (0, 0, 0)), (4, (0.02 * side, 0.03, -0.14), 'out'), (11, (0.08 * side, -0.14, -0.24)), (18, (0.02 * side, -0.19, -0.16)), (26, (-0.02 * side, -0.10, 0.05)), (n, (0, 0, 0)))
        lean = path((0, (0, 0, 0)), (5, (-15, 4 * side, 5 * side), 'out'), (12, (-21, 9 * side, 12 * side)), (19, (-9, 5 * side, 3 * side)), (25, (9, -3 * side, -4 * side)), (n - 5, (0, 0, 0)))
        nod = path((0, (0, 0, 0)), (5, (-20, 6 * side, 6 * side), 'out'), (12, (-13, -9 * side, -14 * side)), (19, (12, -4 * side, 6 * side)), (26, (16, 5 * side, 5 * side)), (n, (0, 0, 0)))

        def goes(f, ch):
            ch.add('root', body(f))
            ch.add('root_rot', lean(f))
            ch.add('low', -0.7 * lean(f - 3))
            ch.add('breast', 0.4 * lean(f - 2))
            ch.add('look', nod(f))
            ch.add('level', (-0.40 * held(f, 0, 5, 20, 32),))
            for s, (way, a, b, d, e) in FLUNG.items():
                t = held(f, a, b, d, e)
                o = np.asarray(SHAKEN[s] if stage == 0 and s in MID else way, float)
                ch.add('claw' + s, o * t)
                if stage or s in FORE:
                    ch.add('aim' + s, life.sided(s, 0.45 * t, 0.95 * t, 0.10 * t))
                    ch.add('jaw' + s, (34.0 * t,))
                ch.add('ripple' + s, (0.22 * t, 0.0))
            for s in HIND:  # (skidding back under him)
                t = held(f - (2.0 if s == 'hR' else 0.0), 2, 8, 12, 21)
                ch.add('claw' + s, life.sided(s, 0.12 * t, 0.07 * t, -0.10 * t))
            ch.add('prob', path((0, (0, 0)), (6, (46, 14 * side)), (14, (-16, -26 * side)), (23, (-26, 12 * side)), (n, (0, 0)))(f))
            life.wave_down(ch, 20.0 * held(f, 1, 6, 18, n), 14.0 * held(f, 1, 6, 18, n), f / 13.0)
            ch.add('morph_flare', (0.7 * held(f, 0, 4, 12, 22),))
            ch.add('gill', (24.0 * rung(f - 1.0, 15.0, 11.0) * (1.0 - smooth(24, n, f)),))
            ch.add('morph_gill', (0.7 * held(f, 1, 6, 16, 28),))
            for k in range(LOCKS):
                ch.add(f'lock{k}', np.array([-38.0, 26.0 * side * sin(1.3 * k + 0.4)]) * rung(f - 1.0 - 0.3 * k, 21.0, 10.0) * (1.0 - smooth(24, n, f)))
            for i in range(3):
                ch.add(f'eye{i}', (0.0, (20.0, -24.0, 17.0)[i] * held(f, 2, 7, 15, 26)))
                ch.add(f'morph_lid{i}', (0.5 * held(f - i, 8, 13, 17, 27),))
            ch.add('morph_ahead', (-0.30 * held(f, 0, 5, 20, 31),))
            quiet = 1.0 - smooth(24, n, f)
            for i, bone in enumerate(('breast', 'root', 'low')):
                life.swell(ch, bone, quiet * (0.055 * rung(f - 0.5 - i, 14.0, 9.0) + 0.06 * rung(f - 12 - i, 14.0, 9.0)) * np.array([1.0, -1.25, 0.9]))
            for i, fur in enumerate(('combT', 'combM', 'combB')):
                ch.add(fur, quiet * np.array([-17.0, 4.0 * side, 10.0 * side]) * rung(f - 1.0 - 1.3 * i, 25.0, 10.0))
            if stage == 0:
                ch.add('twist', (34.0 * rung(f - 2.0, 18.0, 9.0) * quiet,))
                ch.add('sag', (0.05 * rung(f - 3.0, 16.0, 9.0) * quiet,))
        c.layer(goes)
        c.layer(life.alive(n, 0.8, 0.7 + stage, beat=16.0))
        return c
    return make


FOLDED = {  # how each limb lies when he has sat back: where its claw is, when it comes there, the way it points, faces and bows
    'mR': ((-0.62, 0.62, 0.92), 26, 47, (0.62, -0.62, 0.30), (0.35, 0.10, -0.95), (-1.0, 0.45, -0.15)),
    'fL': ((0.44, 1.02, 1.12), 32, 54, (-0.62, -0.72, 0.10), (-0.20, 0.05, -1.0), (0.9, 0.75, 0.20)),
    'mL': ((0.66, 0.52, 0.90), 37, 60, (-0.60, -0.66, 0.30), (-0.35, 0.10, -0.95), (1.0, 0.45, -0.15)),
    'fR': ((-0.36, 0.94, 1.16), 43, 67, (0.60, -0.76, 0.10), (0.20, 0.05, -1.0), (-0.9, 0.75, 0.20)),
    'hL': ((1.02, 0.0, 0.30), 30, 56, (0.20, -0.95, 0.35), (-0.60, -0.30, -0.70), (0.75, 1.0, 0.10)),
    'hR': ((-1.06, 0.0, 0.22), 40, 64, (-0.20, -0.95, 0.35), (0.60, -0.30, -0.70), (-0.75, 1.0, 0.10)),
}


def death(sk, mod):
    c = strike('death', 1)
    n = c.frames
    r = life.rest(1)
    body = path((0, (0, 0, 0)), (6, (0.03, -0.10, -0.08), 'out'), (17, (0.02, 0.24, -0.10)), (22, (0.02, 0.25, -0.12)), (41, (0.0, -0.33, -0.10), 'in'), (47, (0.0, -0.30, -0.10)), (56, (0.0, -0.335, -0.09)), (n, (0.0, -0.34, -0.08)))
    lean = path((0, (0, 0, 0)), (6, (9, -5, -5), 'out'), (18, (-16, 5, 5)), (24, (-18, 6, 7)), (41, (-17, 2, 3)), (52, (-12, -2, -3)), (66, (-10, 0, -1)), (n, (-9, 0, -1)))
    nod = path((0, (0, 0, 0)), (6, (17, 6, 6), 'out'), (19, (-24, -4, -4)), (27, (-20, 3, 4)), (43, (12, 4, 7)), (56, (24, -2, -5)), (70, (28, -3, -7)), (n, (28, -3, -7)))

    def goes(f, ch):
        gone = smooth(26, 74, f)  # how much of him has left off
        ch.add('root', body(f))
        ch.add('root_rot', lean(f))
        ch.add('low', -0.5 * lean(f - 4))
        ch.add('breast', 0.25 * lean(f - 2) + np.array([5.0, 0.0, 0.0]) * gone)
        ch.add('look', nod(f))
        ch['level'] = r['level'] * (1.0 - 0.75 * smooth(30, 60, f))
        for s, (at, a, b, aim, palm, bow) in FOLDED.items():
            led(ch, f, s, path((a, 0.0), (b, 1.0)), lambda f, at=at: np.asarray(at, float), lambda f, v=aim: np.asarray(v, float), lambda f, v=palm: np.asarray(v, float), lambda f, v=bow: np.asarray(v, float))
            t = (f - a) / (b - a)
            if 0.0 < t < 1.0:
                ch.add('claw' + s, life.sided(s, 0.30 * sin(np.pi * t), 0.22 * sin(np.pi * t), 0.0))
            ch.add('jaw' + s, (24.0 * held(f, a - 14, a - 4, a + 6, b) - 12.0 * smooth(b - 8, b, f),))
            ch.add('curl' + s, (0.20 * smooth(a, b, f),))
            ch.add('ripple' + s, (0.11 * held(f, 2, 14, 24, b), f / 15.0))
        up = held(f, 8, 18, 25, 40)
        ch.add('prob', path((0, (0, 0)), (7, (-30, 10)), (19, (58, 0)), (27, (50, 8)), (44, (-22, 16)), (60, (-52, -4)), (n, (-54, -3)))(f))
        life.wave_down(ch, 18.0 * held(f, 2, 10, 30, 66), 12.0 * held(f, 2, 10, 30, 66), f / 13.0)
        ch.add('morph_flare', (0.9 * up,))
        ch.add('morph_gill', (0.8 * up + 0.35 * held(f, 40, 48, 50, 62) - 0.25 * gone,))
        ch.add('gill', (20.0 * up - 16.0 * gone,))
        for i in range(3):
            ch.add(f'eye{i}', np.array([(9.0, -6.0, 13.0)[i], (-6.0, 15.0, -11.0)[i]]) * smooth(34 + 6 * i, 52 + 6 * i, f))
            ch.add(f'morph_lid{i}', (0.55 * smooth(44 + 7 * i, 62 + 7 * i, f),))
            ch.add(f'sink{i}', (0.018 * smooth(44 + 7 * i, 62 + 7 * i, f),))
        for k in range(LOCKS):
            ch.add(f'lock{k}', np.array([24.0 + 9.0 * sin(1.7 * k), 13.0 * sin(2.3 * k)]) * smooth(30 + 2 * k, 52 + 2 * k, f))
        ch.add('locks', (-14.0 * gone,))
        lie_flat(ch, 1.3 * smooth(30, 66, f))
        for i, fur in enumerate(('furH', 'furT', 'furM', 'furB')):  # (from the head to the haunches)
            life.swell(ch, fur, -0.040 * smooth(26 + 6 * i, 46 + 6 * i, f))
        for i, bone in enumerate(('breast', 'root', 'low')):
            life.swell(ch, bone, -0.030 * gone + 0.05 * rung(f - 41 - i, 15.0, 8.0) * np.array([1.0, -1.3, 0.9]))
        e = smooth(0.0, 8.0, f) * (1.0 - gone)
        life.breath(ch, f / 19.0, 0.030 * e)
        life.stirs(ch, f / 24.0, 0.9 * e)
        life.winds(ch, f / 28.0, 11.0 * e)
        life.stares(ch, f / 80.0, 2, 0.8, 0.8 * e)
    c.layer(goes)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (stagger(0), stagger(1), death)]
