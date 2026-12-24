"""
Azathoth when he does nothing, and what a wound does to him (docs/creature_models/azathoth.md): he boils, he chews, the whirl goes round; struck,
the lobes there sink in and it goes out from them through the rest, and the mouth that is nearest gapes. He is mindless, and does not look round.
He goes nowhere: what the game asks for as a walk or a turn is the same boiling, leant the way he is dragged. Invented to fit, listed on the sheet.
"""

from __future__ import annotations

import numpy as np

from azathoth_seethe import ALL_AT, LOOP, MOUTH_AT, MOUTHS, OUT, Seethe, TAU, held, ring

HURT = {'front': (0.0, 3.0, 15.0), 'back': (0.0, 4.0, -15.0), 'left': (15.0, 3.5, 0.0), 'right': (-15.0, 3.5, 0.0)}


def idle(stage):
    a = Seethe(f'idle@{stage}' if stage else 'idle', LOOP, loop=True, stage=stage)
    return a.mark(snd_bubble=[70, 310], snd_gnaw=[150, 400], snd_mutter=[230], snd_drum=[96, 128])


def dragged(name, n, hard):
    """Drawn a little way over the floor: his edge goes first, and he heaves after it."""
    a = Seethe(name, n, loop=True)
    w = TAU * a.f / n
    for k in (1, 2):
        lag = np.linalg.norm((ALL_AT - [0.0, 0.0, 16.0]) * [1.0, 0.3, 1.0], axis=1) / 34.0
        a.c['push'][:, :, 2] += hard * 0.42 * np.sin(2 * w[:, None] - TAU * lag) / k * (k == 1)
        a.c['push'][:, :, 1] += hard * 0.35 * np.maximum(np.cos(2 * w[:, None] - TAU * lag), -0.3) * (k == 1)
    a.c['crown_rot'][:, 0] += hard * (2.5 + 2.2 * np.sin(2 * w - 1.2))
    a.c['rope'][:, :, :, 2] -= hard * 0.35 * np.arange(4) * (1.0 + 0.6 * np.sin(2 * w[:, None, None] - 0.9 * np.arange(4)))
    return a.mark(snd_bubble=[n // 3], snd_drag=[n // 8, n // 8 + n // 2])


def turn():
    n = 240
    a = Seethe('turn', n, loop=True)
    w = TAU * a.f / n
    round_ = np.cross([0.0, 1.0, 0.0], OUT)
    lag = np.arctan2(OUT[:, 0], OUT[:, 2])
    a.c['push'] += (0.45 * (1.0 + np.sin(2 * w[:, None] - lag)))[:, :, None] * round_[None]
    a.c['push'][:, :, 1] += 0.35 * np.cos(2 * w[:, None] - lag)
    a.c['crown_rot'][:, 1] += 4.0 + 3.0 * np.sin(2 * w)
    return a.mark(snd_drag=[30, 150], snd_bubble=[90])


def struck(a, at, hard):
    """He gives where he is struck, and it goes through him."""
    at = np.array(at)
    far = np.linalg.norm(ALL_AT - at, axis=1)
    near = np.exp(-(far / 7.0) ** 2)
    t = a.f[:, None]
    dent = held(t, 0, 5, 6, 24) * near[None] * hard * a.let()[:, None]
    a.c['S'] -= 0.34 * dent
    a.c['push'] -= dent[:, :, None] * (1.5 * OUT[None] + np.array([0.0, 0.7, 0.0]))
    e = ring(t - far[None] / 1.1, 22.0, 11.0) * np.exp(-far[None] / 18.0) * hard * a.let()[:, None]
    a.c['S'] += 0.11 * e
    a.c['push'] += (0.9 * e)[:, :, None] * (0.8 * OUT[None] + np.array([0.0, 0.7, 0.0]))
    m = np.linalg.norm(MOUTH_AT - at, axis=1)
    g = held(t - m[None] / 1.4, 0, 5, 9, 26) * np.exp(-(m[None] / 12.0) ** 2) * hard * a.let()[:, None]
    a.c['gape'] += 26.0 * g
    a.c['swallow'] -= 0.22 * g
    a.c['rope'][:, :, :, 1] += 0.7 * hard * (ring(t - 3 * np.arange(4)[None], 26.0, 12.0) * a.let()[:, None])[:, None, :] * (0.3 + np.arange(4))
    return a


def hurt(side):
    a = struck(Seethe('hurt_' + side, 34), HURT[side], 0.9)
    d = np.array(HURT[side]) / 15.0
    return a.lean((-3.0 * d[2], 0.0, 3.0 * d[0]), 1, 7, 8, 27).mark(snd_give=[1])


def knocked(name, n, hard):
    """The boiling broken: he falls in upon himself, the whirl stumbles and goes nearly out, and it all heaves up again from the middle."""
    a = Seethe(name, n)
    struck(a, (0.0, 3.0, 15.0), hard)
    a.swell(-0.20 * hard, slice(None), 0, 0.22 * n, 0.38 * n, 0.85 * n, late=0.004 * n * np.linalg.norm(ALL_AT - [0, 3, 15], axis=1) * 0.5, push=5.0)
    a.lean((-7.0 * hard, 5.0, -6.0 * hard), 1, 0.25 * n, 0.40 * n, 0.92 * n, move=(0.0, -0.9 * hard, -0.5))
    a.light(0.04, 0, 5, 0.45 * n, 0.75 * n).stalls(0, 4, 0.2 * n, 0.5 * n, 0.95 * n)
    a.gape(12.0, None, 2, 0.2 * n, 0.45 * n, 0.8 * n, late=0.7 * np.arange(MOUTHS) % 5)
    a.surge(0.45 * n, 0.12, speed=0.8, long=0.45 * n)
    return a.mark(snd_give=[1], snd_gasp=[4], snd_bubble=[int(0.5 * n)])


def speak():
    a = Seethe('speak', 120, loop=True)
    for m in range(MOUTHS):
        w = TAU * a.f / 120.0
        many = 4 + (3 * m) % 5
        a.c['gape'][:, m] += (7.0 * np.sin(many * w + m) + 4.0 * np.sin((many + 3) * w + 2.0 * m)) * (0.6 + 0.4 * np.sin(w + 1.7 * m)) + 4.0
        a.c['skew'][:, m] += 4.0 * np.sin((many - 1) * w + 0.7 * m)
    return a


def clips():
    out = [*(idle(k) for k in range(4)), dragged('walk', 240, 0.6), dragged('run', 160, 1.0), turn(), *(hurt(s) for s in HURT), knocked('stagger', 34, 0.8),
           knocked('guardBreak', 70, 1.3), knocked('parried', 64, 1.1), speak()]
    return [a.clip() for a in out]
