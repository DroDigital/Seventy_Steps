"""
How Hastur goes (docs/creature_models/hastur.md, Phase 18c). He has nothing to walk on, and he does not step: the hem carries him. It lifts ahead of
him, runs out and breaks along the ground as a wave does on a shore, first before him and then round either side, his left a little after his
right, and is drawn in under him behind; and above it nothing goes up or down at all. The shoulders lean the way he goes, the cloth is
pressed in before and fills behind, and the tatters are drawn out straight after him. Turning, the wave runs round the hem instead. The
game plays that one loop backward for a turn the other way, so it leans to neither. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import hastur_life as life
import hastur_rig as rig_
from hastur_life import smooth
from keykit import Clip

STAGES = (0, 1, 2)
ROUND = 1.2  # radians the turn's loop goes round
OUT = 0.34  # the share of a wave in which the hem runs out


def broken(p, far, high):
    """The hem at one place through one wave: how far along it is, and how high."""
    p %= 1.0
    if p < OUT:
        t = p / OUT
        return far * (2.0 * smooth(0.0, 1.0, t) - 1.0), high * sin(np.pi * t ** 0.75)
    t = (p - OUT) / (1.0 - OUT)
    return far * (1.0 - 2.0 * t * (0.75 + 0.25 * t)), 0.0


def waves(ch, u, far, high, lean):
    """The hem's wave as he goes ahead, and how the cloth lies in the wind of it."""
    feet, fill = ch.v('feet').reshape(-1, 3).copy(), ch.v('bellies').copy()
    for i, a in enumerate(rig_.COLUMN):
        ahead = cos(a)
        z, y = broken(u - 0.24 * (1.0 - ahead) - 0.07 * sin(a), far, high * (0.60 + 0.40 * ahead))
        feet[i] += (0.05 * sin(a) * (z / far), y, z - 0.30 * lean * (0.5 - 0.5 * ahead))
        fill[i] += 0.10 * lean * (-ahead - 0.15) + 0.06 * sin(tau * (u - 0.24 * (1.0 - ahead) - 0.45))
    ch['feet'], ch['bellies'] = feet.ravel(), fill


def _goes(name, stage, frames, stride, lean, far, high, seed):
    def make(sk, mod):
        c = Clip(name + (f'@{stage}' if stage else ''), frames, loop=True, stride=stride, base=life.rest(stage))

        def glides(f, ch):
            u = (f / frames) % 1.0
            waves(ch, u, far, high, lean)
            sway = sin(tau * (u + 0.10))
            ch.add('chest', (0.050 * sway, 0.0, 0.16 * lean))
            ch.add('chest_rot', (6.5 * lean + 0.8 * sin(tau * (2 * u + 0.2)), 2.6 * sin(tau * (u + 0.02)), 1.8 * sway))
            ch.add('hood_rot', (-3.0 * lean + 1.4 * sin(tau * (2 * u - 0.05)), -2.2 * sin(tau * (u - 0.10)), 2.0 * sin(tau * (u - 0.06))))
            ch['drag'] = np.array([min(1.0, 0.85 * lean)])
            life.folds(ch, u, 1.1)
            life.ripples(ch, u + seed, 0.17, 0.75)
            life.water(ch, 2 * u, 0.7)
            life.cowl(ch, u, 2, 0.4 + stage, 1.1)
            life.fingers(ch, 2 * u, 8.0)
            for i, s in enumerate('LR'):
                late = sin(tau * (u - 0.12 + 0.38 * i))
                ch.add('wrist' + s, (0.04 * late, 0.05 * sin(tau * (2 * u + 0.3 * i)), -0.10 * lean + 0.08 * late))
                ch.add('aim' + s, (0.0, -0.06 * late, 0.0))
                ch.add('lip' + s, (-16.0 * lean + 5.0 * sin(tau * (u + 0.2 + 0.3 * i)), 4.0 * late))
            if stage == 2:
                life.streams(ch, u, 2.0)
                life.curtains(ch, u, 1.6)
                ch.add('sign_rot', (-14.0 * lean + 6.0 * sin(tau * (u + 0.3)), 12.0 * sway, 0.0))
                ch.add('open', (0.06 * sin(tau * (u + 0.4)),))
        c.layer(glides)
        c.mark(snd_drag=[int(0.10 * frames)] if name == 'walk' else [int(0.08 * frames), int(0.58 * frames)])  # (his hem along the ground: a wave of it, a long wet stroke)
        return c
    return make


def _turns(stage, frames=76):
    def make(sk, mod):
        c = Clip('turn' + (f'@{stage}' if stage else ''), frames, loop=True, stride=ROUND, base=life.rest(stage))

        def rounds(f, ch):
            u = (f / frames) % 1.0
            feet, fill = ch.v('feet').reshape(-1, 3).copy(), ch.v('bellies').copy()
            for i, a in enumerate(rig_.COLUMN):
                far, y = broken(u - i / 12.0, 0.26, 0.20)
                feet[i] += (far * cos(a) + 0.06 * sin(a) * y / 0.2, y, -far * sin(a) + 0.06 * cos(a) * y / 0.2)
                fill[i] += 0.09 * sin(tau * (u - i / 12.0 - 0.2))
            ch['feet'], ch['bellies'] = feet.ravel(), fill
            ch.add('chest', (0.05 * sin(tau * u), 0.0, 0.05 * cos(tau * u)))
            ch.add('chest_rot', (2.0 * cos(tau * u), 5.0 * sin(tau * (u + 0.05)), 2.0 * sin(tau * u)))
            ch.add('hood_rot', (2.0 * sin(tau * (2 * u + 0.1)), 13.0 * sin(tau * (u + 0.20)), 4.0 * sin(tau * (u + 0.28))))
            ch.add('hem_turn', (5.0 * sin(tau * (u - 0.12)),))
            ch['trail'] = np.array([16.0 * sin(tau * (u - 0.24))])
            life.folds(ch, u, 1.1)
            life.ripples(ch, u, 0.16, 0.8)
            life.water(ch, 2 * u, 0.7)
            life.cowl(ch, u, 2, 1.4 + stage, 1.1)
            life.fingers(ch, 2 * u, 8.0)
            life.lips(ch, u, 2, 0.5, 1.2)
            for i, s in enumerate('LR'):  # (an arm swims out and forward as the other is drawn in and back; its hand and its sleeve are carried after it)
                swim, after = sin(tau * (u - 0.06 + 0.5 * i)), sin(tau * (u - 0.20 + 0.5 * i))
                ch.add('wrist' + s, life.sided(s, 0.12 * swim, 0.06 + 0.17 * sin(tau * (u - 0.16 + 0.5 * i)), 0.27 * swim))
                ch.add('aim' + s, life.sided(s, 0.10 * after, 0.24 * after, 0.0))
                ch.add('lip' + s, (-9.0 * after, 5.0 * swim))
            if stage == 2:
                life.streams(ch, u, 2.0)
                life.curtains(ch, u, 1.4)
                ch.add('sign_rot', (6.0 * sin(tau * (u + 0.3)), 18.0 * sin(tau * (u - 0.1)), 4.0 * sin(tau * u)))
        c.layer(rounds)
        c.mark(snd_drag=int(0.15 * frames))
        return c
    return make


def clips(sk, mod):
    out = []
    for k in STAGES:
        out += [_goes('walk', k, 60, 3.0, 1.0, 0.34, 0.26, 0.0)(sk, mod), _goes('run', k, 46, 3.4, 1.7, 0.42, 0.32, 0.0)(sk, mod), _turns(k)(sk, mod)]
    return out
