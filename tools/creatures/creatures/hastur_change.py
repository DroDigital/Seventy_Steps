"""
Hastur's coming, his two changes, and his end (docs/creature_models/hastur.md, Phase 18c). There is a heap of yellow cloth on the ground, and it is
lifted up from the inside, the hood last of all. At half his strength everything on him stops; the dark in the hood stirs, and a pale face rises
in it brow first, a little crooked, and is drawn straight. At a fifth both hands take hold of the mantle at the breast and part it, slowly, and
there are tatters behind the tatters, further in than he is deep, and a light a long way down; and what trailed on the ground streams out from
him and never lies down again. When he falls the face sinks first, the hands go back into the sleeves, and the mantle stands a moment with nobody
in it. None of it bleeds. Channels are hastur_solve.py's. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin

import numpy as np

import hastur_life as life
import hastur_rig as rig_
from hastur_life import bump, grown, held, led, path, rung, smooth
from hastur_wide import emptied, tucked
from keykit import Clip

COMES, UP, BENDS = 372, 100, 146  # his coming: he is up by this frame, and leans to you by this one


def arrive(sk, mod):
    n = COMES
    c = Clip('arrive', n, base=life.rest(0))
    lies = path((1, 0.0), (17, 1.0, 'in'), (26, 1.0), (44, 0.86), (62, 0.52), (UP - 14, 0.10), (UP, 0.0))
    chest = path((UP - 24, (0, 0, 0)), (UP - 4, (0.0, 0.26, -0.10)), (UP + 14, (0.0, 0.20, -0.16)), (BENDS, (0.02, -0.12, 0.66)), (BENDS + 54, (0.04, -0.14, 0.70)), (BENDS + 92, (0.0, 0.22, -0.12)), (BENDS + 140, (0.0, 0.14, -0.06)), (n - 8, (0, 0, 0)))
    lean = path((UP - 24, (0, 0, 0)), (UP, (-7, 3, 2)), (UP + 14, (-6, 4, 3)), (BENDS, (17, -4, -3)), (BENDS + 54, (19, -7, -5)), (BENDS + 92, (-7, 3, 2)), (BENDS + 140, (-4, 4, 3)), (n - 8, (0, 0, 0)))
    nod = path((UP - 10, (0, 0, 0)), (UP + 12, (-10, -4, -5)), (BENDS + 3, (12, 6, 6)), (BENDS + 30, (15, -7, -8)), (BENDS + 56, (13, -9, -10)), (BENDS + 96, (-15, 2, 3)), (BENDS + 144, (-10, 6, 4)), (n - 4, (0, 0, 0)))

    def comes(f, ch):
        t = lies(f)[0]
        ch['hood_flat'] = np.array([held(f, 4, 16, UP - 22, UP + 16)])
        emptied(ch, t)
        ch.add('chest', chest(f))
        ch.add('chest_rot', lean(f))
        ch.add('hood_rot', nod(f) + np.array([22.0, 0.0, 12.0]) * held(f, 30, UP - 20, UP - 12, UP + 14))
        ch.add('peak', 0.6 * nod(life.after(f, n, 5)) * [1.0, 0.5, 1.0] + np.array([-16.0, 0.0, 9.0]) * rung(f - UP - 2, 34.0, 15.0) * (1.0 - smooth(n - 90, n - 40, f)))
        for s, w, late in (('L', 1.0, 0.0), ('R', -1.0, 7.0)):
            g = f - late
            away = held(g, 2, 14, 62, UP + 2)
            tucked(ch, s, away)
            ch.add('cheek' + s, (0.0, 12.0 * w * held(f, BENDS - 18, BENDS + 4, BENDS + 52, BENDS + 84), 0.0))
        led(ch, f, 'L', (UP + 8, 0.0, ((0.98, 2.72, 1.30), (0.10, -0.90, 0.42), (-0.72, 0.20, 0.66)), 16.0, 4.0), (BENDS + 6, 1.0, ((0.92, 4.10, 2.40), (0.10, 0.62, 0.78), (0.04, -0.78, 0.62)), -4.0, 8.0),
            (BENDS + 54, 1.0, ((0.88, 4.24, 2.56), (0.06, 0.72, 0.69), (0.02, -0.68, 0.73)), 0.0, 10.0), (BENDS + 88, 1.0, ((1.92, 3.96, 1.30), (0.72, -0.10, 0.68), (0.0, -0.60, 0.80)), 4.0, 9.0), (n - 60, 0.0, ((1.20, 2.90, 1.30), (0.20, -0.80, 0.50), (-0.60, 0.20, 0.70)), 14.0, 4.0))
        fills = held(f, UP - 40, UP - 6, UP + 6, UP + 40)
        ch.add('belly', (0.20 * fills,))
        calm = life.envelope(f, n, 14)
        life.folds(ch, f / 40.0, (0.9 - 0.5 * t) * calm)
        life.ripples(ch, f / 40.0, (0.10 + 0.16 * fills) * calm)
        life.water(ch, f / 24.0, (0.6 + 0.9 * held(f, BENDS - 20, BENDS, BENDS + 50, BENDS + 80)) * calm)
        life.cowl(ch, f / n, 5, 0.8, calm)
        life.fingers(ch, f / 52.0, 9.0 * calm * smooth(UP, UP + 30, f))
        life.lips(ch, f / n, 5, 1.1, calm)
        word = held(f, BENDS - 8, BENDS + 8, BENDS + 48, BENDS + 66) * max(0.0, sin((f - BENDS) / 5.5)) ** 1.5
        ch.add('dark', (0.0, 0.0, 0.12 * word))
        ch.add('flare', (24.0 * held(f, 40, UP - 6, UP + 2, UP + 44),))
        ch.add('feet', np.stack([0.0 * rig_.COLUMN, 0.10 * np.maximum(0.0, np.sin(f / 9.0 - 1.1 * np.arange(12))) * held(f, 28, 50, UP - 10, UP + 14), 0.0 * rig_.COLUMN], 1).ravel())
    c.layer(comes)
    c.mark(snd_rise=[28, 66], snd_wind=UP - 4, snd_stir=BENDS - 12, snd_drag=[BENDS + 60, BENDS + 176])
    return c


FACE, CROOKED, STRAIGHT, SWAP = 214, 122, 140, 164


def turned(ch, t, a, b):
    """How he is carried goes from one phase's way to another's."""
    one, two = life.rest(a), life.rest(b)
    for k in one:
        if not k.startswith('morph_') and not np.array_equal(one[k], two[k]):
            ch.add(k, t * (two[k] - one[k]))


def face(sk, mod):
    n = FACE
    c = Clip('phase', n, base=life.rest(0))
    chest = path((0, (0, 0, 0)), (22, (0.0, -0.24, 0.10)), (64, (0.0, -0.30, 0.14)), (CROOKED, (0.0, -0.06, 0.06)), (STRAIGHT + 4, (0.0, 0.02, 0.0)), (STRAIGHT + 26, (0.0, 0.18, -0.10)), (n, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (22, (9, 2, 2)), (64, (12, -2, -2)), (CROOKED, (5, -3, -3)), (STRAIGHT + 4, (2, 0, 0)), (STRAIGHT + 28, (-6, 4, 2)), (n, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (24, (20, 3, 3)), (66, (24, 4, 5)), (CROOKED, (4, -4, -9)), (STRAIGHT - 6, (3, -4, -10)), (STRAIGHT + 1, (0, 3, 5), 'snap'), (STRAIGHT + 12, (-2, 0, 0)), (STRAIGHT + 34, (-7, -5, 2)), (n, (0, 0, 0)))
    rises = path((0, (0, 0, 0)), (28, (0.0, -0.46, -0.44)), (44, (0.0, -0.46, -0.44)), (72, (0.0, -0.30, -0.24)), (100, (0.02, -0.05, -0.05)), (CROOKED, (0.02, 0.0, 0.0)), (STRAIGHT, (0, 0, 0)))
    faces = path((0, (0, 0, 0)), (28, (46, 6, 24)), (44, (46, 6, 24)), (72, (40, 5, 22)), (100, (17, -4, 19)), (CROOKED, (5, -6, 17)), (STRAIGHT - 5, (5, -6, 18)), (STRAIGHT, (0, 1, -4), 'snap'), (STRAIGHT + 8, (0, 0, 0)))

    def comes(f, ch):
        turned(ch, smooth(STRAIGHT - 30, STRAIGHT + 34, f), 0, 1)
        ch.add('chest', chest(f))
        ch.add('chest_rot', lean(f))
        ch.add('hood_rot', nod(f))
        ch.add('peak', 0.6 * nod(life.after(f, n, 5)) * [1.0, 0.5, 1.0])
        ch['morph_faceaway'] = np.array([1.0 - smooth(36, 46, f)])
        ch['face'], ch['face_rot'] = rises(f), faces(f)
        moves = held(f, 24, 58, CROOKED - 6, STRAIGHT + 20)
        life.water(ch, f / (17.0 - 5.0 * moves), 1.7 * moves + 0.4 * life.envelope(f, n))
        ch.add('dark', (0.0, 0.02 * sin(f / 8.0) * moves, 0.10 * held(f, 30, 70, 88, CROOKED)))
        for s, w, late in (('L', 1.0, 0), ('R', -1.0, 5)):  # (the cloth about the hood lifts aside to let you see it)
            aside = held(f - late, 74, 112, STRAIGHT + 6, STRAIGHT + 50)
            ch.add('cheek' + s, (-4.0 * aside, 19.0 * w * aside, 0.0))
            led(ch, f - late, s, (18, 0.0, (life.sided(s, 0.94, 3.60, 1.50), life.sided(s, 0.0, 0.50, 0.86), life.sided(s, -0.70, 0.30, 0.62)), 20.0, 3.0),
                (66, 1.0, (life.sided(s, 0.96, 4.70, 1.76), life.sided(s, -0.06, 0.95, 0.30), life.sided(s, -0.92, 0.0, -0.38)), 24.0, 2.0),
                (104, 1.0, (life.sided(s, 1.00, 5.12, 1.72), life.sided(s, -0.04, 0.97, 0.20), life.sided(s, -0.92, 0.0, -0.38)), 14.0, 5.0),
                (STRAIGHT - 5, 1.0, (life.sided(s, 1.00, 5.16, 1.70), life.sided(s, -0.04, 0.97, 0.20), life.sided(s, -0.92, 0.0, -0.38)), 14.0, 5.0),
                (STRAIGHT + 2, 1.0, (life.sided(s, 1.14, 5.02, 1.84), life.sided(s, 0.10, 0.94, 0.34), life.sided(s, -0.84, 0.0, 0.54)), -10.0, 12.0, 'out'),
                (STRAIGHT + 44, 0.0, (life.sided(s, 1.36, 3.70, 1.80), life.sided(s, 0.36, -0.10, 0.90), life.sided(s, -0.20, 0.50, 0.84)), 6.0, 9.0))
        ch.add('brow', (-9.0 * held(f, 80, 116, STRAIGHT, STRAIGHT + 44), 0.0, 0.0))
        still = held(f, 0, 14, 40, 78)  # (all of it stops, before anything comes)
        alive = life.envelope(f, n, 12) * (1.0 - 0.95 * still)
        life.folds(ch, f / 30.0, 1.0 * alive)
        life.ripples(ch, f / 30.0, 0.12 * alive + 0.12 * held(f, STRAIGHT - 2, STRAIGHT + 8, STRAIGHT + 20, n - 6))
        life.cowl(ch, f / n, 4, 0.5, alive)
        life.lips(ch, f / n, 4, 0.9, alive)
        ch.add('flare', (20.0 * rung(f - STRAIGHT, 40.0, 18.0) * (1.0 - smooth(n - 24, n, f)) + 9.0 * held(f, 80, 116, STRAIGHT, n - 10),))
        ch.add('belly', (0.14 * bump(f, STRAIGHT, STRAIGHT + 54),))
    c.layer(comes)
    c.mark(swap=SWAP, snd_stir=[30, 66], snd_dry=STRAIGHT - 3, snd_wind=STRAIGHT + 6)
    return c


OPENS, WIDE, SWAP2 = 236, 128, 186


def opens(sk, mod):
    n = OPENS
    c = Clip('phase@2', n, base=life.rest(1))
    chest = path((0, (0, 0, 0)), (30, (0.0, -0.36, 0.18)), (56, (0.0, -0.30, 0.18)), (70, (0.0, -0.32, 0.18)), (WIDE, (0.0, 0.30, -0.08)), (WIDE + 30, (0.0, 0.38, -0.14)), (n, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (30, (17, 4, 3)), (56, (14, -4, -4)), (70, (16, 3, 3)), (WIDE, (-12, 0, 0)), (WIDE + 30, (-16, 4, 3)), (n - 30, (-4, -3, -2)), (n, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (32, (22, 5, 5)), (58, (18, -6, -6)), (74, (20, 6, 7)), (WIDE + 6, (-16, -3, -4)), (WIDE + 40, (-22, 5, 6)), (n - 30, (-4, 8, 4)), (n, (0, 0, 0)))
    part = path((26, 0.0), (48, 0.20), (62, 0.24), (76, 0.26), (WIDE - 20, 0.72), (WIDE + 8, 1.0), (WIDE + 40, 0.96), (n - 14, life.APART), (n, life.APART))
    grip = {'L': 5.02, 'R': 4.72}

    def parts(f, ch):
        change = smooth(WIDE - 6, n - 16, f)
        one, two = life.rest(1), life.rest(2)
        for k in ('chest', 'chest_rot', 'hood_rot', 'belly', 'hem', *(m + s for m in ('wrist', 'aim', 'palm', 'grip', 'fan') for s in 'LR')):
            ch.add(k, change * (two[k] - one[k]))
        ch.add('chest', chest(f))
        ch.add('chest_rot', lean(f))
        ch.add('hood_rot', nod(f))
        ch.add('peak', 0.6 * nod(life.after(f, n, 5)) * [1.0, 0.5, 1.0])
        ch['open'] = part(f)
        ch['morph_shut'] = np.array([1.0 - smooth(24, 44, f)])
        ch['signL'] = np.array([smooth(26, 42, f)])
        for s, late in (('L', 0.0), ('R', 3.0)):
            y = grip[s]
            hold = lambda x, dy, z: (life.sided(s, x, 0.0, 0.0) + [0.0, y + dy, z], life.sided(s, -0.55, 0.52, 0.65), life.sided(s, -0.34, 0.10, -0.93))  # noqa: B023,E731
            led(ch, f - late, s, (3, 0.0, hold(0.60, -1.0, 1.70), 10.0, 4.0), (26, 1.0, hold(0.44, -0.42, 1.52), 20.0, 5.0), (34, 1.0, hold(0.36, -0.40, 1.34), 60.0, 0.0), (50, 1.0, hold(0.74, -0.44, 1.42), 62.0, 0.0),
                (62, 1.0, hold(0.80, -0.50, 1.40), 58.0, 0.0), (76, 1.0, hold(0.84, -0.46, 1.38), 64.0, 0.0),
                (WIDE, 1.0, (life.sided(s, 2.44, y - 0.16, 1.18), life.sided(s, 0.84, 0.34, 0.42), life.sided(s, -0.32, -0.10, 0.94)), 44.0, 2.0),
                (WIDE + 26, 1.0, (life.sided(s, 2.62, y + 0.10, 0.86), life.sided(s, 0.86, 0.46, 0.18), life.sided(s, -0.14, -0.10, 0.98)), 40.0 if s == 'L' else -8.0, 3.0 if s == 'L' else 13.0),
                (n - 22, 0.0, (life.sided(s, 1.86, 3.90, 1.60), life.sided(s, 0.50, 0.0, 0.80), life.sided(s, -0.1, -0.4, 0.8) if s == 'L' else life.sided(s, -0.2, 0.5, 0.8)), 46.0 if s == 'L' else 6.0, 4.0))
        out = smooth(WIDE - 34, WIDE + 42, f)
        ch['stream'] = np.array([out])
        ch.add('stream_up', (26.0 * held(f, WIDE - 26, WIDE + 22, WIDE + 40, n - 8),))
        life.streams(ch, 8.0 * f / n, 9.0 * held(f, WIDE - 10, WIDE + 20, WIDE + 50, n))
        glow = smooth(44, WIDE + 10, f)
        full = held(f, WIDE - 24, WIDE + 10, WIDE + 34, n - 10)
        grown(ch, 'light', (0.10 + 0.90 * glow) * np.array([1.0 + 0.40 * full, 1.0 + 0.06 * full, 1.0 + 0.3 * full]))
        ch.add('light', (0.0, -0.9 * (1.0 - glow) + 0.10 * full, -0.10 * (1.0 - glow) + 0.50 * full))
        life.curtains(ch, f / 30.0, held(f, 40, 60, n - 12, n) * (1.0 + 2.6 * held(f, 78, WIDE - 8, WIDE + 10, WIDE + 60)))
        life.water(ch, f / 15.0, 0.9 * life.envelope(f, n, 14))
        ch.add('face', (0.0, 0.0, 0.05 * held(f, 90, WIDE, WIDE + 30, n - 20)))
        life.folds(ch, f / 27.0, 1.1 * life.envelope(f, n, 14))
        life.ripples(ch, f / 27.0, 0.13 * life.envelope(f, n, 14) + 0.12 * held(f, WIDE - 40, WIDE - 6, WIDE + 10, WIDE + 50))
        life.cowl(ch, f / n, 5, 1.5, life.envelope(f, n, 14))
        life.fingers(ch, f / 40.0, 8.0 * held(f, WIDE + 20, WIDE + 40, n - 14, n), only='R')
        ch.add('flare', (34.0 * held(f, 80, WIDE, WIDE + 24, n - 10),))
        ch.add('bellies', 0.18 * np.cos(rig_.COLUMN) * -held(f, WIDE - 30, WIDE, WIDE + 20, n - 14))
        ch.add('sign_rot', (22.0 * rung(f - WIDE + 10, 44.0, 24.0) * (1.0 - smooth(n - 30, n, f)), 30.0 * rung(f - WIDE + 6, 52.0, 26.0) * (1.0 - smooth(n - 30, n, f)), 0.0))
    c.layer(parts)
    c.mark(swap=SWAP2, snd_drag=8, snd_part=[32, 80], snd_wind=WIDE - 10, snd_lash=WIDE + 4)
    return c


def death(sk, mod):
    c = life.strike('death', 2)
    n = c.frames
    chest = path((0, (0, 0, 0)), (6, (0.0, 0.10, -0.24), 'out'), (18, (0.0, -0.10, -0.12)), (34, (0.0, -0.04, -0.02)), (52, (0.0, -0.02, 0.0)), (n, (0.06, -0.72, 0.16), 'in'))
    lean = path((0, (0, 0, 0)), (6, (-13, 5, 4), 'out'), (20, (6, -3, -4)), (36, (2, 1, 1)), (52, (3, 0, 0)), (n, (13, -4, -7), 'in'))
    nod = path((0, (0, 0, 0)), (6, (-16, 6, 7), 'out'), (22, (13, -4, -5)), (38, (10, 1, 0)), (54, (15, 1, 2)), (n, (42, -7, 15), 'in'))

    def goes(f, ch):
        ch.add('chest', chest(f))
        ch.add('chest_rot', lean(f))
        ch.add('hood_rot', nod(f))
        ch.add('peak', 0.6 * nod(f - 4) * [1.0, 0.5, 1.0])
        sinks = smooth(5, 26, f)
        ch.add('face', (0.0, -0.16 * sinks, -0.56 * sinks))
        ch.add('face_rot', (-16.0 * sinks, 5.0 * sinks, 11.0 * sinks))
        ch['morph_faceaway'] = np.array([smooth(25, 30, f)])
        life.water(ch, f / 11.0, 1.4 * held(f, 0, 10, 26, 40))
        ch['hood_flat'] = np.array([0.80 * smooth(34, n - 4, f)])
        grown(ch, 'dark', 1.0 - 0.60 * smooth(34, n - 4, f))
        for s, late in (('L', 0.0), ('R', 5.0)):  # (they let go, and go back up the sleeves)
            g = f - late
            t = smooth(7, 26, g)
            ch['wrist' + s] = ch.v('wrist' + s) * (1.0 - t) + life.sided(s, 0.92, 2.62, 0.52) * t
            life.faced(ch, s, life.facing(life.sided(s, 0.06, -0.98, 0.10), life.sided(s, -0.90, 0.0, 0.30)), t)
            ch.add('grip' + s, (-30.0 * bump(g, 5, 24) + 6.0 * t,))
            ch['draw' + s] = np.array([1.35 * smooth(17, 40, g)])
            ch.add('lip' + s, (13.0 * rung(g - 20, 26.0, 13.0), 0.0))
        falls = smooth(0.0, 1.0, (f - 12) / 13.0) ** 1.6 if f > 12 else 0.0
        ch.add('sign_at', (0.10 * falls, -2.86 * falls + 0.18 * bump(f, 25, 35), 0.34 * falls))
        ch.add('sign_rot', (-86.0 * smooth(12, 26, f), 40.0 * smooth(10, 25, f), 0.0))
        down = smooth(12, 56, f)
        ch['stream'] = np.array([1.0 - down])
        ch.add('stream_up', (-34.0 * smooth(6, 44, f),))
        ch['open'] = np.array([life.APART * (1.0 - 0.55 * smooth(24, n, f))])
        grown(ch, 'light', max(0.03, 1.0 - smooth(6, 34, f)))
        ch['heap'] = np.array([0.20 * smooth(54, n, f)])
        ch.add('belly', (0.12 * held(f, 24, 40, 50, n - 6),))  # (it stands up by itself, with nobody in it)
        e = life.envelope(f, 2 * n, 8) * (1.0 - 0.7 * held(f, 28, 42, 50, 62))
        life.folds(ch, f / 24.0, 0.9 * e)
        life.ripples(ch, f / 24.0, 0.12 * e)
        life.streams(ch, f / 26.0, 7.0 * e)
        life.curtains(ch, f / 24.0, 2.0 * e)
        life.cowl(ch, f / n, 3, 0.7, e)
        ch.add('flare', (22.0 * rung(f - 3, 34.0, 12.0) * (1.0 - smooth(40, 60, f)),))
    c.layer(goes)
    c.mark(snd_sink=8, snd_stir=6, snd_dry=25)
    return c


def clips(sk, mod):
    return [arrive(sk, mod), face(sk, mod), opens(sk, mod), death(sk, mod)]
