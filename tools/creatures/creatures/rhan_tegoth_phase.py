"""
Rhan-Tegoth found at his meal, and fed (docs/creature_models/rhan_tegoth.md, Phase 18b; docs/PHASE_CHANGES.md). Found, he is sunk over what he
holds with his eyes filmed and his coat laid flat, drinking; the eyes come up, one and then two; then the proboscis is drawn out of it and
pointed at you, and the whole coat turns after it. At half his strength he closes both front claws on it beside the central pair, every mouth
of his breast takes hold, and he wrings it: three times, tighter each time, and something in it cracks. His gills fill. He flings it away, his
head goes up, and the trumpet breaks out of him; the coat rises from his head to his haunches, the locks lift, and he heaves himself forward
on to all six. What he threw falls light and dry, folds, and comes to pieces where it lies. Nothing of it bleeds: "bloodless", says the tale.
Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import rhan_tegoth_life as life
from keykit import Clip
from rhan_tegoth_gait import lifted
from rhan_tegoth_life import FORE, HIND, MID, bump, held, rung, smooth
from rhan_tegoth_rig import LIMBS, LOCKS
from rhan_tegoth_ways import led, lie_flat, path, reaches, shaken

AT_IT = np.array([0.03, 1.02, 1.50])  # the place on the hide the proboscis is at


def drinks(ch, at, deep):
    """One long draught, from the end of the proboscis to the breast: `at` from nought to one."""
    if -0.15 < at < 1.3:
        life.swallowed(ch, at, 0.26 * deep)
        ch.add('prob_long', (-0.030 * deep * bump(at, -0.15, 0.4),))
        ch.add('sag', (-0.022 * deep * bump(at, -0.15, 0.6),))
        for i, bone in enumerate(('breast', 'root', 'low')):
            life.swell(ch, bone, 0.034 * deep * bump(at - 0.12 * i, 0.70, 1.15))


# -- found -----------------------------------------------------------------------------------------------------------------------------------

FOUND = 384  # the scene bids it at 0.2 s; its croak is on frame 156, its second line on 222, his name on 348 (src/data/cutscenesMore.ts)
EYES_UP = (150, 164, 176)  # one, then two
OUT = 214  # the proboscis is drawn out of it


def arrive(sk, mod):
    n = FOUND
    c = Clip('arrive', n, base=life.rest(0))
    body = path((0, (0, 0, 0)), (22, (0.0, -0.07, 0.03)), (148, (0.0, -0.06, 0.05)), (200, (0.0, -0.03, 0.0)), (250, (0.01, 0.05, -0.07)), (292, (0.0, 0.06, -0.06)), (330, (0.0, -0.02, 0.07)), (n, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (22, (8, 1, 2)), (90, (9, -3, -3)), (148, (8, 1, 2)), (200, (4, 0, 0)), (250, (-6, -2, -2)), (292, (-7, 3, 3)), (330, (4, 1, 0)), (n, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (22, (27, 3, 3)), (80, (29, 5, 5)), (140, (28, -2, 1)), (158, (22, -2, 2)), (186, (9, 0, 1)), (212, (7, 0, 0)), (244, (-8, 0, -3)), (276, (-9, 4, 5)), (304, (-7, -5, -6)), (340, (3, 0, 0)),
               (n - 8, (0, 0, 0)))

    def found(f, ch):
        ch.add('root', body(f))
        ch.add('root_rot', lean(f))
        ch.add('low', -0.5 * lean(f - 8))
        ch.add('breast', 0.4 * lean(f - 4))
        ch.add('look', nod(f))
        on, alive = held(f, 2, 24, OUT, OUT + 14), life.envelope(f, n, 20)
        sunk = held(f, 0, 24, 150, 236)
        ch['prob_on'], ch['prob_at'] = np.array([on]), AT_IT + (0.05 * sin(f / 31.0), 0.02 * sin(f / 17.0), 0.0)
        ch.add('prob_long', (0.09 * on - 0.09 * bump(f, OUT - 4, OUT + 22) + 0.17 * held(f, OUT + 16, OUT + 34, 300, 330),))
        for a, long, deep in ((14, 34, 1.0), (44, 32, 1.0), (72, 30, 0.9), (98, 28, 1.1), (122, 26, 1.0), (188, 30, 1.3)):
            drinks(ch, (f - a) / long, deep)
        point = held(f, OUT + 12, OUT + 36, 300, 332)
        ch.add('prob', (30.0 * point + 16.0 * bump(f, OUT, OUT + 26), 11.0 * point * sin((f - OUT) / 13.0)))
        life.wave_down(ch, 3.0 * alive + 9.0 * point, 3.0 * alive + 7.0 * point, f / 23.0)
        ch.add('morph_flare', (point * (0.35 + 0.65 * max(0.0, sin((f - OUT) / 7.0)) ** 2),))
        for i, at in enumerate(EYES_UP):
            film = smooth(2, 26, f) * (1.0 - smooth(at, at + 11, f))
            ch.add(f'morph_lid{i}', (film,))
            ch.add(f'sink{i}', (0.020 * film,))
            seen = held(f, at + 3, at + 12, 330, n - 6)
            ch.add(f'eye{i}', np.array([-15.0, 0.0]) * seen * held(f, at, at + 10, 216, 250) + 9.0 * bump(f, at + 16, at + 30) * np.array([0.2, (1, -1, 1)[i]]))
        lie_flat(ch, 0.95 * held(f, 0, 26, OUT, OUT + 40))
        for i, fur in enumerate(('furH', 'furT', 'furM', 'furB')):  # (and the coat turns after it, from his head back)
            life.swell(ch, fur, 0.035 * held(f, OUT + 16 + 9 * i, OUT + 34 + 9 * i, 306, 350))
        ch.add('morph_ahead', (0.72 * held(f, OUT + 12, OUT + 48, 306, 352),))
        ch.add('locks', (-22.0 * sunk + 20.0 * point,))
        for k in range(LOCKS):
            ch.add(f'lock{k}', (0.0, 7.0 * alive * sin(f / 26.0 + 1.9 * k)))
        for i, s in enumerate(MID):  # (it is held up close, and drawn closer when he has seen you)
            up = held(f - 3 * i, 4, 26, 206, 236)
            hers = held(f - 4 * i, 232, 262, 310, 350)
            ch.add('claw' + s, life.sided(s, -0.02 * hers, 0.07 * up + 0.012 * alive * sin(f / 19.0 + i), -0.06 * up - 0.13 * hers))
            ch.add('jaw' + s, (6.0 * bump(f, 226 + 9 * i, 250 + 9 * i),))
        ch.add('twist', (6.0 * alive * sin(f / 37.0) + 10.0 * bump(f, 228, 280),))
        for s, a, z in (('fR', 246, 272), ('fL', 268, 292)):  # (each front claw is set down nearer you)
            t = (f - a) / (z - a)
            nearer = smooth(a, z, f) * (1.0 - smooth(334, 356, f))
            ch.add('claw' + s, (0.0, 0.17 * bump(t, 0.0, 1.0) + 0.07 * bump(f, 334, 356), 0.17 * nearer))
            lifted(ch, s, t if 0.0 < t < 1.0 else 0.0, 0.8)
        breath = alive * (0.020 + 0.016 * smooth(156, 230, f))
        life.breath(ch, f / 76.0, breath)
        life.stirs(ch, f / 70.0, (0.35 + 0.65 * smooth(200, 260, f)) * alive)
        life.winds(ch, f / 82.0, (5.0 + 7.0 * smooth(170, 240, f)) * alive)
        life.writhes(ch, f / 95.0, 0.045 * alive)
        ch.add('morph_gill', (0.45 * point * (0.6 + 0.4 * sin(f / 9.0)),))
        ch.add('gill', (9.0 * point - 6.0 * sunk,))
    c.layer(found)
    c.mark(snd_drink=[18, 74, 124], snd_lids=EYES_UP[0], snd_draw=OUT - 2, snd_sniff=[238, 284])
    return c


# -- fed --------------------------------------------------------------------------------------------------------------------------------------

LONG = 186
CLOSED = 34  # all four claws have it
WRINGS = ((38, 50, 0.45), (56, 69, 0.75), (76, 91, 1.10))  # when each begins and is at its tightest, and how tight
BREAK = 104  # it is let go, and he cries out
FALLS = 137  # it is on the floor
APART = (143, 176)  # and comes to pieces
SWAP = 158  # he has all six under him

ROUND = {  # the front claws, on it beside the others
    'fR': (path((0, (-1.08, 0.0, 1.33)), (12, (-1.12, 0.62, 1.62), 'cr'), (24, (-0.62, 1.20, 1.78), 'cr'), (CLOSED, (-0.22, 1.15, 1.44), 'cr'), (92, (-0.21, 1.15, 1.42)), (BREAK - 3, (-0.24, 1.17, 1.40)),
                (BREAK + 6, (-0.70, 1.92, 1.66), 'cr'), (BREAK + 14, (-1.08, 2.02, 1.50), 'cr'), (BREAK + 24, (-1.16, 0.95, 1.72), 'cr'), (BREAK + 32, (-1.08, 0.0, 1.33), 'cr')),
           path((4, (-0.17, -0.87, 0.47)), (20, (0.45, 0.35, 0.60)), (CLOSED, (0.72, 0.05, 0.10)), (BREAK - 2, (0.72, 0.05, 0.05)), (BREAK + 8, (-0.30, 0.80, 0.55)), (BREAK + 16, (-0.40, 0.45, 0.80)), (BREAK + 32, (-0.17, -0.87, 0.47))),
           path((4, (0.35, -0.40, -0.94)), (20, (0.55, 0.05, -0.80)), (CLOSED, (0.10, 0.10, -1.0)), (BREAK - 2, (0.05, 0.10, -1.0)), (BREAK + 8, (0.60, -0.10, 0.75)), (BREAK + 16, (0.30, -0.70, 0.60)), (BREAK + 32, (0.35, -0.40, -0.94))),
           path((0, (-0.12, 1.0, 0.33)), (CLOSED, (-0.95, 0.75, 0.30)), (BREAK, (-0.95, 0.75, 0.25)), (BREAK + 32, (-0.12, 1.0, 0.33)))),
    'fL': (path((3, (1.05, 0.0, 1.38)), (16, (1.14, 0.70, 1.62), 'cr'), (28, (0.60, 1.18, 1.78), 'cr'), (CLOSED + 3, (0.24, 1.12, 1.45), 'cr'), (92, (0.23, 1.14, 1.42)), (BREAK - 1, (0.28, 1.17, 1.40)),
                (BREAK + 8, (1.30, 1.55, 1.72), 'cr'), (BREAK + 17, (1.72, 1.40, 1.42), 'cr'), (BREAK + 29, (1.30, 0.70, 1.62), 'cr'), (BREAK + 38, (1.05, 0.0, 1.38), 'cr')),
           path((6, (0.17, -0.87, 0.47)), (24, (-0.45, 0.35, 0.60)), (CLOSED + 3, (-0.72, 0.05, 0.10)), (BREAK, (-0.72, 0.05, 0.05)), (BREAK + 4, (0.05, 0.15, 0.95)), (BREAK + 9, (0.45, 0.05, 0.88)), (BREAK + 18, (0.70, -0.25, 0.65)), (BREAK + 38, (0.17, -0.87, 0.47))),
           path((6, (-0.35, -0.40, -0.94)), (24, (-0.55, 0.05, -0.80)), (CLOSED + 3, (-0.10, 0.10, -1.0)), (BREAK, (-0.05, 0.10, -1.0)), (BREAK + 4, (-0.85, 0.05, -0.30)), (BREAK + 9, (-0.75, -0.40, 0.40)), (BREAK + 18, (-0.45, -0.85, 0.15)), (BREAK + 38, (-0.35, -0.40, -0.94))),
           path((3, (0.12, 1.0, 0.33)), (CLOSED + 3, (0.95, 0.75, 0.30)), (BREAK, (0.95, 0.75, 0.25)), (BREAK + 14, (0.95, 0.80, 0.20)), (BREAK + 38, (0.12, 1.0, 0.33)))),
}
DOWN = {  # the central claws, from the throw to the floor
    'mR': (BREAK + 14, 34, ((-0.66, 1.08, 1.40), (-1.35, 1.15, 1.25), (-1.95, 0.62, 0.62))),
    'mL': (BREAK + 4, 38, ((0.66, 1.22, 1.40), (1.95, 1.45, 1.20), (2.05, 0.78, 0.52)))}
FLIGHT = path((BREAK - 1, (0.05, 1.14, 1.42)), (BREAK + 7, (0.95, 1.66, 1.62), 'cr'), (BREAK + 14, (1.72, 1.78, 1.58), 'cr'), (BREAK + 22, (2.30, 1.30, 1.44), 'cr'), (BREAK + 28, (2.62, 0.66, 1.34), 'cr'), (FALLS, (2.76, 0.07, 1.30), 'linear'),
              (LONG, (2.80, 0.06, 1.30)))
SPIN = path((BREAK - 1, (0, 0, 0)), (BREAK + 10, (40, 70, -30)), (BREAK + 22, (-25, 150, 25)), (FALLS, (0, 205, 0)), (LONG, (0, 208, 0)))


def phase(sk, mod):
    n = LONG
    c = Clip('phase', n, base=life.rest(0))
    end = life.rest(1)
    body = path((0, (0, 0, 0)), (14, (0, 0.05, -0.04)), (CLOSED, (0, -0.04, 0.03)), (92, (0, -0.10, 0.02)), (BREAK - 1, (0, -0.13, -0.02)), (BREAK + 9, (0.05, 0.30, -0.10), 'out'), (BREAK + 22, (0.0, 0.24, -0.02)),
                (BREAK + 40, (0, 0.03, 0.22)), (BREAK + 52, (0, 0.13, 0.05)), (n, tuple(end['root'] - life.rest(0)['root'])))
    lean = path((0, (0, 0, 0)), (14, (-5, 0, 0)), (CLOSED, (6, 0, 0)), (92, (11, 0, 0)), (BREAK - 1, (14, 3, 0)), (BREAK + 9, (-17, 12, 5), 'out'), (BREAK + 24, (-15, 0, -3)), (BREAK + 40, (9, -3, 2)), (BREAK + 54, (-3, 0, 0)), (n - 10, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (12, (-9, 0, 0)), (30, (6, 4, 3)), (62, (5, -6, -6)), (92, (8, 5, 6)), (BREAK - 1, (15, 0, 0)), (BREAK + 8, (-24, 0, 0), 'out'), (BREAK + 26, (-29, 7, 5)), (BREAK + 40, (5, -5, -4)), (BREAK + 56, (-4, 3, 2)),
               (n, (0, 0, 0)))
    tight = path((CLOSED, 0.0), (38, 0.05), (50, 0.45), (56, 0.36), (69, 0.75), (76, 0.62), (91, 1.10), (BREAK - 1, 1.14))
    turn = path((CLOSED, 0.0), (50, 1.0), (56, 0.55), (69, -1.0), (76, -0.5), (91, 1.25), (BREAK - 1, 1.3), (BREAK + 8, 0.0))

    def fed(f, ch):
        on = smooth(BREAK, n - 4, f)  # how much of him is of the second half
        for key in ('locks', 'gill', 'morph_gill', 'prob'):
            ch[key] = ch.v(key) + (end[key] - life.rest(0)[key]) * smooth(BREAK + 20, n - 6, f)
        for s in FORE:
            ch['jaw' + s] = ch.v('jaw' + s) + (end['jaw' + s] - life.rest(0)['jaw' + s]) * on
            ch['claw' + s] = ch.v('claw' + s) + (end['claw' + s] - life.rest(0)['claw' + s]) * smooth(BREAK, BREAK + 26, f)  # (nearer in, now that nothing is held between; it is still in the air)
        ch.add('root', body(f))
        ch.add('root_rot', lean(f))
        ch.add('low', -0.55 * lean(f - 5))
        ch.add('breast', 0.35 * lean(f - 2))
        ch.add('look', nod(f))
        t, w = float(tight(f)[0]) * (f < BREAK), float(turn(f)[0])
        strain = held(f, 34, 92, BREAK - 2, BREAK + 4)
        ch.add('root', shaken(f, strain, 0.017, 0, 1, 2))
        ch.add('root_rot', shaken(f, strain, 1.6, 3, 4, 5) + np.array([0.0, 5.0 * w, 4.0 * w]) * (f < BREAK + 8))
        ch.add('look', shaken(f, strain, 2.6, 6, 7, 8))
        # what he holds: drawn in to the breast, wrung between the claws of either side, let go, and thrown down
        ch['hold'] = np.array([1.0 - smooth(BREAK - 1, BREAK + 6, f)])
        ch['morph_wrung'] = np.array([min(1.0, 0.95 * t) if f < BREAK else 0.95 - 0.45 * smooth(BREAK, FALLS, f)])
        ch['fell'], ch['fell_rot'] = FLIGHT(f), SPIN(f)
        ch['fold'] = np.array([75.0 * held(f, BREAK, BREAK + 10, BREAK + 24, FALLS + 5) - 20.0 * bump(f, FALLS, FALLS + 9)])
        ch['morph_away'] = np.array([smooth(*APART, f)])
        ch.add('sag', (-0.05 * smooth(CLOSED - 6, 46, f),))
        ch.add('twist', (62.0 * w * min(1.0, t),))
        if f >= APART[1]:  # (nothing is left of it: it is carried where the second half carries it)
            ch['fell'] = FLIGHT(f) + (end['fell'] - FLIGHT(f)) * smooth(APART[1], n - 1, f)
            ch['fell_rot'] = SPIN(f) * (1.0 - smooth(APART[1], n - 1, f))
        drawn = smooth(12, CLOSED, f)
        for i, s in enumerate(MID):  # (up against the breast, and one claw over while the other goes under)
            at = np.array(life.sided(s, 0.60 + 0.07 * min(t, 1.0), 1.14 + 0.12 * w * (1 if s == 'mL' else -1) * min(1.0, t), 1.40))
            ch['claw' + s] = ch.v('claw' + s) + (at - ch.v('claw' + s)) * drawn
            ch['ride' + s] = np.array([1.0 - drawn])
            a, z, way = DOWN[s][0], DOWN[s][1], DOWN[s][2]
            off = BREAK + (0 if s == 'mL' else 3)
            if f > off:
                place = path((off, way[0]), (a, way[1], 'cr'), (a + 14, way[2], 'cr'), (off + z, tuple(end['claw' + s]), 'cr'))
                e = smooth(off, off + 5, f)
                ch['claw' + s] = ch.v('claw' + s) + (place(f) - ch.v('claw' + s)) * e
                k = smooth(off + 4, off + z - 6, f)
                for name in ('aim', 'palm', 'bow'):
                    ch[name + s] = ch.v(name + s) + (end[name + s] - ch.v(name + s)) * k
                ch['jaw' + s] = ch.v('jaw' + s) + (end['jaw' + s] - ch.v('jaw' + s)) * k + 38.0 * bump(f, off - 2, off + z)
        for i, (s, (place, aim, palm, bow)) in enumerate(ROUND.items()):
            led(ch, f, s, path((3 * i, 0.0), (6 + 3 * i, 1.0), (BREAK + 30 + 6 * i, 1.0), (BREAK + 40 + 6 * i, 0.0)), place, aim, palm, bow,
                path((0, 0.0), (22, 34.0), (CLOSED + 3 * i, 0.0), (BREAK - 2, -2.0), (BREAK + 6, 36.0), (BREAK + 20, 26.0), (BREAK + 36, 0.0)))
            if CLOSED < f < BREAK:
                ch.add('claw' + s, np.array([0.0, 0.11 * w * (1 if s == 'fL' else -1) * min(1.0, t), 0.0]))
        for i, s in enumerate(HIND):  # (each hind claw is set again as he heaves himself forward)
            u = (f - (BREAK + 26 + 9 * i)) / 15.0
            if 0.0 < u < 1.0:
                ch.add('claw' + s, life.sided(s, 0.10 * bump(u, 0, 1), 0.15 * bump(u, 0, 1), 0.10 * sin(tau * u) * bump(u, 0, 1)))
                lifted(ch, s, u, 0.8)
        # the breast takes hold of it, and drinks
        reaches(ch, f, 1.0 * held(f, 18, 36, BREAK - 4, BREAK + 6))
        for i in range(3):
            a = WRINGS[i][0] + 4
            for j, bone in enumerate(('breast', 'root', 'low')):
                life.swell(ch, bone, (0.030 + 0.012 * i) * bump(f - 4 * j, a, a + 20))
        ch['prob_on'], ch['prob_at'] = np.array([held(f, 16, 32, 88, BREAK - 4)]), np.array([0.0, 1.10, 1.50])
        for a, long in ((36, 20), (54, 18), (70, 16), (84, 14)):
            drinks(ch, (f - a) / long, 1.0)
        # and the trumpet
        fills, blown = held(f, 58, BREAK - 6, BREAK, BREAK + 24), held(f, BREAK - 2, BREAK + 4, BREAK + 24, BREAK + 40)
        ch.add('morph_gill', (1.05 * fills + 0.30 * blown * (0.5 + 0.5 * sin(tau * f / 5.0)),))
        ch.add('gill', (24.0 * fills + 8.0 * blown * sin(tau * f / 5.0),))
        ch.add('prob', path((BREAK - 6, (0, 0)), (BREAK - 1, (-46, 0)), (BREAK + 7, (74, 0), 'out'), (BREAK + 24, (80, 0)), (BREAK + 42, (-14, 9)), (BREAK + 60, (0, 0)))(f))
        ch.add('prob_long', (0.20 * blown,))
        ch.add('morph_flare', (1.0 * blown + 0.6 * strain,))
        for i in range(life.PROB):
            life.swell(ch, f'prob{i}', 0.13 * blown * (0.6 + 0.4 * sin(tau * (f / 4.0 - 0.2 * i))))
        for i, bone in enumerate(('breast', 'root', 'low')):
            life.swell(ch, bone, 0.080 * held(f - i, 60, BREAK - 3, BREAK, BREAK + 28))
        ch.add('root', shaken(f, blown, 0.015, 0, 1, 2))
        ch.add('look', shaken(f, blown, 1.8, 3, 4, 5))
        for i, fur in enumerate(('furH', 'furT', 'furM', 'furB')):  # the coat rises, from the head to the haunches, past its height, and settles
            a = BREAK + 2 + 9 * i
            ch['scale_' + fur] = np.asarray(ch['scale_' + fur], float) + (life.END[1] - life.END[0]) * smooth(a, a + 14, f) + 0.085 * held(f - i, 58, BREAK - 3, BREAK, BREAK + 28) + 0.075 * bump(f, a, a + 26)
        for k in range(LOCKS):
            a = BREAK + 6 + 2.5 * k
            ch.add(f'lock{k}', (-38.0 * bump(f, a, a + 34) + 12.0 * held(f, 10, 34, BREAK - 4, BREAK + 8), 14.0 * bump(f, a, a + 34) * sin(2.4 * k)))
        for i in range(3):
            ch.add(f'eye{i}', (-9.0 * blown, 0.0))
            ch.add(f'morph_lid{i}', (0.55 * held(f, 24, 44, BREAK - 5, BREAK + 2),))
        life.quakes(ch, f, BREAK, 0.045)
        life.quakes(ch, f, BREAK + 34, 0.055)
        life.combed(ch, f, BREAK, (-12.0, 6.0, 0.0))
        life.combed(ch, f, BREAK + 34, (13.0, 0.0, 0.0))
        settled = 1.0 - smooth(n - 22, n - 3, f)
        for key in ('root_rot', 'root'):  # (it all has died away by the end)
            ch[key] = end[key] + (ch.v(key) - end[key]) * settled if f > n - 22 else ch.v(key)
    c.layer(fed)
    c.layer(life.alive(n, 0.9, 0.0, beat=22.0))
    c.mark(cry=BREAK, swap=SWAP, snd_fasten=CLOSED - 6, snd_wring=[w[0] + 3 for w in WRINGS], snd_crack=[WRINGS[1][1] - 2, WRINGS[2][1] - 1], snd_fill=64, snd_trumpet=BREAK, snd_flop=FALLS, snd_crumble=APART[0] + 1,
           snd_heave=BREAK + 32)
    return c


def clips(sk, mod):
    return [arrive(sk, mod), phase(sk, mod)]
