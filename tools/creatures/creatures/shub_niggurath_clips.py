"""
Shub-Niggurath going about (docs/creature_models/shub_niggurath.md): what she does when she does nothing, how she comes on and turns, and what a
wound does to her, which is what a stone does to a cloud and a great deal of hair: she gives there, and it goes round. In the second half of the
fight all of it is done lower and wider (`@1`). Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from shub_niggurath_weather import LEGS, LOBE_OUT, MOUTH_OUT, MOUTHS, Act, held, ring, round_, smooth


def of(name, stage):
    return f'{name}@{stage}' if stage else name


def idle(stage):
    n = 540
    a = Act(of('idle', stage), n, loop=True, stage=stage)
    a.keys('lean', (0, (2, 0, -3)), (130, (-3, 0, 2)), (270, (3, 0, 4)), (420, (-2, 0, -2)), ease='cr')
    a.keys('twist', (40, 5.0), (200, -7.0), (380, 6.0), (470, -2.0), ease='cr')
    a.keys('go', (0, (0.25, 0, 0)), (130, (-0.1, 0.1, 0.2)), (270, (-0.35, 0, 0)), (420, (0.1, 0.12, -0.2)), ease='cr')
    for k, off, on, to in ((4, 60, 96, (0.4, 0.3)), (1, 150, 184, (0.2, -0.45)), (6, 236, 270, (0.35, 0.4)), (4, 330, 362, None), (1, 404, 436, None), (6, 470, 500, None)):
        a.step(k, off, on, to, high=1.0)
    for k, start, long, wide in ((0, 120, 46, 22), (3, 214, 38, 18), (5, 238, 52, 17), (1, 372, 44, 20), (4, 398, 40, 16)):
        a.cry(k, start, long, wide + 4 * stage)
    a.keys('turnover', (0, 0.1), (300, 0.1), (330, 0.7), (372, 0.15), ease='smooth')
    if stage:
        a.keys('boil', (0, 1.4), (270, 1.2))
    a.mark(snd_bleat=[120], snd_bleats=[214, 372], snd_young=[330], snd_drag=[180], snd_breath=[8, 290])
    return a


def speak(stage):
    """Her words, out of one mouth and then another: laid over what she does, as loud as the voice is (render/models/modelPlayer.ts)."""
    a = Act(of('speak', stage), 120, loop=True, stage=stage)
    a.keys('puff', (0, 0.0), (30, 0.02), (62, -0.015), (92, 0.015), ease='cr')
    for k, start, long, wide in ((0, 13, 24, 30), (3, 18, 26, 24), (5, 28, 34, 28), (0, 50, 22, 32), (1, 50, 30, 26), (6, 60, 28, 28), (2, 70, 30, 24), (4, 78, 32, 30), (0, 84, 24, 28), (3, 85, 23, 26)):
        a.cry(k, start, long, wide, 6.0)
    return a


def _going(name, stage, n, stride, duty, high, lean, bob):
    """A loop over the ground: her crown is always ahead of her."""
    a = Act(of(name, stage), n, loop=True, stride=stride, stage=stage)
    a.walk(duty, high, lambda t, home: (home + [0.0, 0.0, stride * t], 0.0))
    a.keys('lean', *((round(n * t), (lean * v, 0, r)) for t, v, r in ((0.0, 1.0, 2.0), (0.25, 1.35, 0.5), (0.5, 1.0, -2.0), (0.75, 1.3, -0.5))), ease='cr')
    a.keys('go', *((round(n * t), (x, y, 0.3 * lean / 6)) for t, x, y in ((0.0, 0.35, 0.0), (0.25, 0.0, bob), (0.5, -0.35, 0.0), (0.75, 0.0, bob))), ease='cr')
    a.keys('twist', (round(0.1 * n), 3.5), (round(0.6 * n), -3.5), ease='cr')

    def trails(f, ch):  # what hangs is dragged, and the ropes are drawn after her
        u = f / n
        ch['hang'] = ch['hang'] + np.array([[-7.0 * lean / 6 * np.cos(np.radians(30.0 * k + 15.0)) + 4.0 * sin(tau * u - 1.1 * k), 5.0 * lean / 6 * np.sin(np.radians(30.0 * k + 15.0))] for k in range(12)])
        for k, s in enumerate((1.0, -1.0, 1.0, -1.0)):
            for j in range(4):
                ch['rope'][k][j] += [s * lean * (0.8 * j) + 3.0 * j * sin(tau * u - 0.9 * j + 1.5 * k), 0.0, 0.10 * j * (1.0 + sin(tau * u + 1.3 * k - j))]
    a.layer(trails)
    return a


def walk(stage):
    return _going('walk', stage, 138, 2.7, 0.70, 1.35, 6.0, 0.16).cry(2, 66, 30, 14).mark(snd_drag=[40, 104], snd_bleats=[66])


def run(stage):
    return _going('run', stage, 78, 6.2, 0.54, 1.8, 11.0, 0.32).mark(snd_drag=[30], snd_breath=[2])


def turn(stage):
    n, deg = 138, 32.0
    a = Act(of('turn', stage), n, loop=True, stride=float(np.radians(deg)), stage=stage)
    a.walk(0.68, 1.3, lambda t, home: (round_(home, deg * t), deg * t))
    a.keys('twist', (0, 9.0), (69, 13.0), ease='cr')
    a.keys('lean', (0, (1.5, 0, -2.5)), (69, (-1.5, 0, -4.0)), ease='cr')

    def trails(f, ch):
        for k in range(4):
            for j in range(4):
                ch['rope'][k][j] += [-5.0 * j - 2.0 * j * sin(tau * f / n - 0.8 * j + k), 0.0, 0.0]
        ch['hang'] = ch['hang'] + [0.0, -7.0]
    a.layer(trails)
    return a


HURT = {'front': (0.0, 1.0), 'back': (0.0, -1.0), 'left': (1.0, 0.0), 'right': (-1.0, 0.0)}


def struck(a, side, at, hard):
    """She gives where she is struck: the lobes there go in, and it goes round her through the rest."""
    x, z = side
    d = np.array([x, 0.0, z])
    n = a.frames
    let = lambda f: 1.0 - smooth(n - 13, n, f)  # noqa: E731

    def gives(f, ch):
        for i in range(len(LOBE_OUT)):
            near = float(LOBE_OUT[i] @ d)
            k = hard * let(f) * ring(f - at - 7.0 * (1.0 - near), 26.0, 11.0) * (0.55 + 0.45 * near)
            ch['lobe'][i] -= LOBE_OUT[i] * 1.1 * k
            ch['scale_lobe%d' % i] = ch['scale_lobe%d' % i] * (1.0 - 0.13 * k)
        for i in range(MOUTHS):
            near = 0.5 + 0.5 * float(MOUTH_OUT[i] @ d)
            t = f - at - 9.0 * (1.0 - near)
            ch['gape'][i] += hard * let(f) * near * (30.0 * held(t, 0, 5, 10, 24) + 4.0 * ring(t, 7.5, 12.0))
            ch['beard'][i] += 16.0 * hard * near * ring(t - 3, 22.0, 10.0) * let(f)
        for i in range(12):
            b = np.radians(30.0 * i + 15.0)
            near = float(np.array([np.sin(b), 0.0, np.cos(b)]) @ d)
            ch['hang'][i] += [-22.0 * hard * near * ring(f - at - 3, 24.0, 11.0) * let(f), 0.0]
    a.layer(gives)
    return a


def hurt(side, stage):
    x, z = HURT[side]
    a = Act(of('hurt_' + side, stage), 46, stage=stage)
    a.keys('go', (6, (-0.5 * x, -0.15, -0.5 * z), 'out'), (20, (0.12 * x, 0.05, 0.12 * z)))
    a.keys('lean', (7, (-7.0 * z, 0, 7.0 * x), 'out'), (22, (3.0 * z, 0, -3.0 * x)))
    a.keys('turnover', (10, 0.7), (30, 0.2))
    k = {'front': 4, 'back': 0, 'left': 6, 'right': 2}[side]
    a.step(k, 7, 19, (0.55, 0.1), high=0.8).step(k, 28, 42, None, high=0.6)
    a.mark(snd_give=[1], snd_bleats=[5])
    return struck(a, HURT[side], 0, 0.8)


def stagger(stage):
    a = Act(of('stagger', stage), 34, stage=stage)
    a.keys('go', (7, (0.2, -0.5, -1.0), 'out'), (20, (0, 0.1, 0.1)))
    a.keys('lean', (7, (-13.0, 0, 3.0), 'out'), (20, (5.0, 0, -2.0)))
    a.keys('puff', (4, -0.05, 'out'), (14, 0.05))
    a.keys('turnover', (8, 1.0), (24, 0.3))
    a.step(4, 4, 13, (0.8, 0.0), high=0.9, stamp=0.6).step(4, 19, 31, None, high=0.7)
    a.step(3, 8, 16, (0.6, -0.2), high=0.8, stamp=0.6).step(3, 22, 32, None, high=0.6)
    for k in range(MOUTHS):
        a.cry(k, 3 + (2 * k) % 7, 13, 24, 4)
    a.mark(snd_give=[1], snd_bleats=[4])
    return struck(a, HURT['front'], 0, 1.25)


def clips():
    out = []
    for stage in (0, 1):
        for a in (idle(stage), walk(stage), run(stage), turn(stage), *(hurt(s, stage) for s in HURT), stagger(stage), speak(stage)):
            out += a.clips()
    return out


assert LEGS == 8
