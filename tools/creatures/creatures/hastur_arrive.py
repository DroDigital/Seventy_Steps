"""
Hastur's arrival (docs/CREATURE_MODELS.md §8; docs/creature_models/hastur.md, Phase 18c; its last act 2026-12-23), on the shots, the
whisper and the captions of his scene (data/cutscenesBoss.ts): "You have heard the name. Do not say it again." There is a heap of yellow
cloth on the ground, and it is lifted up from the inside, the hood last of all; and he bends to you, to hear whether you will. Lovecraft
only names him, beside "the Yellow Sign"; what he wears is Robert W. Chambers's ("The King in Yellow", 1895): "the scolloped tatters of
the King", "Where flap the tatters of the King", and the question "Have you found the Yellow Sign?" So when he has straightened up from
you the tatters flap, all down him, and there is no wind; and he takes the clasp from his breast and holds the Sign out to you on his
open palm, and puts it back. Channels are hastur_solve.py's. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin

import numpy as np

import hastur_life as life
import hastur_rig as rig_
from hastur_life import grown, held, led, path, rung, smooth
from hastur_wide import emptied, tucked
from keykit import Clip

COMES, UP, BENDS = 424, 100, 146  # he is up by this frame, and leans to you by this one
TAKES, SHOWS, HIDES = 246, 280, 344  # the clasp taken from his breast; the Sign held out to you; and taken back


def arrive(sk, mod):
    n = COMES
    c = Clip('arrive', n, base=life.rest(0))
    lies = path((1, 0.0), (17, 1.0, 'in'), (26, 1.0), (44, 0.86), (62, 0.52), (UP - 14, 0.10), (UP, 0.0))
    chest = path((UP - 24, (0, 0, 0)), (UP - 4, (0.0, 0.26, -0.10)), (UP + 14, (0.0, 0.20, -0.16)), (BENDS, (0.02, -0.12, 0.66)), (BENDS + 54, (0.04, -0.14, 0.70)), (BENDS + 92, (0.0, 0.22, -0.12)),
                 (SHOWS - 10, (0.05, 0.24, -0.12)), (SHOWS + 3, (0.03, 0.10, 0.30), 'out'), (HIDES, (0.0, 0.04, 0.38)), (HIDES + 18, (0.0, 0.06, -0.02)), (n - 8, (0, 0, 0)))
    lean = path((UP - 24, (0, 0, 0)), (UP, (-7, 3, 2)), (UP + 14, (-6, 4, 3)), (BENDS, (17, -4, -3)), (BENDS + 54, (19, -7, -5)), (BENDS + 92, (-7, 3, 2)),
                (SHOWS - 10, (-6, -11, 3)), (SHOWS + 3, (5, 11, -3), 'out'), (HIDES, (8, 13, -4)), (HIDES + 18, (0, 2, 0)), (n - 8, (0, 0, 0)))
    nod = path((UP - 10, (0, 0, 0)), (UP + 12, (-10, -4, -5)), (BENDS + 3, (12, 6, 6)), (BENDS + 30, (15, -7, -8)), (BENDS + 56, (13, -9, -10)), (BENDS + 96, (-15, 2, 3)),
               (SHOWS - 8, (5, 3, 4)), (SHOWS + 5, (2, -12, -8), 'out'), (HIDES, (5, -16, -10)), (HIDES + 20, (0, 2, 0)), (n - 4, (0, 0, 0)))

    def comes(f, ch):
        t = lies(f)[0]
        ch['hood_flat'] = np.array([held(f, 4, 16, UP - 22, UP + 16)])
        emptied(ch, t)
        ch.add('chest', chest(f))
        ch.add('chest_rot', lean(f))
        ch.add('hood_rot', nod(f) + np.array([22.0, 0.0, 12.0]) * held(f, 30, UP - 20, UP - 12, UP + 14))
        ch.add('peak', 0.6 * nod(life.after(f, n, 5)) * [1.0, 0.5, 1.0] + np.array([-16.0, 0.0, 9.0]) * rung(f - UP - 2, 34.0, 15.0) * (1.0 - smooth(282, 332, f)))
        for s, w, late in (('L', 1.0, 0.0), ('R', -1.0, 7.0)):
            g = f - late
            away = held(g, 2, 14, 62, UP + 2)
            tucked(ch, s, away)
            ch.add('cheek' + s, (0.0, 12.0 * w * held(f, BENDS - 18, BENDS + 4, BENDS + 52, BENDS + 84), 0.0))
        led(ch, f, 'L', (UP + 8, 0.0, ((0.98, 2.72, 1.30), (0.10, -0.90, 0.42), (-0.72, 0.20, 0.66)), 16.0, 4.0), (BENDS + 6, 1.0, ((0.92, 4.10, 2.40), (0.10, 0.62, 0.78), (0.04, -0.78, 0.62)), -4.0, 8.0),
            (BENDS + 54, 1.0, ((0.88, 4.24, 2.56), (0.06, 0.72, 0.69), (0.02, -0.68, 0.73)), 0.0, 10.0), (BENDS + 88, 1.0, ((1.92, 3.96, 1.30), (0.72, -0.10, 0.68), (0.0, -0.60, 0.80)), 4.0, 9.0), (312, 0.0, ((1.20, 2.90, 1.30), (0.20, -0.80, 0.50), (-0.60, 0.20, 0.70)), 14.0, 4.0))
        fills = held(f, UP - 40, UP - 6, UP + 6, UP + 40)
        ch.add('belly', (0.20 * fills,))
        calm = life.envelope(f, n, 14)
        life.folds(ch, f / 40.0, (0.9 - 0.5 * t) * calm)
        flaps = held(f, BENDS + 70, BENDS + 104, HIDES + 6, n - 16)  # the tatters
        life.ripples(ch, f / 40.0 + 1.6 * smooth(BENDS + 60, n - 20, f), (0.10 + 0.16 * fills + 0.22 * flaps) * calm)
        shown(ch, f, n)
        life.water(ch, f / 24.0, (0.6 + 0.9 * held(f, BENDS - 20, BENDS, BENDS + 50, BENDS + 80)) * calm)
        life.cowl(ch, f / n, 5, 0.8, calm)
        life.fingers(ch, f / 52.0, 9.0 * calm * smooth(UP, UP + 30, f))
        life.lips(ch, f / n, 5, 1.1, calm)
        word = held(f, BENDS - 8, BENDS + 8, BENDS + 48, BENDS + 66) * max(0.0, sin((f - BENDS) / 5.5)) ** 1.5
        ch.add('dark', (0.0, 0.0, 0.12 * word))
        ch.add('flare', (24.0 * held(f, 40, UP - 6, UP + 2, UP + 44) + 12.0 * flaps,))
        ch.add('feet', np.stack([0.0 * rig_.COLUMN, 0.10 * np.maximum(0.0, np.sin(f / 9.0 - 1.1 * np.arange(12))) * held(f, 28, 50, UP - 10, UP + 14), 0.0 * rig_.COLUMN], 1).ravel())
    c.layer(comes)
    c.mark(snd_rise=[28, 66], snd_wind=UP - 4, snd_stir=BENDS - 12, snd_drag=[BENDS + 60, HIDES + 20])
    return c


def shown(ch, f, n):
    """The Sign, held out on his right palm as in his blow of it (hastur_blows.shown)."""
    ch['signR'] = np.array([held(f, TAKES, TAKES + 7, HIDES + 12, HIDES + 21)])
    out = held(f, SHOWS - 9, SHOWS + 1, HIDES, HIDES + 9)
    grown(ch, 'sign', 1.0 + 0.75 * out + 0.07 * out * sin(f / 2.3))
    ch.add('sign_rot', (0.0, 0.0, 9.0 * out * sin(f / 9.0)))
    breast = ((0.10, 4.58, 1.62), (0.62, 0.74, 0.10), (0.30, 0.10, -0.95))
    led(ch, f, 'R', (TAKES - 26, 0.0, breast, 26.0, 2.0), (TAKES - 1, 1.0, breast, 22.0, 4.0), (TAKES + 5, 1.0, breast, 48.0, 0.0),
        (SHOWS - 8, 1.0, ((-0.46, 4.86, 1.46), (-0.10, 0.97, 0.10), (0.10, -0.05, 1.0)), 20.0, 2.0),
        (SHOWS + 1, 1.0, ((-0.46, 4.70, 3.00), (-0.04, 0.96, 0.24), (0.03, -0.24, 0.97)), -14.0, 9.0, 'out'),
        (HIDES, 1.0, ((-0.40, 4.64, 3.12), (-0.02, 0.95, 0.28), (0.03, -0.28, 0.96)), -17.0, 11.0), (HIDES + 13, 1.0, breast, 40.0, 0.0), (HIDES + 18, 1.0, breast, 16.0, 4.0),
        (n - 14, 0.0, breast, 18.0, 4.0))
