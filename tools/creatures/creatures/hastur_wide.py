"""
Hastur's blows that his cloth does (docs/creature_models/hastur.md, Phase 18c). A wave runs round the mantle from behind his right to behind his left,
and each long strip flicks out in its turn as it passes. The dark in the hood comes out over the whole place, and what is in the hood goes under
it. Carcosa rolls out from under the hem. He lifts both sleeves, and the shadow of the tatters runs round the walls. And he sinks, empty, into his
own hem, and is lifted up full before you. Channels are hastur_solve.py's. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import cos, pi, radians, sin, tau

import numpy as np

import hastur_life as life
import hastur_rig as rig_
from hastur_blows import at
from hastur_life import MOVES, bowed, grown, held, led, path, rung, smooth, strike

HIT = MOVES['hastur_tatters']['hit']
FROM, TO = HIT['window']
STRIPS = (np.degrees(rig_.LONG) + 180.0) % 360.0 - 180.0  # each long strip's way round him (+ to his left)
AHEAD = 13.5  # degrees to either side of its own that a strip keeps with the wave
EMPTY = -4.62  # how far the shoulders come down when there is nobody in it


def wave(f):
    """Where the wave has come to, degrees round him: the game's arc (its + is his right)."""
    a, b = HIT['arc']
    return -(a + (b - a) * (f - FROM) / (TO - FROM))


def flicked(ch, f):
    """Each long strip gathered up, flung out as the wave comes to it, and let fall."""
    fly, tips, bows, whip = np.zeros(life.S), np.zeros((life.S, 3)), np.zeros((life.S, 3)), np.zeros((life.S, 2))
    speed = (wave(TO) - wave(FROM)) / (TO - FROM)
    for k, mine in enumerate(STRIPS):
        t = f - (FROM + (mine - wave(FROM)) / speed)  # (frames since the wave was at it)
        fly[k] = np.interp(t, (-27.0, -9.0, 6.0, 29.0), (0.0, 1.0, 1.0, 0.0))
        if fly[k] <= 0.0:
            continue
        lags = mine + np.clip(speed * t, -AHEAD, AHEAD) * smooth(-10.0, -1.5, t) - 26.0 * held(t, -27.0, -13.0, -12.0, -2.0) + 9.0 * smooth(2.0, 16.0, t)
        r = radians(lags)
        far = 3.10 + 0.6 * (1.0 - smooth(-27.0, -14.0, t)) + (HIT['reach'] + 0.10 - 3.10) * smooth(-11.5, -1.4, t) + 0.45 * smooth(0.6, 4.5, t) - 0.90 * smooth(8.0, 26.0, t)
        high = 0.35 + (HIT['height'] - 0.35) * smooth(-26.0, -14.0, t) + 2.9 * held(t, -25.0, -12.0, -11.0, -1.3) - (HIT['height'] - 0.10) * smooth(1.6, 9.0, t)
        tips[k] = (far * sin(r), high, 0.10 + far * cos(r))
        bows[k] = (0.35 * cos(r), 1.0, -0.35 * sin(r))
        whip[k] = (0.42 * held(t, -12.0, -5.0, 0.0, 14.0), 0.10 * t)
    ch['fly'], ch['tips'], ch['bows'], ch['whip'] = fly, tips.ravel(), bows.ravel(), whip.ravel()


def tatters(stage):
    def make(sk, mod):
        c = strike(at('hastur_tatters', stage), stage)
        n = c.frames
        yaw = path((0, 0.0), (20, -14.0), (FROM - 8, -34.0), (FROM + 2, -30.0), (TO, 34.0, 'cr'), (TO + 8, 38.0, 'out'), (TO + 24, 10.0), (n, 0.0))
        chest = path((0, (0, 0, 0)), (18, (0.03, -0.20, 0.05)), (FROM - 10, (-0.10, 0.28, -0.08)), (FROM + 2, (-0.12, 0.22, 0.02)), (0.5 * (FROM + TO), (0.0, 0.06, 0.12)), (TO, (0.12, 0.10, -0.02)), (TO + 14, (0, 0, 0)))

        def goes(f, ch):
            w = yaw(f)[0]
            tilt = 8.0 * held(f, FROM - 4, FROM + 6, TO - 4, TO + 10)  # (he leans in toward the side the wave is on)
            p = radians(np.clip(wave(f), -150.0, 150.0))
            ch.add('chest', chest(f))
            ch.add('chest_rot', (7.0 * held(f, 0, 16, 24, FROM - 8) - 5.0 * held(f, 24, FROM - 8, FROM, FROM + 8) + tilt * cos(p), w, -tilt * sin(p)))
            ch.add('hood_rot', (9.0 * held(f, 0, 16, 26, FROM - 4) + 0.5 * tilt * cos(p), 0.35 * yaw(f + 6)[0], -0.6 * tilt * sin(p)))
            ch.add('peak', (0.0, 0.0, 0.45 * (w - yaw(life.after(f, n, 7))[0])))
            ch.add('hem_turn', (0.45 * yaw(life.after(f, n, 6))[0],))
            col = np.degrees(rig_.COLUMN)
            here = np.exp(-(((col - np.degrees(p) + 180.0) % 360.0 - 180.0) / 34.0) ** 2) * held(f, FROM - 9, FROM + 1, TO, TO + 10)
            ch.add('bellies', 0.34 * here + 0.12 * held(f, 6, FROM - 12, FROM - 6, FROM + 8))
            feet = ch.v('feet').reshape(-1, 3).copy()
            feet[:, 1] += 0.20 * here
            feet += 0.16 * here[:, None] * np.stack([np.sin(rig_.COLUMN), 0.0 * col, np.cos(rig_.COLUMN)], 1)
            ch['feet'] = feet.ravel()
            flicked(ch, f)
            drawn = held(f, 4, 26, FROM - 14, FROM + 12)  # (they are drawn in along the ground first, and lift)
            ch.add('trail', (-34.0 * drawn + 30.0 * held(f, TO - 6, TO + 10, TO + 16, n - 4),))
            life.ripples(ch, f / 17.0, 0.10 * held(f, 0, 12, n - 14, n) + 0.24 * drawn, 0.8)
            life.folds(ch, f / 19.0, 1.1 * held(f, 0, 12, n - 14, n))
            ch.add('flare', (30.0 * held(f, FROM - 12, FROM + 4, TO, TO + 14),))
            for s, near in (('R', FROM + 3), ('L', TO - 5)):  # (each arm goes out as the wave passes it)
                led(ch, f, s, (2, 0.0, (life.sided(s, 0.50, 3.60, 1.60), life.sided(s, -0.55, 0.45, 0.70), life.sided(s, -0.50, 0.10, -0.86)), 40.0, 0.0),
                    (near - 14, 1.0, (life.sided(s, 0.22, 4.30, 1.46), life.sided(s, -0.70, 0.62, 0.36), life.sided(s, -0.30, 0.0, -0.95)), 52.0, 0.0),
                    (near, 1.0, (life.sided(s, 2.62, 4.50, 1.55), life.sided(s, 0.90, 0.02, 0.44), life.sided(s, 0.44, -0.05, -0.90)), -6.0, 12.0, 'out'),
                    (near + 9, 1.0, (life.sided(s, 2.66, 4.02, 0.92), life.sided(s, 0.92, -0.34, 0.10), life.sided(s, -0.10, -0.85, -0.50)), 4.0, 11.0),
                    (near + 34, 0.0, (life.sided(s, 1.50, 2.90, 1.30), life.sided(s, 0.35, -0.80, 0.45), life.sided(s, -0.85, -0.45, 0.20)), 18.0, 4.0))
                ch.add('lip' + s, (0.0, life.rig_.sign(s) * 30.0 * rung(f - near + 6.0, 30.0, 13.0) * (1.0 - smooth(n - 16, n, f))))
            if stage == 2:
                ch['stream'] = np.array([1.0 - 0.55 * held(f, 6, FROM - 14, TO, TO + 22)])
                ch['signL'] = np.array([1.0 - held(f, 4, 16, TO + 16, n - 6)])
                life.streams(ch, f / 30.0, 5.0 * held(f, 0, 14, n - 14, n))
                life.curtains(ch, f / 20.0, 1.6 * held(f, FROM, FROM + 8, TO, n))
            bowed(ch, held(f, TO + 6, TO + 18, n - 15, n - 1), 1.0, -1.0)
        c.layer(goes)
        c.layer(life.alive(n, stage, 0.7, 0.4 + stage))
        thrown = sorted(FROM + (mine - wave(FROM)) * (TO - FROM) / (wave(TO) - wave(FROM)) for mine in STRIPS)
        c.mark(snd_lash=[int(round(t)) for t in thrown[1::2]], snd_drag=8, snd_wind=FROM - 26)  # (a crack to every other strip: more run into one noise)
        return c
    return make


def mask(sk, mod):
    """The dark in the hood comes out over the whole place, and the pale face goes under it last."""
    c = strike('hastur_mask', 1)
    n = c.frames
    a = MOVES['hastur_mask']['effect']['window'][0]
    chest = path((0, (0, 0, 0)), (16, (0.0, -0.12, 0.10)), (a - 8, (0.0, 0.30, -0.16)), (a + 3, (0.0, 0.18, 0.40), 'out'), (a + 14, (0.0, 0.06, 0.24)), (n, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (16, (8, -5, -4)), (a - 8, (-9, 3, 2)), (a + 3, (12, 0, 0), 'out'), (a + 14, (8, 3, 3)), (n, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (16, (17, 4, 7)), (a - 6, (-14, -3, -4)), (a + 4, (13, 2, 2), 'out'), (a + 15, (16, -4, -5)), (n, (0, 0, 0)))

    def goes(f, ch):
        ch.add('chest', chest(f))
        ch.add('chest_rot', lean(f))
        ch.add('hood_rot', nod(f))
        ch.add('peak', 0.6 * nod(life.after(f, n, 4)) * [1.0, 0.5, 1.0])
        out = smooth(a - 16, a + 2, f) * (1.0 - smooth(a + 10, n - 3, f))
        ch.add('dark', (0.0, -0.04 * out, 0.42 * out))
        ch['scale_dark'] = np.array([1.0 + 0.22 * out, 1.0 + 0.10 * out, 1.0 + 0.10 * out])
        under = smooth(a - 5, a + 2, f) * (1.0 - smooth(a + 12, n - 2, f))
        ch.add('face', (0.0, -0.10 * under, -0.42 * under))
        ch.add('face_rot', (14.0 * under, 0.0, 9.0 * under))
        for s, w in (('L', 1.0), ('R', -1.0)):
            ch.add('cheek' + s, (0.0, 17.0 * w * out, 0.0))
        ch.add('brow', (-12.0 * out, 0.0, 0.0))
        life.water(ch, f / 9.0, 1.5 * held(f, 0, a - 14, a + 8, n))
        for s, late in (('R', 0.0), ('L', 3.0)):  # (both hands to the hood, and the dark let out between them)
            led(ch, f - late, s, (2, 0.0, (life.sided(s, 0.90, 4.40, 1.60), life.sided(s, -0.10, 0.95, 0.10), life.sided(s, -0.90, 0.0, 0.40)), 20.0, 2.0),
                (a - 12, 1.0, (life.sided(s, 0.88, 5.40, 1.42), life.sided(s, -0.16, 0.97, 0.12), life.sided(s, -0.96, -0.10, -0.10)), 30.0, 0.0),
                (a + 2, 1.0, (life.sided(s, 1.46, 5.30, 2.52), life.sided(s, 0.30, 0.72, 0.62), life.sided(s, 0.10, -0.62, 0.78)), -8.0, 13.0, 'out'),
                (a + 12, 1.0, (life.sided(s, 1.72, 4.70, 2.30), life.sided(s, 0.46, 0.40, 0.79), life.sided(s, 0.0, -0.86, 0.50)), 2.0, 10.0),
                (n - 4, 0.0, (life.sided(s, 1.40, 3.30, 1.80), life.sided(s, 0.38, -0.40, 0.80), life.sided(s, -0.20, 0.40, 0.80)), 8.0, 8.0))
        life.folds(ch, f / 20.0, 1.1 * held(f, 0, 12, n - 12, n))
        life.ripples(ch, f / 20.0, 0.12 * held(f, 0, 12, n - 12, n) + 0.14 * held(f, a - 2, a + 6, a + 12, n))
        ch.add('belly', (0.14 * held(f, 4, a - 8, a - 2, a + 10),))
        ch.add('flare', (18.0 * held(f, a - 4, a + 6, a + 12, n - 4),))
    c.layer(goes)
    c.layer(life.alive(n, 1, 0.8, 0.8))
    c.mark(snd_stir=6, snd_wind=a - 2)
    return c


def carcosa(stage):
    """He fills, the hem lifts off the ground all round, and what is under it is pressed out."""
    def make(sk, mod):
        c = strike('hastur_carcosa' + ('@2' if stage == 2 else ''), stage)
        n = c.frames
        a = MOVES['hastur_carcosa']['cloud']['frame']
        chest = path((0, (0, 0, 0)), (12, (0.0, -0.16, 0.04)), (a - 12, (0.02, 0.44, -0.08)), (a - 7, (0.02, 0.46, -0.08)), (a + 5, (0.0, -0.86, 0.12), 'out'), (a + 20, (-0.03, -0.30, 0.10)), (a + 30, (0, 0, 0)))
        lean = path((0, (0, 0, 0)), (12, (6, 3, 2)), (a - 9, (-8, -4, -3)), (a + 5, (10, 2, 2), 'out'), (a + 18, (6, 0, 0)), (a + 30, (0, 0, 0)))
        nod = path((0, (0, 0, 0)), (12, (10, 3, 2)), (a - 7, (-15, -5, -4)), (a + 7, (18, 3, 4), 'out'), (a + 20, (10, 0, 0)), (a + 30, (0, 0, 0)))

        def goes(f, ch):
            ch.add('chest', chest(f))
            ch.add('chest_rot', lean(f))
            ch.add('hood_rot', nod(f))
            ch.add('peak', 0.5 * nod(life.after(f, n, 4)) * [1.0, 0.4, 1.0])
            fill = held(f, 6, a - 10, a - 5, a + 5)
            feet = ch.v('feet').reshape(-1, 3).copy()
            for i, ang in enumerate(rig_.COLUMN):  # (the hem lifts from the front of him back, and goes down the same way)
                late = 5.0 * (0.5 - 0.5 * cos(ang))
                up = held(f - late, a - 22, a - 9, a - 4, a + 9)
                roll = held(f - late, a - 4, a + 8, a + 14, n - 14)
                feet[i] += np.array([sin(ang), 0.0, cos(ang)]) * (0.10 * up + 0.52 * roll + 0.09 * roll * sin(f / 5.0 + 1.7 * i)) + np.array([0.0, 0.36 * up + 0.10 * roll * max(0.0, sin(f / 5.0 + 1.7 * i)), 0.0])
            ch['feet'] = feet.ravel()
            ch.add('belly', (0.30 * fill - 0.06 * held(f, a + 2, a + 10, a + 14, a + 30),))
            for s, late in (('L', 0.0), ('R', 2.5)):  # (palms down: it is pressed out from under him)
                led(ch, f - late, s, (2, 0.0, (life.sided(s, 1.30, 3.10, 1.40), life.sided(s, 0.30, -0.20, 0.93), life.sided(s, 0.0, -0.98, -0.20)), 14.0, 4.0),
                    (a - 9, 1.0, (life.sided(s, 1.86, 4.66, 1.36), life.sided(s, 0.62, 0.36, 0.70), life.sided(s, 0.10, -0.90, 0.40)), 6.0, 8.0),
                    (a + 4, 1.0, (life.sided(s, 1.92, 2.62, 1.62), life.sided(s, 0.56, 0.20, 0.80), life.sided(s, 0.05, -0.97, 0.22)), -10.0, 13.0, 'out'),
                    (a + 16, 1.0, (life.sided(s, 2.10, 2.86, 1.40), life.sided(s, 0.72, 0.10, 0.68), life.sided(s, 0.10, -0.98, 0.10)), 0.0, 10.0),
                    (a + 32, 0.0, (life.sided(s, 1.50, 2.80, 1.50), life.sided(s, 0.40, -0.50, 0.76), life.sided(s, -0.10, 0.10, 0.90)), 12.0, 6.0))
            life.folds(ch, f / 20.0, 1.2 * held(f, 0, 12, n - 14, n))
            life.ripples(ch, f / 20.0, 0.10 * held(f, 0, 12, n - 14, n) + 0.26 * held(f, a - 2, a + 8, a + 18, n - 8))
            ch.add('flare', (20.0 * held(f, a - 20, a - 8, a - 3, a + 6) + 8.0 * rung(f - a, 26.0, 12.0) * (1.0 - smooth(n - 24, n, f)),))
            if stage == 2:
                ch['signL'] = np.array([1.0 - held(f, 4, 15, a + 22, n - 8)])
                ch.add('stream_up', (18.0 * fill - 18.0 * held(f, a - 1, a + 9, a + 16, n - 10),))
                life.curtains(ch, f / 18.0, 2.6 * held(f, a - 8, a + 4, a + 14, n - 6))
            bowed(ch, held(f, a + 15, a + 29, n - 14, n - 1), 0.80, 1.0)
        c.layer(goes)
        c.layer(life.alive(n, stage, 0.7, 1.2 + stage))
        c.mark(snd_drag=10, snd_sink=a - 3)
        return c
    return make


def king(sk, mod):
    """He lifts both sleeves, every tatter on him goes up with them, and the shadow of it runs round the walls."""
    c = strike('hastur_king', 1)
    n = c.frames
    a = MOVES['hastur_king']['marks']['frame']
    chest = path((0, (0, 0, 0)), (12, (0.0, -0.26, 0.10)), (a, (0.0, 0.42, -0.06), 'cr'), (a + 20, (0.0, 0.36, 0.0)), (a + 30, (0, 0, 0)))
    lean = path((0, (0, 0, 0)), (12, (13, -4, -2)), (a, (-10, 3, 2)), (a + 20, (-7, 12, -3)), (a + 30, (0, 0, 0)))
    nod = path((0, (0, 0, 0)), (12, (20, -5, 3)), (a + 2, (-10, -4, 4)), (a + 20, (-4, 16, -7)), (a + 32, (0, 0, 0)))

    def goes(f, ch):
        ch.add('chest', chest(f))
        ch.add('chest_rot', lean(f))
        ch.add('hood_rot', nod(f))
        ch.add('peak', 0.5 * nod(life.after(f, n, 4)) * [1.0, 0.5, 1.0])
        up = held(f, 9, a + 2, a + 18, n - 10)
        ch['stream'] = np.array([0.92 * up])
        ch.add('stream_up', (20.0 * held(f, 14, a + 4, a + 14, a + 34),))
        ch.add('trail', (-20.0 * held(f, 8, a - 4, a, a + 14) + 34.0 * held(f, a, a + 22, a + 26, n - 6),))
        life.streams(ch, f / 28.0, 6.0 * up)
        for s, late in (('R', 0.0), ('L', 3.0)):
            led(ch, f - late, s, (1, 0.0, (life.sided(s, 0.90, 2.90, 1.60), life.sided(s, 0.0, -0.80, 0.60), life.sided(s, -0.30, 0.50, 0.80)), 20.0, 2.0),
                (12, 1.0, (life.sided(s, 0.62, 2.70, 1.56), life.sided(s, -0.10, -0.86, 0.50), life.sided(s, -0.60, 0.40, 0.68)), 30.0, 0.0),
                (a - 9, 1.0, (life.sided(s, 2.46, 4.70, 1.56), life.sided(s, 0.80, 0.22, 0.56), life.sided(s, 0.20, -0.80, 0.56)), 16.0, 4.0, 'cr'),
                (a + 1, 1.0, (life.sided(s, 2.34, 7.06, 0.98), life.sided(s, 0.50, 0.85, 0.14), life.sided(s, 0.10, -0.22, 0.97)), -10.0, 14.0, 'cr'),
                (a + 19, 1.0, (life.sided(s, 2.48, 6.78, 0.86), life.sided(s, 0.62, 0.77, 0.12), life.sided(s, 0.10, -0.22, 0.97)), -4.0, 12.0),
                (a + 36, 0.0, (life.sided(s, 1.90, 3.80, 1.50), life.sided(s, 0.60, -0.10, 0.78), life.sided(s, 0.0, -0.10, 0.98)), 10.0, 7.0))
            ch.add('lip' + s, (12.0 * rung(f - a - late, 30.0, 14.0) * (1.0 - smooth(n - 18, n, f)), 8.0 * up * sin(f / 9.0 + late)))
        life.folds(ch, f / 21.0, 1.2 * held(f, 0, 12, n - 14, n))
        life.ripples(ch, f / 21.0, 0.10 * held(f, 0, 12, n - 14, n))
        ch.add('belly', (0.22 * held(f, 8, a, a + 14, a + 32),))
        ch.add('hem', (0.08 * up,))
        ch.add('flare', (34.0 * held(f, 12, a + 3, a + 18, n - 14),))
        bowed(ch, held(f, a + 24, a + 36, n - 12, n - 1), 0.55, -1.0)
    c.layer(goes)
    c.layer(life.alive(n, 1, 0.7, 1.5))
    c.mark(snd_rise=10, snd_drag=a + 24)
    return c


def emptied(ch, t, spill=1.0):
    """Nobody in it: how far the mantle has come down into its own hem, `t` 0 to 1, the hood last."""
    ch['heap'] = np.array([t])
    ch.add('chest', (0.0, EMPTY * smooth(0.0, 1.0, t) ** 1.15, 0.10 * t))
    ch['hood_flat'] = np.array([max(float(ch.v('hood_flat', (0.0,))[0]), smooth(0.35, 1.0, t))])
    ch.add('hood_rot', (26.0 * smooth(0.25, 0.9, t) - 9.0 * t, 0.0, 9.0 * sin(pi * t)))
    ch['coil'] = np.array([spill * smooth(0.15, 0.95, t)])
    grown(ch, 'dark', 1.0 - 0.72 * float(ch.v('hood_flat', (0.0,))[0]))  # (what is in the hood goes out of it with the air)


def tucked(ch, s, t, up=0.0):
    """A hand gone back into its sleeve, and the sleeve lying on the heap."""
    ch['ride' + s] = np.array([1.0 - t])
    to = life.sided(s, 1.45, 0.55 + up, 0.75 if s == 'L' else 0.95)
    ch['wrist' + s] = ch.v('wrist' + s) * (1.0 - t) + to * t
    life.faced(ch, s, life.facing(life.sided(s, 0.80, -0.16, 0.56), [0.0, -1.0, -0.1]), t)
    ch['draw' + s] = np.array([1.25 * t])


def stride(sk, mod):
    """The mantle sinks, empty, into its own hem; and is lifted up, full, somewhere else."""
    c = strike('hastur_stride', 2)
    n = c.frames
    a = MOVES['hastur_stride']['effect']['window'][0]

    def goes(f, ch):
        gone = path((3, 0.0), (a - 3, 1.0, 'in'), (a + 1, 1.0), (n - 4, 0.0, 'out'))(f)[0]
        ch.add('chest', (0.0, 0.20 * held(f, 0, 6, 8, 16) + 0.16 * held(f, n - 14, n - 8, n - 6, n), 0.0))
        ch.add('chest_rot', (-6.0 * held(f, 0, 6, 8, 16) + 9.0 * held(f, 10, 20, a, a + 8) - 8.0 * held(f, a + 3, n - 11, n - 8, n), 26.0 * held(f, 6, 20, a - 1, a + 1) - 22.0 * held(f, a - 1, a + 1, a + 4, n - 4), 0.0))
        emptied(ch, gone, 0.5)
        ch.add('hem_turn', (22.0 * held(f, 6, 24, a - 1, a + 1) - 18.0 * held(f, a - 1, a + 1, a + 5, n - 2),))
        ch['open'] = np.array([life.APART * (1.0 - smooth(4, 22, f) * (1.0 - smooth(a + 9, n - 1, f)))])
        ch['stream'] = np.array([1.0 - held(f, 5, 21, a + 3, n - 2)])
        ch['morph_shut'] = np.array([held(f, 16, 26, a + 4, a + 12)])
        for s, late in (('L', 0.0), ('R', 2.0)):
            tucked(ch, s, held(f - late, 5, a - 7, a + 1, n - 4), 0.0)
        ch['signL'] = np.array([1.0 - held(f, 3, 12, a + 8, n - 1)])
        life.grown(ch, 'light', max(0.05, 1.0 - 0.95 * held(f, 4, 20, a + 8, n - 2)))
        life.folds(ch, f / 15.0, 1.3 * held(f, 0, 8, n - 8, n) * (1.0 - 0.6 * gone))
        life.ripples(ch, f / 15.0, 0.16 * held(f, 0, 8, n - 8, n))
        ch.add('belly', (0.24 * held(f, a + 4, a + 11, n - 8, n),))
        life.water(ch, f / 10.0, 1.1 * held(f, 0, 8, n - 8, n))
    c.layer(goes)
    c.layer(life.alive(n, 2, 0.5, 2.1))
    c.mark(snd_sink=8, snd_rise=a + 2)
    return c


def clips(sk, mod):
    made = [tatters(0), tatters(1), tatters(2), mask, carcosa(1), carcosa(2), king, stride]
    return [m(sk, mod) for m in made]
