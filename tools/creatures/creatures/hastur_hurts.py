"""
Hastur struck, staggered, and brought down (docs/creature_models/hastur.md, Phase 18c). A blow goes into the mantle as into a sheet on a line: the cloth is
driven in where it lands, out on the other side, and swings back; the hood is flung after it and the tatters jump the whole of their length.
Staggered he comes down in his own folds, for a moment nobody is holding him up, and then he is. Channels are hastur_solve.py's. Invented to
fit, and listed on the sheet.
"""

from __future__ import annotations

from math import cos

import numpy as np

import hastur_life as life
import hastur_rig as rig_
from hastur_life import held, path, rung, smooth, strike
from keykit import Clip

FROM = {  # where the blow comes from: the way round him it lands, how he is driven, how he is turned
    'front': (0.0, (0.03, 0.02, -0.34), (-13.0, 4.0, 3.0)), 'back': (180.0, (-0.03, 0.02, 0.32), (15.0, -5.0, -3.0)),
    'left': (90.0, (-0.30, 0.02, 0.03), (2.0, -11.0, 13.0)), 'right': (-90.0, (0.30, 0.02, 0.03), (2.0, 11.0, -13.0)),
}
HURT = 30


def driven(ch, side, deep, hits):
    """The mantle driven in at one side, `deep` metres, and blown out at the other."""
    a = np.degrees(rig_.COLUMN) - side
    near = 0.5 + 0.5 * np.cos(np.radians(a))
    ch.add('bellies', hits * deep * (-1.5 * near ** 3 + 0.55 * (1.0 - near) ** 2))
    feet = ch.v('feet').reshape(-1, 3).copy()
    away = -np.array([np.sin(np.radians(side)), 0.0, np.cos(np.radians(side))])
    feet += away * (0.28 * hits * deep * near)[:, None]
    ch['feet'] = feet.ravel()


def _hurt(side, stage, seed):
    deg, moved, turned = FROM[side]

    def make(sk, mod):
        c = Clip(f'hurt_{side}' + (f'@{stage}' if stage else ''), HURT, base=life.rest(stage))

        def goes(f, ch):
            share = 1.0 - smooth(HURT - 10, HURT, f)
            ch.add('chest', rung(f, 26.0, 8.0) * share * np.asarray(moved))
            for name, k, lag, beat in (('chest_rot', 1.0, 0.0, 26.0), ('hood_rot', 1.15, 2.5, 25.0), ('peak', 1.3, 4.5, 21.0), ('nape', 0.6, 3.5, 21.0), ('brow', 0.5, 4.0, 19.0)):
                ch.add(name, k * rung(f - lag, beat, 8.0) * share * np.asarray(turned))
            driven(ch, deg, 0.34, rung(f, 22.0, 7.5) * share)
            ch.add('hem', (0.05 * rung(f - 3.0, 22.0, 8.0) * share,))
            life.folds(ch, f / 15.0, 0.9 * held(f, 0, 4, 18, HURT))
            life.ripples(ch, f / 15.0, 0.20 * held(f, 0, 5, 16, HURT), 0.9)
            life.water(ch, f / 9.0, 1.3 * held(f, 0, 4, 16, HURT))
            ch.add('flare', (16.0 * rung(f - 2.0, 24.0, 8.0) * share,))
            for i, s in enumerate('LR'):
                e = rung(f - 1.0 - 1.5 * i, 25.0, 8.0) * share
                ch.add('wrist' + s, e * np.array([0.8 * moved[0], 0.24, 0.8 * moved[2] + 0.06]))
                ch.add('aim' + s, e * life.sided(s, 0.25, 0.30, 0.0))
                ch.add('fing' + s, (26.0 * held(f - i, 0, 4, 11, 26)) * np.array([1.0, 0.6, 0.8, 1.0, 1.2]))
                ch.add('lip' + s, (18.0 * rung(f - 3.0 - i, 22.0, 8.0) * share, 10.0 * np.sign(moved[0] or 1.0) * rung(f - 4.0, 22.0, 8.0) * share))
            if stage == 2:
                ch.add('stream_up', (-22.0 * rung(f - 1.0, 26.0, 9.0) * share,))
                life.streams(ch, f / HURT, 14.0 * held(f, 0, 6, 16, HURT))
                life.curtains(ch, f / 15.0, 3.0 * held(f, 0, 5, 16, HURT))
                ch.add('sign_rot', (30.0 * rung(f - 2.0, 20.0, 9.0) * share, 40.0 * rung(f - 3.0, 24.0, 9.0) * share, 0.0))
        c.layer(goes)
        return c
    return make


def _stagger(stage):
    def make(sk, mod):
        c = strike('stagger' + (f'@{stage}' if stage else ''), stage)
        n = c.frames
        side = -1.0 if stage == 1 else 1.0
        down = path((0, (0, 0, 0)), (4, (0.05 * side, 0.05, -0.20), 'out'), (13, (0.14 * side, -1.45, -0.16)), (18, (0.10 * side, -1.62, -0.06)), (27, (-0.04 * side, -0.30, 0.06)), (n, (0, 0, 0)))
        lean = path((0, (0, 0, 0)), (5, (-14, 5 * side, 6 * side), 'out'), (13, (12, 9 * side, 12 * side)), (19, (17, 4 * side, 8 * side)), (27, (3, -4 * side, -5 * side)), (n - 3, (0, 0, 0)))
        nod = path((0, (0, 0, 0)), (6, (-18, 5 * side, 8 * side), 'out'), (14, (26, -8 * side, 14 * side)), (20, (30, -6 * side, 9 * side)), (28, (-5, 4 * side, -4 * side)), (n, (0, 0, 0)))

        def goes(f, ch):
            ch.add('chest', down(f))
            ch.add('chest_rot', lean(f))
            ch.add('hood_rot', nod(life.after(f, n, 1.0)))
            ch.add('peak', 0.7 * nod(life.after(f, n, 3.0)) * [1.0, 0.4, 1.0])
            ch.add('nape', -0.5 * nod(life.after(f, n, 2.0)) * [1.0, 0.0, 0.4])
            low = held(f, 4, 14, 19, 30)
            driven(ch, 0.0, 0.30, rung(f, 22.0, 8.0) * (1.0 - smooth(20, 30, f)))
            ch.add('hem', (0.20 * low,))
            ch.add('hood_flat', (0.45 * held(f, 6, 14, 18, 28),))
            life.folds(ch, f / 17.0, held(f, 0, 5, 24, n))
            life.ripples(ch, f / 17.0, 0.18 * held(f, 0, 6, 22, n), 0.9)
            life.water(ch, f / 10.0, 1.2 * held(f, 0, 5, 22, n))
            ch.add('flare', (24.0 * held(f, 5, 13, 16, 27),))
            for i, s in enumerate('LR'):
                g = f - 1.5 * i
                e = held(g, 0, 7, 17, 31)
                ch.add('wrist' + s, e * life.sided(s, 0.35, 0.20, 0.05) + np.array([0.0, 0.10 * low, 0.0]))
                ch.add('aim' + s, e * life.sided(s, 0.5, 0.35, 0.0))
                ch.add('fing' + s, (30.0 * held(g, 1, 6, 12, 28)) * np.array([1.0, 0.7, 0.9, 1.0, 1.2]))
                ch.add('lip' + s, (14.0 * rung(g - 2.0, 24.0, 9.0) * (1.0 - smooth(24, n, f)), 0.0))
            if stage == 2:
                ch.add('stream_up', (30.0 * held(f, 4, 13, 18, 31),))
                life.streams(ch, f / n, 10.0 * held(f, 2, 10, 20, n))
                life.curtains(ch, f / 17.0, 3.0 * held(f, 0, 6, 20, n))
                ch.add('sign_rot', (24.0 * rung(f - 2.0, 24.0, 10.0) * (1.0 - smooth(22, n, f)), 30.0 * cos(f / 5.0) * held(f, 2, 8, 18, n), 0.0))
        c.layer(goes)
        return c
    return make


def clips(sk, mod):
    out = [_hurt(side, k, 0.3 * i)(sk, mod) for k in (0, 1, 2) for i, side in enumerate(FROM)]
    return out + [_stagger(k)(sk, mod) for k in (0, 1, 2)]
