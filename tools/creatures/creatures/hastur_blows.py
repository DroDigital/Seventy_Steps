"""
Hastur's blows that come from the hood, the breast and the hands (docs/creature_models/hastur.md, Phase 18c): his name, which the hood leans out over
you to say; the Sign, lifted from his breast and held out on his palm; the light over Hali, which both hands draw round with the palms ahead
of it; and the star out of the open mantle. None of them has a mark on the ground, so each is told by the body: he fills and draws back before
it, and after it he bows and stays bowed. Channels are hastur_solve.py's. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

import hastur_life as life
from hastur_life import MOVES, bowed, bump, grown, held, led, path, rung, smooth, strike


def at(name, stage):
    return name + (f'@{stage}' if stage else '')


def said(stage):
    """His name: he fills and draws back, and the hood leans out over you with the dark in it running."""
    def make(sk, mod):
        c = strike(at('hastur_name', stage), stage)
        n = c.frames
        a, b = MOVES['hastur_name']['sanity']['window']
        chest = path((0, (0, 0, 0)), (14, (-0.04, 0.24, -0.26)), (a - 4, (-0.05, 0.32, -0.40)), (a + 7, (0.04, -0.10, 0.72), 'out'), (b, (0.05, -0.22, 0.86)), (b + 12, (0, 0, 0)))
        lean = path((0, (0, 0, 0)), (14, (-9, 4, 3)), (a - 4, (-13, 6, 4)), (a + 7, (17, -3, -2), 'out'), (b, (20, -5, -4)), (b + 12, (0, 0, 0)))
        nod = path((0, (0, 0, 0)), (16, (-14, -3, -4)), (a - 2, (-19, -5, -6)), (a + 9, (9, 3, 3), 'out'), (b, (13, 5, 5)), (b + 14, (0, 0, 0)))
        out = path((0, (0, 0, 0)), (a - 2, (0, 0.04, -0.06)), (a + 9, (0, 0.0, 0.36), 'out'), (b, (0, -0.02, 0.40)), (b + 13, (0, 0, 0)))

        def goes(f, ch):
            ch.add('chest', chest(f))
            ch.add('chest_rot', lean(f))
            ch.add('hood_rot', nod(f))
            ch.add('hood', out(f))
            ch.add('peak', 0.6 * nod(life.after(f, n, 4)) * [1.0, 0.5, 1.0])
            ch.add('nape', -0.5 * nod(life.after(f, n, 2)) * [1.0, 0.0, 0.0])
            said_ = held(f, a - 3, a + 5, b - 2, b + 9)
            beat = said_ * max(0.0, sin((f - a) / 3.1)) ** 1.5
            ch.add('brow', (-6.0 * said_ - 5.0 * beat, 0.0, 0.0))
            for s, w in (('L', 1.0), ('R', -1.0)):
                ch.add('cheek' + s, (0.0, w * (9.0 * said_ + 7.0 * beat), 0.0))
            ch.add('dark', (0.0, 0.02 * beat, 0.10 * said_ + 0.10 * beat - 0.06 * held(f, 4, 18, a - 4, a + 3)))
            life.water(ch, f / 11.0, 1.3 * held(f, 0, 10, b, b + 14))
            life.folds(ch, f / 22.0, held(f, 0, 12, b + 10, n))
            life.ripples(ch, f / 22.0, 0.12 * held(f, 0, 14, b + 12, n) + 0.22 * held(f, a - 1, a + 6, b, b + 16))
            ch.add('belly', (0.16 * held(f, 0, a - 6, a - 2, a + 8) - 0.05 * said_,))
            ch.add('bellies', 0.20 * np.cos(np.radians(15.0 + 30.0 * np.arange(12))) * -held(f, a - 2, a + 6, b, b + 12))  # (blown back from the front of him)
            ch.add('flare', (14.0 * held(f, 6, a - 4, a, a + 8) + 20.0 * held(f, a, a + 7, b, b + 14),))
            led(ch, f, 'L', (4, 0.0, ((1.00, 4.30, 1.10), (0.10, 0.95, 0.20), (0.0, -0.1, 1.0)), 24.0, 0.0), (a - 6, 1.0, ((0.95, 4.72, 0.98), (0.05, 0.98, 0.10), (0.1, -0.1, 1.0)), 20.0, 2.0),
                (a + 6, 1.0, ((1.06, 4.62, 2.74), (0.16, 0.90, 0.42), (0.0, -0.42, 0.91)), -8.0, 12.0, 'out'), (b, 1.0, ((1.12, 4.56, 2.84), (0.22, 0.88, 0.42), (-0.05, -0.42, 0.91)), -10.0, 13.0),
                (b + 16, 0.0, ((1.10, 3.30, 1.90), (0.20, 0.10, 0.97), (0.0, -0.95, 0.20)), 18.0, 4.0))
            led(ch, f, 'R', (6, 0.0, ((-0.90, 3.40, 1.30), (-0.20, -0.60, 0.75), (0.45, 0.60, 0.60)), 20.0, 3.0), (a - 3, 1.0, ((-1.22, 3.90, 0.90), (-0.35, -0.55, 0.72), (0.30, 0.65, 0.70)), 30.0, 0.0),
                (a + 11, 1.0, ((-1.62, 3.20, 0.72), (-0.62, -0.62, 0.30), (-0.10, -0.30, 0.95)), 4.0, 9.0), (b + 4, 1.0, ((-1.60, 3.10, 0.80), (-0.60, -0.66, 0.30), (-0.10, -0.30, 0.95)), 8.0, 8.0),
                (b + 22, 0.0, ((-1.10, 2.90, 1.40), (-0.30, -0.70, 0.60), (0.30, 0.50, 0.80)), 16.0, 4.0))
            if stage == 2:
                ch.add('stream_up', (-16.0 * held(f, 4, a - 6, a - 2, a + 8) + 20.0 * held(f, a, a + 8, b, b + 16),))
                life.streams(ch, f / 26.0, 7.0 * held(f, a, a + 8, b, n))
                ch.add('sign_rot', (26.0 * rung(f - a, 26.0, 12.0) * (1.0 - smooth(b, n, f)), 18.0 * rung(f - a - 3, 30.0, 12.0) * (1.0 - smooth(b, n, f)), 0.0))
            bowed(ch, held(f, b + 1, b + 14, n - 20, n - 1), 1.0, 1.0)
        c.layer(goes)
        c.layer(life.alive(n, stage, 0.8, 0.2 + stage))
        c.mark(snd_wind=6, snd_drag=b + 4)
        return c
    return make




def shown(stage):
    """The Sign: taken from his breast (or, once it hangs from his left hand, from that), and held out to you on his open palm."""
    def make(sk, mod):
        c = strike(at('hastur_sign', stage), stage)
        n = c.frames
        a, b = MOVES['hastur_sign']['effect']['window']
        chest = path((0, (0, 0, 0)), (14, (0.03, 0.10, -0.16)), (a - 8, (0.05, 0.16, -0.10)), (a + 3, (0.03, 0.02, 0.34), 'out'), (b, (0.0, -0.04, 0.44)), (b + 14, (0, 0, 0)))
        lean = path((0, (0, 0, 0)), (14, (7, -9, 2)), (a - 8, (-6, -12, 3)), (a + 3, (6, 13, -3), 'out'), (b, (9, 15, -4)), (b + 14, (0, 0, 0)))
        nod = path((0, (0, 0, 0)), (12, (16, 5, 3)), (a - 8, (6, 3, 4)), (a + 5, (2, -13, -8), 'out'), (b, (5, -17, -10)), (b + 16, (0, 0, 0)))

        def goes(f, ch):
            ch.add('chest', chest(f))
            ch.add('chest_rot', lean(f))
            ch.add('hood_rot', nod(f))
            ch.add('peak', 0.5 * nod(life.after(f, n, 4)) * [1.0, 0.4, 1.0])
            on = held(f, 13, 20, b + 12, b + 21)
            ch['signR'] = np.array([on])
            shows = held(f, a - 8, a + 2, b, b + 9)
            grown(ch, 'sign', 1.0 + 0.75 * shows + 0.07 * shows * sin(f / 2.3))
            ch.add('sign_rot', (0.0, 0.0, 9.0 * shows * sin(f / 9.0)))
            before = ((0.10, 4.58, 1.62), (0.62, 0.74, 0.10), (0.30, 0.10, -0.95)) if stage < 2 else ((0.26, 3.46, 2.26), (0.80, 0.06, 0.58), (0.06, 0.98, -0.14))
            led(ch, f, 'R', (0, 0.0, before, 26.0, 2.0), (12, 1.0, before, 22.0, 4.0), (18, 1.0, before, 48.0, 0.0),
                (a - 7, 1.0, ((-0.46, 4.86, 1.46), (-0.10, 0.97, 0.10), (0.10, -0.05, 1.0)), 20.0, 2.0), (a + 2, 1.0, ((-0.46, 4.58, 3.06), (-0.04, 0.96, 0.24), (0.03, -0.24, 0.97)), -14.0, 9.0, 'out'),
                (b, 1.0, ((-0.40, 4.52, 3.20), (-0.02, 0.95, 0.28), (0.03, -0.28, 0.96)), -17.0, 11.0), (b + 13, 1.0, before, 40.0, 0.0), (b + 18, 1.0, before, 16.0, 4.0), (n - 2, 0.0, before, 18.0, 4.0))
            if stage < 2:
                led(ch, f, 'L', (4, 0.0, ((1.10, 3.10, 1.00), (0.35, -0.70, 0.60), (-0.10, 0.60, 0.80)), 14.0, 4.0), (a, 1.0, ((1.62, 3.30, 0.90), (0.62, -0.55, 0.52), (0.05, -0.55, 0.83)), 4.0, 9.0),
                    (b, 1.0, ((1.66, 3.16, 0.98), (0.60, -0.58, 0.52), (0.05, -0.55, 0.83)), 8.0, 8.0), (b + 20, 0.0, ((1.20, 2.90, 1.20), (0.30, -0.80, 0.50), (-0.30, 0.40, 0.86)), 16.0, 4.0))
            else:
                ch['signL'] = np.array([1.0 - held(f, 12, 19, b + 13, b + 22)])
                near = ((0.66, 4.22, 2.30), (-0.30, -0.20, 0.93), (-0.10, -0.95, -0.25))
                led(ch, f, 'L', (0, 0.0, near, 44.0, 2.0), (12, 1.0, near, 40.0, 2.0), (a, 1.0, ((1.92, 3.60, 1.10), (0.70, -0.45, 0.52), (0.10, -0.60, 0.79)), 4.0, 10.0),
                    (b, 1.0, ((1.98, 3.44, 1.16), (0.68, -0.48, 0.52), (0.10, -0.60, 0.79)), 8.0, 9.0), (b + 15, 1.0, near, 20.0, 5.0), (b + 21, 1.0, near, 44.0, 2.0), (n - 1, 0.0, near, 46.0, 2.0))
                ch.add('stream_up', (12.0 * shows - 8.0 * held(f, 4, 14, 22, a),))
            life.folds(ch, f / 26.0, 0.9 * held(f, 0, 12, n - 14, n))
            life.ripples(ch, f / 26.0, 0.08 * held(f, 0, 12, n - 14, n) + 0.10 * shows)
            ch.add('belly', (0.10 * held(f, 0, a - 8, a - 2, a + 8),))
            ch.add('flare', (12.0 * shows,))
            bowed(ch, held(f, b + 16, b + 27, n - 13, n - 1), 0.72, -1.0)
        c.layer(goes)
        c.layer(life.alive(n, stage, 0.8, 0.6 + stage))
        c.mark(snd_drag=[10, b + 12])
        return c
    return make


def drawn(stage):
    """The light over Hali: gathered in at the breast, carried to his right, and drawn right round to his left with both palms ahead of it."""
    def make(sk, mod):
        c = strike(at('hastur_hali', stage), stage)
        n = c.frames
        a, b = MOVES['hastur_hali']['sweep']['window']
        way = path((14, 10.0), (a - 6, -96.0), (a, -90.0), (b, 90.0, 'linear'), (b + 9, 112.0, 'out'), (b + 22, 96.0))  # (degrees round him, + to his left: where the light is)
        yaw = path((0, 0.0), (18, 12.0), (a - 5, -46.0), (a + 4, -44.0), (b + 5, 48.0, 'cr'), (b + 20, 22.0), (n, 0.0))
        chest = path((0, (0, 0, 0)), (16, (0.0, -0.14, 0.12)), (a - 5, (-0.14, 0.22, -0.10)), (0.5 * (a + b), (0.0, 0.10, 0.16)), (b + 4, (0.14, 0.12, -0.02)), (b + 18, (0, 0, 0)))

        def hand(f, s):
            p = radians(way(f)[0] + (5.0 if s == 'L' else -7.0))
            r, y = (2.02, 4.36) if s == 'L' else (2.06, 3.62)
            out, ahead = np.array([sin(p), 0.0, cos(p)]), np.array([cos(p), 0.0, -sin(p)])
            wrist = np.array([0.0, y + 0.10 * sin(f / 7.0 + (s == 'L')), 0.30]) + r * out
            return wrist, 0.72 * out + np.array([0.0, 0.62 if s == 'L' else -0.42, 0.0]) + 0.10 * ahead, ahead + 0.12 * out

        def goes(f, ch):
            w = yaw(f)[0]
            ch.add('chest', chest(f))
            ch.add('chest_rot', (5.0 * held(f, 2, 14, 22, a - 6) - 5.0 * held(f, 20, a - 5, a + 4, a + 16) + 6.0 * held(f, a, a + 14, b - 4, b + 8), w, -0.10 * w))
            ch.add('hood_rot', (10.0 * held(f, 2, 14, 24, a - 4), 0.45 * yaw(f + 5)[0], 0.10 * w))
            ch.add('peak', (0.0, -0.20 * (w - yaw(life.after(f, n, 6))[0]), 0.30 * (w - yaw(life.after(f, n, 6))[0])))
            ch.add('hem_turn', (0.40 * yaw(life.after(f, n, 7))[0],))
            ch.add('trail', (0.55 * yaw(life.after(f, n, 13))[0],))
            turning = held(f, a, a + 8, b, b + 14)
            for s, late in (('L', 0.0), ('R', 2.0)):
                t = held(f - late, 2, 15, b + 6, b + 24)
                wrist, aim, palm = hand(f, s)
                gather = 1.0 - smooth(14, a - 12, f)
                mine = life.sided(s, 0.46, 0.0, 0.0) + np.array([0.0, 4.35, 1.72])
                wrist = wrist * (1.0 - gather) + mine * gather
                aim = aim * (1.0 - gather) + life.sided(s, -0.36, 0.64, 0.64) * gather
                palm = palm * (1.0 - gather) + life.sided(s, -0.85, -0.10, 0.45) * gather
                ch['wrist' + s] = ch.v('wrist' + s) * (1.0 - t) + wrist * t
                life.faced(ch, s, life.facing(aim, palm), t)
                ch['ride' + s] = np.array([1.0 - t])
                ch['grip' + s] = ch.v('grip' + s) * (1.0 - t) + t * (30.0 * held(f, 4, 16, 24, a - 6) - 8.0 * turning)
                ch['fan' + s] = ch.v('fan' + s) * (1.0 - t) + t * (2.0 + 9.0 * turning)
                ch['elbow' + s] = ch.v('elbow' + s) + t * np.array([0.0, -0.5, 0.0])
                ch.add('lip' + s, (0.0, -16.0 * turning * (1.0 if s == 'L' else 0.8)))
            life.folds(ch, f / 24.0, held(f, 0, 12, n - 16, n))
            life.ripples(ch, f / 24.0, 0.10 * held(f, 0, 12, n - 16, n) + 0.12 * turning)
            ch.add('belly', (0.12 * held(f, 6, a - 8, a, a + 14),))
            ch.add('flare', (22.0 * turning,))
            if stage == 2:
                ch.add('stream_up', (-10.0 * held(f, 6, 20, a - 6, a + 6) + 14.0 * turning,))
                life.streams(ch, f / 30.0, 6.0 * turning)
                ch['signL'] = np.array([1.0 - held(f, 4, 14, b + 14, b + 26)])  # (both hands are wanted: the clasp goes back to the breast meanwhile)
            else:
                grown(ch, 'sign', 1.0)
            bowed(ch, held(f, b + 10, b + 23, n - 17, n - 1), 0.95, 1.0)
        c.layer(goes)
        c.layer(life.alive(n, stage, 0.8, 0.9 + stage))
        c.mark(snd_wind=a - 14, snd_drag=[8, b + 10])
        return c
    return make


def star(sk, mod):
    """Aldebaran: the mantle drawn shut over it, then parted from the breast as far as it goes, and the light comes straight out."""
    c = strike('hastur_star', 2)
    n = c.frames
    a = MOVES['hastur_star']['shot']['frame']
    chest = path((0, (0, 0, 0)), (18, (0.0, -0.34, 0.16)), (26, (0.0, -0.38, 0.18)), (a - 6, (0.0, 0.34, 0.06)), (a, (0.0, 0.36, 0.10)), (a + 5, (0.0, 0.20, -0.42), 'out'), (a + 20, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (18, (15, -5, 3)), (26, (17, -6, 4)), (a - 6, (-11, 2, -1)), (a, (-9, 1, 0)), (a + 5, (-20, 0, 0), 'out'), (a + 20, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (18, (18, 4, -4)), (27, (19, 5, -5)), (a - 4, (-20, -3, 3)), (a, (-22, -2, 3)), (a + 6, (-30, 0, 0), 'out'), (a + 22, (0, 0, 0)))
    wide = path((0, 0.0), (18, 0.18 - life.APART), (26, 0.12 - life.APART), (a - 8, 0.98 - life.APART), (a + 12, 1.0 - life.APART), (n - 16, 0.70 - life.APART), (n, 0.0))

    def goes(f, ch):
        ch.add('chest', chest(f))
        ch.add('chest_rot', lean(f))
        ch.add('hood_rot', nod(f))
        ch.add('peak', 0.6 * nod(life.after(f, n, 4)) * [1.0, 0.4, 1.0])
        ch.add('open', wide(f))
        full = smooth(26, a - 2, f) * (1.0 - smooth(a + 3, a + 18, f))
        grown(ch, 'light', np.array([1.0 + 0.40 * full, 1.0 + 0.06 * full, 1.0 + 0.3 * full]) * (1.0 - 0.75 * held(f, 0, 16, 26, 36)) * (1.0 - 0.5 * held(f, a + 4, a + 14, a + 24, n - 2)))
        ch.add('light', (0.0, 0.10 * full, 0.55 * full))
        near = lambda s, y, z: (life.sided(s, 0.60, 0.0, 0.0) + [0.0, y, z], life.sided(s, -0.14, 0.62, 0.77), life.sided(s, -0.30, 0.10, -0.95))  # noqa: E731  (the cloth of either side in his fingers)
        for s, y, late in (('L', 4.28, 0), ('R', 4.02, 2)):
            led(ch, f - late, s, (0, 0.0, near(s, y, 1.60), 30.0, 0.0), (17, 1.0, near(s, y, 1.48), 52.0, 0.0), (26, 1.0, near(s, y, 1.42), 58.0, 0.0),
                (a - 7, 1.0, (life.sided(s, 2.36, y + 0.42, 1.24), life.sided(s, 0.86, 0.34, 0.38), life.sided(s, -0.30, -0.10, 0.95)), 40.0, 2.0),
                (a, 1.0, (life.sided(s, 2.48, y + 0.52, 1.12), life.sided(s, 0.88, 0.38, 0.28), life.sided(s, -0.22, -0.10, 0.97)), 18.0, 7.0),
                (a + 6, 1.0, (life.sided(s, 2.56, y + 0.92, 0.62), life.sided(s, 0.80, 0.60, -0.02), life.sided(s, 0.02, 0.05, 1.0)), -12.0, 14.0, 'out'),
                (a + 24, 0.0, (life.sided(s, 1.90, 3.40, 1.30), life.sided(s, 0.60, -0.50, 0.60), life.sided(s, 0.0, 0.40, 0.90)), 20.0, 4.0))
            ch.add('lip' + s, (22.0 * rung(f - a - late, 28.0, 12.0) * (1.0 - smooth(n - 20, n, f)), 0.0))
        ch['signL'] = np.array([1.0 - held(f, 4, 15, a + 14, a + 28)])
        quiet = 1.0 - smooth(n - 24, n, f)
        ch.add('stream_up', (-26.0 * held(f, 2, 18, 27, a - 4) + 24.0 * rung(f - a, 34.0, 15.0) * quiet + 8.0 * full,))
        life.streams(ch, f / 25.0, 10.0 * held(f, 26, a, a + 14, n))
        life.curtains(ch, f / 18.0, 1.0 * held(f, 24, a - 6, a - 1, a + 2) + 4.5 * held(f, a, a + 5, a + 12, n - 6))
        life.folds(ch, f / 22.0, held(f, 0, 12, n - 14, n))
        life.ripples(ch, f / 22.0, 0.12 * held(f, 0, 12, n - 14, n))
        ch.add('bellies', 0.24 * np.cos(np.radians(15.0 + 30.0 * np.arange(12))) * -rung(f - a, 30.0, 12.0) * quiet)
        ch.add('flare', (16.0 * full + 26.0 * rung(f - a, 34.0, 13.0) * quiet,))
        life.water(ch, f / 12.0, 1.1 * held(f, 0, 14, a + 10, n))
        ch.add('nape', (8.0 * bump(f, a, a + 14), 0.0, 0.0))
        bowed(ch, held(f, a + 10, a + 24, n - 15, n - 1), 0.85, -1.0)
    c.layer(goes)
    c.layer(life.alive(n, 2, 0.7, 1.7))
    c.mark(snd_drag=6, snd_part=26, snd_wind=a - 4)
    return c


def clips(sk, mod):
    made = [said(0), said(2), shown(0), shown(1), shown(2), drawn(0), drawn(2), star]
    return [m(sk, mod) for m in made]
