"""
How the Crawling Chaos stands, goes and is struck (docs/creature_models/nyarlathotep.md, Phase 20e). It goes on its hands: four of them walk, a pair
across from each other at a time, and draw the robe after them over the floor, that comes at each pull and settles; the others go before it, feeling.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import nyarlathotep_eldritch_kit as kit
import nyarlathotep_eldritch_pieces as at
from nyarlathotep_eldritch_kit import FLOOR, REST, WRIST, Chaos, arm, bump, lives, looped, rung, shot, smooth, turns

PAIR = {4: 0.0, 9: 0.12, 5: 0.5, 8: 0.62}  # where in the round each of the walking hands is set down


def drift():
    """What is in the hollow goes round, one way always, and is never still."""
    n = 720
    c = Chaos('drift', n, loop=True, base=kit.rest())
    return c.layer(lambda f, ch: ch.__setitem__('whirl', np.array([4.0 * sin(tau * 3 * f / n), 4.0 * sin(tau * 2 * f / n), 360.0 * 2 * f / n % 360.0])))


def idle():
    """It is listening: the hollow goes from side to side of you, and tilts."""
    n = 480
    c = looped('idle', n)
    h = np.asarray(kit.STOOP['hood'])
    c.key(0, hood=h).key(110, hood=h + (3.0, -13.0, -9.0)).key(205, hood=h + (5.0, -9.0, 4.0)).key(320, hood=h + (0.0, 14.0, 7.0)).key(410, hood=h + (-4.0, 6.0, -3.0))
    arm(c, 1, (90, {}), (150, {'a': (-1.10, 1.92, 1.52), 'd': (0, 34.0, 42.0, 0, 50.0, 0)}), (185, {'a': (-1.16, 1.86, 1.40), 'd': (0, 4.0, 6.0, 0, 16.0, 0)}), (215, {'a': (-1.08, 1.92, 1.54), 'd': (0, 40.0, 46.0, 0, 54.0, 0)}), (300, {}), end=False)
    arm(c, 5, (250, {}), (268, {'a': (-0.50, WRIST + 0.20, 1.56), 'p': (-0.16, -0.70, 0.70), 'c': 34.0}), (288, {'a': (-0.40, WRIST, 1.66)}), (430, {'a': (-0.40, WRIST, 1.66)}), (446, {'a': (-0.48, WRIST + 0.13, 1.52), 'c': 30.0}), (464, {}), end=False)
    return lives(c)


def _bears(ch, k, p, step, duty, high):
    """One of the walking hands at its place in the round: set down, borne on and left behind; and lifted, reached out and put down again."""
    u = (p - PAIR[k]) % 1.0
    base = np.asarray(REST[k]['a'], float)
    half = step * duty / 2
    if u < duty:
        z, y, up = half - step * u, 0.0, 0.0
    else:
        v = (u - duty) / (1.0 - duty)
        z, y, up = -half + 2 * half * (v * v * (3 - 2 * v)), high * sin(np.pi * v) ** 1.0 * (1.0 - 0.25 * v), sin(np.pi * min(1.0, v * 1.15))
    ch[f'a{k}'] = base + [0.10 * np.sign(base[0]) * up, y, z]
    way = np.asarray(REST[k]['p'], float)
    ch[f'p{k}'] = way + np.array([0.0, -0.75, -0.10]) * up + np.array([0.0, 0.16, 0.0]) * bump(u, 0.0, 0.10)
    ch.add(f'c{k}', (26.0 * up - 6.0 * bump(u, 0.0, 0.16),))
    leaves = smooth(duty - 0.16, duty, u) * (1.0 if u < duty else 0.0)  # (the heel of it up first, the fingers last)
    ch[f'a{k}'] = ch[f'a{k}'] + [0.0, 0.05 * leaves, 0.0]
    ch.add(f'p{k}', (0.0, -0.22 * leaves, 0.0))


def crawls(name, n, stride, duty, high, much):
    c = looped(name, n, stride)

    def layer(f, ch):
        p = f / n
        for k in FLOOR:
            _bears(ch, k, p, stride, duty, high)
        t = tau * p
        pull = sin(2 * t + 0.6)
        ch.add('hips', (0.07 * much * sin(t + 0.3), 0.035 * much * sin(2 * t + 1.6), 0.08 * much * pull))
        ch.add('hips_rot', (2.0 * much + 1.6 * much * sin(2 * t + 1.0), 5.0 * much * sin(t + 0.2), 3.0 * much * sin(t + 0.3)))
        ch.add('spine', (4.0 * much + 2.4 * much * sin(2 * t + 0.2), -3.0 * much * sin(t - 0.2), -2.4 * much * sin(t - 0.1)))
        ch.add('chest', (3.0 * much + 3.0 * much * sin(2 * t - 0.5), -4.0 * much * sin(t - 0.5), -2.6 * much * sin(t - 0.6)))
        ch.add('hood', (-7.0 * much + 3.4 * much * sin(2 * t - 1.2), 4.0 * much * sin(t - 0.9), 4.5 * much * sin(t - 1.1)))
        ch.add('sweep', (3.0 * much * sin(t - 0.4), -9.0 * much - 4.0 * much * sin(2 * t - 0.3))).add('twirl', (4.0 * much * sin(t - 0.6),))
        for s, d in (('L', 0.0), ('R', np.pi)):
            ch.add('cape' + s, (4.0 * much * sin(t + d), -8.0 * much + 4.0 * much * sin(2 * t - 0.8 + d)))
        # the ones that do not walk go before it, by turns
        for k, d, r in ((0, 0.0, 0.34), (1, 2.3, 0.26), (2, 4.2, 0.10), (3, 3.6, 0.28)):
            ch.add(f'a{k}', (0.05 * much * sin(t + d), r * 0.4 * much * sin(t + d + 1.2), r * much * (0.6 + sin(t + d))))
            ch.add(f'd{k}', [10.0 * much * sin(t + d - 0.6 * i) for i in range(6)])
        # and the small hands run
        off, bend = np.zeros((at.CREEPERS, 3)), np.zeros(at.CREEPERS)
        times, reach = 4, stride / 4 * 0.62
        for j in range(at.CREEPERS):
            u = (p * times + 0.5 * (j % 2) + 0.09 * j) % 1.0
            if u < 0.62:
                off[j] = [0.0, 0.0, reach / 2 - reach * u / 0.62]
            else:
                v = (u - 0.62) / 0.38
                off[j] = [0.0, 0.075 * sin(np.pi * v), -reach / 2 + reach * v]
            bend[j] = 16.0 * sin(tau * u) + 8.0
        ch['creep'], ch['creepc'] = off.ravel(), bend
    c.layer(layer)
    for k in FLOOR:
        a = int(np.ceil((PAIR[k] + 0.10) * n))
        c.plant(f'sole{k}', a, a + int((duty - 0.30) * n))
    return c.mark(**{f'palm{k}': int(round(PAIR[k] * n)) % n for k in FLOOR})


def turn():
    """It comes round on its hands, the hollow first, and the cloth is dragged after."""
    n = 80
    c = looped('turn', n, 1.3)

    def layer(f, ch):
        t = tau * f / n
        for k in FLOOR:
            u = t + tau * PAIR[k]
            up = max(0.0, sin(u))
            ch.add(f'a{k}', (0.12 * sin(u - 1.3), 0.20 * up, 0.05 * sin(u + 0.4))).add(f'p{k}', (0.0, -0.60 * up, 0.0)).add(f'c{k}', (22.0 * up,))
        ch.add('hood', (0.0, 12.0 + 3.0 * sin(t), 5.0 * sin(t + 0.6))).add('chest', (2.0 * sin(2 * t), 7.0 + 2.0 * sin(t - 0.4), 2.0 * sin(t)))
        ch.add('hips', (0.04 * sin(t), 0.02 * sin(2 * t), 0.0)).add('hips_rot', (1.0 * sin(2 * t), 2.0 * sin(t), 1.5 * sin(t + 0.3)))
        ch.add('twirl', (-9.0 - 2.0 * sin(t - 0.5),)).add('bell', (2.0 + 1.0 * sin(2 * t),))
        off, bend = np.zeros((at.CREEPERS, 3)), np.zeros(at.CREEPERS)
        for j in range(at.CREEPERS):
            u = 2 * t + 1.7 * j
            d = at.creeper(j)[0]
            off[j] = np.array([d[2], 0.0, -d[0]]) * 0.10 * sin(u - 1.2) + [0.0, 0.06 * max(0.0, sin(u)), 0.0]
            bend[j] = 14.0 * sin(u)
        ch['creep'], ch['creepc'] = off.ravel(), bend
    return lives(c.layer(layer).mark(**{f'palm{k}': int(round((0.5 - PAIR[k]) * n)) % n for k in FLOOR}), much=0.0)


def struck(name, way, hand, at_, palm):
    """It is struck: the cloth gives there, and there is nothing in it; the nearest hand goes to the place, and the others start."""
    n = 30
    c = Chaos(name, n, base=kit.rest())
    x, z = way

    def layer(f, ch):
        k = bump(f, 0, 22) if f < 6 else rung(f - 5, 20, 7) * (1 - smooth(20, n, f))
        ch.add('hips', (0.07 * x * k, 0.0, 0.10 * z * k)).add('hips_rot', (4.0 * z * k, 0.0, -4.0 * x * k))
        ch.add('spine', (7.0 * z * k, 5.0 * x * k, -7.0 * x * k)).add('chest', (8.0 * z * k, -6.0 * x * k, -7.0 * x * k)).add('hood', (-9.0 * z * k, 9.0 * x * k, 8.0 * x * k))
        ch.add('sweep', (-9.0 * x * k, -9.0 * z * k)).add('bell', (5.0 * k,)).add('capeL', (-10.0 * x * k, -10.0 * z * k)).add('capeR', (-10.0 * x * k, -10.0 * z * k))
        g = bump(f, 0, 26)
        for i in kit.ARMS:
            ch.add(f'd{i}', [30.0 * bump(f, 1 + (i * 3) % 7, 20 + (i * 3) % 7)] * 6)
            if i in kit.FREE and i != hand:
                ch.add(f'a{i}', (-0.10 * x * g, 0.10 * g, -0.12 * z * g))
    c.layer(layer)
    arm(c, hand, (9, {'a': at_, 'n': palm, 'c': 40.0}, 'out'), (15, {'a': at_, 'n': palm, 'c': 52.0}))
    return lives(c, much=0.4)


def stagger():
    """The robe goes out from under itself, and it catches the floor with every hand there is."""
    n = 34
    c = Chaos('stagger', n, base=kit.rest())
    c.key(0, hips=kit.STOOP['hips'], hips_rot=kit.STOOP['hips_rot'], spine=kit.STOOP['spine'], chest=kit.STOOP['chest'], hood=kit.STOOP['hood'])
    c.key(7, 'out', hips=(0.05, -0.10, -0.42), hips_rot=(-7, 6, 4), spine=(-4, 6, 4), chest=(-6, 8, 6), hood=(2, -12, -14))
    c.key(17, 'smooth', hips=(-0.03, -0.24, -0.16), hips_rot=(9, -3, -3), spine=(17, -4, -3), chest=(20, -5, -4), hood=(26, 8, 10))
    c.key(n, 'smooth', **{k: kit.STOOP[k] for k in ('hips', 'hips_rot', 'spine', 'chest', 'hood')})
    arm(c, 0, (8, {'a': (1.75, 1.85, 1.00), 'p': (0.60, 0.20, 0.75), 'n': (0.10, -0.55, 0.80), 'c': 8.0, 's': 10.0}, 'out'), (18, {'a': (1.42, 0.62, 1.25), 'c': 12.0, 'p': (0.2, -0.60, 0.75), 'n': (0.0, -0.8, -0.55)}))
    arm(c, 1, (9, {'a': (-1.85, 2.15, 0.85), 'p': (-0.60, 0.40, 0.70), 'n': (-0.10, -0.60, 0.75), 'c': 8.0, 's': 10.0}, 'out'), (20, {'a': (-1.42, 0.70, 1.30), 'c': 12.0, 'p': (-0.2, -0.60, 0.75), 'n': (0.0, -0.8, -0.55)}))
    arm(c, 3, (10, {'a': (-1.45, 1.45, 1.30), 'c': 10.0}, 'out'))
    arm(c, 2, (9, {'a': (0.95, 2.85, 1.35), 'c': 6.0}, 'out'))
    c.layer(lambda f, ch: ch.add('sweep', (0.0, 16.0 * bump(f, 1, 18) - 10.0 * bump(f, 12, n))).add('bell', (8.0 * bump(f, 4, 26),)).add('capeL', (6 * bump(f, 2, 22), 14 * bump(f, 2, 20))).add('capeR', (-6 * bump(f, 4, 24), 14 * bump(f, 3, 22))))
    return lives(c, much=0.3)


def clips(sk, mod):
    return [drift(), idle(), turn(), crawls('walk', 84, 1.5, 0.62, 0.26, 1.0), crawls('run', 78, 2.3, 0.56, 0.34, 1.35),
            struck('hurt_front', (0.0, -1.0), 2, (0.30, 2.30, 1.05), (0.0, -0.10, -1.0)), struck('hurt_back', (0.0, 1.0), 3, (-1.05, 1.30, 0.60), (0.80, 0.0, -0.60)),
            struck('hurt_left', (-1.0, 0.0), 0, (1.15, 1.60, 0.62), (-1.0, 0.0, -0.10)), struck('hurt_right', (1.0, 0.0), 1, (-1.15, 1.60, 0.70), (1.0, 0.0, -0.10)), stagger()]
