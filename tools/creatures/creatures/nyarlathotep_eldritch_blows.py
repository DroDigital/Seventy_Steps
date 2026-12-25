"""
What the Crawling Chaos strikes with (docs/creature_models/nyarlathotep.md; data/bossMovesLast.ts `nyarlathotep`): its hands, and the hollow. Its right is
-x: a sweep of the game's from 100 degrees to -100 goes from there to its left. A palm leads whatever its hand goes across, and is turned down on what it
comes down on.
"""

from __future__ import annotations

from math import cos, radians, sin, tau

import numpy as np

import nyarlathotep_eldritch_kit as kit
import nyarlathotep_eldritch_pieces as at
from nyarlathotep_eldritch_kit import ARMS, FLOOR, FREE, MOVES, REST, STOOP, WRIST, arm, bump, held, lives, rung, shot, smooth

ROOTS = {k: at.spot(*at.ARMS[k].root) for k in ARMS}


def _unit(v):
    v = np.asarray(v, float)
    return tuple(v / np.linalg.norm(v))


def struck(c, name):
    a, b = MOVES[name]['hit']['window']
    return c.mark(hit0=a, hit1=b)


def round_(deg, r, y):
    """A place `r` metres out at the game's angle (degrees, its right +)."""
    return (-sin(radians(deg)) * r, y, cos(radians(deg)) * r)


def sweeping(deg, r, y, c=10.0, s=9.0, dips=-0.10):
    """A hand going round from its right to its left, the palm before it."""
    ahead = (cos(radians(deg)), 0.05, sin(radians(deg)))
    out = round_(deg, 1.0, dips)
    return {'a': round_(deg, r, y), 'p': out, 'n': ahead, 'c': c, 's': s, 'e': (-0.55 * ahead[0], 0.80, -0.55 * ahead[2]), 'fix': 0.0}


# which goes when: the angle it is at as the blow goes over it, how far out its wrist is, how high, and how far to either side of that it goes
ROUND = {9: (88.0, 2.90, 0.95, 20.0), 1: (66.0, 3.05, 1.70, 26.0), 3: (42.0, 3.05, 1.15, 27.0), 5: (19.0, 2.89, 0.86, 27.0), 2: (-6.0, 2.75, 1.85, 27.0), 4: (-30.0, 3.00, 0.90, 27.0), 0: (-58.0, 3.05, 1.55, 26.0), 8: (-88.0, 2.68, 0.95, 18.0)}


def chaos():
    """Its hands go round before it, one after another: each comes up out of what it was doing, goes over, and goes home, before the one after it has."""
    m = MOVES['nyar_chaos']
    a, b = m['hit']['window']
    c = shot('nyar_chaos', hips=[(20, (-0.10, -0.12, -0.26)), (a, (-0.06, -0.10, 0.02)), (b - 6, (0.12, -0.12, 0.10)), (b + 12, (0.05, -0.04, 0.0))],
             hips_rot=[(22, (4, -24, 3)), (a, (6, -20, 2), 'smooth'), (b, (6, 26, -3)), (b + 14, (4, 12, 0))], spine=[(24, (12, -12, 4)), (a + 4, (12, -8, 2)), (b + 3, (11, 12, -4)), (b + 18, (9, 3, 0))],
             chest=[(26, (15, -12, 5)), (a + 6, (17, -8, 0)), (b + 5, (15, 14, -5)), (b + 20, (13, 4, 0))], hood=[(18, (16, -26, -10)), (a, (22, -20, -4)), (b - 4, (22, 20, 8)), (b + 14, (18, 10, 8))],
             sweep=[(24, (10, -4)), (a + 6, (-8, 4)), (b, (-14, 2)), (b + 14, (6, 0))], twirl=[(24, (10,)), (a + 8, (-16,)), (b + 6, (-10,)), (b + 20, (5,))], bell=[(a, (3,)), (b, (9,)), (b + 20, (2,))])
    span = m['hit']['arc'][1] - m['hit']['arc'][0]
    elbows = {2: {'e': (0.85, 0.50, -0.15)}, 0: {'e': (0.80, 0.55, -0.25)}}  # (the two high on its left lead with the elbow out)
    for i, (k, (deg, r, y, much)) in enumerate(ROUND.items()):
        on = a + (deg - m['hit']['arc'][0]) / span * (b - a)
        d = 8.0  # (slower than the blow goes over them: it runs from hand to hand, and they are a fan of hands and not a bunch)
        own = {'ride': 0.0, **elbows.get(k, {})}

        def goes(turn, out, lift, *more):
            return {**sweeping(deg + turn, r * out, y + lift, *more), **own}
        cocks = min(20 + 1.6 * i, on - d - 6)
        arm(c, k, (cocks, goes(much + 16, 0.62, 0.95, 34.0, 4.0, 0.35)), (on - d, goes(much, 0.93, 0.30, 22.0), 'in'), (on, goes(0.0, 1.0, 0.0), 'linear'), (on + d, goes(-much, 0.95, -0.05, 16.0), 'linear'),
            (on + d + 7, goes(-much - 22, 0.70, 0.30, 44.0, 2.0, -0.45), 'out'), leaves=int(3 + i))
        if k == 2:  # (turned over by way of palm down, going and coming: the way a wrist can)
            for f, a_ in ((10, (1.05, 2.45, 1.75)), (78, (1.20, 2.30, 1.65))):
                c.key(f, 'smooth', **kit.put(k, {**REST[k], 'a': a_, 'p': _unit((0.10, 0.25, 0.95)), 'n': _unit((0.0, -0.95, 0.25)), 'e': (0.9, 0.2, 0.0), 'ride': (0.5,)}))
    struck(c, 'nyar_chaos').mark(snd_linen=[a - 10], snd_hands=[a - 1, a + 8, a + 16])
    return lives(c, much=lambda f: 1.0 - held(f, 2, 14, b + 16, c.frames - 3), floor=0.4)


def grip():
    """Two hands close on you, gently, as on a moth; and the others come to see."""
    m = MOVES['nyar_grip']
    a, b = m['hit']['window']
    c = shot('nyar_grip', hips=[(22, (0, -0.06, -0.34)), (a, (0, -0.24, 0.34), 'in'), (b + 8, (0, -0.22, 0.30)), (b + 24, (0, -0.05, 0.02))], hips_rot=[(22, (-4, 0, 0)), (a, (12, 0, 0), 'in'), (b + 10, (11, 0, 0))],
             spine=[(22, (1, 0, -3)), (a, (20, 0, 0), 'in'), (b + 10, (19, 0, 3))], chest=[(22, (4, 0, -4)), (a + 1, (20, 0, 0), 'in'), (b + 12, (21, 0, 4))],
             hood=[(20, (2, 0, -10)), (a + 2, (20, 0, 0), 'in'), (b + 14, (32, 0, 14))], sweep=[(22, (0, 6)), (a, (0, -16)), (b + 12, (0, -6))], bell=[(a, (4,)), (b + 14, (1,))])
    for k, s in ((0, 1.0), (1, -1.0)):
        late = 3 if k == 0 else 0
        opens = {'a': (1.55 * s, 2.35, 1.95), 'p': _unit((0.30 * s, 0.35, 0.88)), 'n': _unit((-0.80 * s, -0.15, 0.55)), 'e': (0.80 * s, 0.35, -0.40), 'c': 4.0, 's': 11.0, 'ride': 0.0}
        shuts = {'a': (0.46 * s, 1.42 - 0.10 * s, 2.92), 'p': _unit((-0.16 * s, -0.12, 0.98)), 'n': _unit((-0.97 * s, 0.02 * s, -0.16)), 'e': (0.90 * s, 0.30, -0.20), 'c': 34.0, 's': 4.0, 'ride': 0.0}
        holds = {**shuts, 'a': (0.36 * s, 1.62 - 0.10 * s, 2.80), 'c': 62.0, 'd': (20.0, 6.0, 0.0, 0.0, 8.0, 12.0)}
        comes = {**shuts, 'a': (1.30 * s, 1.62 - 0.10 * s, 2.78), 'p': _unit((0.10 * s, -0.05, 0.98)), 'n': _unit((-0.93 * s, -0.05, 0.30)), 'c': 12.0, 's': 10.0}
        there = b - 1 if k == 0 else a  # (the game's reach goes over from its right to its left: so do they, the one and then the other)
        arm(c, k, (18 + late, opens), (24 + 2 * late, {**opens, 'a': (1.62 * s, 2.42, 1.86)}), (there, comes, 'in'), (there + 5, shuts, 'out'), (b + 9, holds, 'smooth'), (b + 18, {**holds, 'a': (0.40 * s, 1.92, 2.45), 'c': 54.0}))
    arm(c, 2, (22, {'a': (1.05, 3.05, 1.25), 'c': 10.0}), (b + 6, {'a': (0.72, 2.20, 2.40), 'p': _unit((-0.20, -0.55, 0.80)), 'n': _unit((-0.55, -0.75, -0.35)), 'c': 14.0, 's': 9.0}), (b + 20, {'a': (0.62, 2.05, 2.30), 'p': _unit((-0.20, -0.60, 0.75)), 'n': _unit((-0.55, -0.70, -0.40)), 'c': 34.0}))
    arm(c, 3, (24, {'a': (-1.50, 1.35, 1.20), 'c': 12.0}), (b + 10, {'a': (-0.82, 0.95, 2.35), 'p': _unit((0.20, 0.10, 0.95)), 'n': _unit((0.70, 0.55, -0.20)), 'c': 12.0, 's': 8.0}), (b + 22, {'a': (-0.74, 1.05, 2.20), 'p': _unit((0.25, 0.10, 0.90)), 'n': _unit((0.70, 0.55, -0.20)), 'c': 40.0}))
    struck(c, 'nyar_grip').mark(snd_linen=8, snd_hands=a)
    return lives(c, much=lambda f: 1.0 - 0.85 * held(f, 2, 14, b + 14, c.frames - 3))


def _thrown(k, y=0.0, out=1.0, c=0.0, s=13.0):
    """An arm flung out from where it comes out of the cloth, the hand open, the palm to you."""
    r = ROOTS[k]
    d = np.array([r[0], 0.0, max(0.12, r[2] + 0.12)])
    d = d / np.linalg.norm(d)
    size = at.ARMS[k].size
    a = r + d * 1.62 * size * out + [0.0, (0.55 if k in (0, 1, 2, 3) else 0.75) * size + y, 0.30]
    return {'a': tuple(a), 'p': _unit(d + [0.0, 0.75, 0.0]), 'n': _unit((-0.35 * d[0], -0.30, 0.90)), 'e': (0.6 * d[0], -0.75, -0.3), 'c': c, 's': s}


def _clawing(k, s=1.0):
    r = REST[k]
    return {'a': tuple(np.asarray(r['a']) + [0.10 * np.sign(r['a'][0]), 0.10 if k in FLOOR else 0.0, 0.0]), 'c': 46.0, 's': 11.0}


def howl():
    """It leans back, and draws in; and it howls. Every hand it has starts open, and the cloth stands off it."""
    m = MOVES['nyar_howl']
    a, b = m['sanity']['window']
    n = m['frames']
    c = shot('nyar_howl', hips=[(14, (0, -0.12, -0.24)), (a, (0, 0.05, 0.12), 'in'), (b, (0, 0.03, 0.10)), (b + 16, (0, -0.06, -0.04))], hips_rot=[(14, (-4, 0, 0)), (a, (6, 0, 0), 'in'), (b, (6, 0, 0))],
             spine=[(14, (0, 0, 2)), (a, (9, 0, 0), 'in'), (b, (8, 0, 0))], chest=[(15, (-2, 0, 3)), (a + 1, (12, 0, 0), 'in'), (b, (12, 0, 0))], hood=[(14, (-6, 6, 8)), (a + 1, (22, 0, 0), 'in'), (a + 14, (17, -12, -6)), (a + 26, (19, 13, 6)), (b, (18, 0, -4))],
             bell=[(14, (-2,)), (a + 3, (13,), 'out'), (b, (11,))], sweep=[(14, (0, 5)), (a + 2, (0, -10)), (b, (0, -5))], burns=[(a + 4, (0.0,)), (a + 14, (1.0,)), (b - 8, (1.1,)), (b + 2, (0.0,))], scale_hood=[(14, (0.96, 0.97, 1.0)), (a + 2, (1.17, 1.13, 1.04), 'out'), (b, (1.13, 1.10, 1.03)), (b + 14, (1.0, 1.0, 1.0))])
    for i, k in enumerate(FREE):
        if k < 6:
            arm(c, k, (13 + i, {'c': 58.0, 's': -3.0}), (a + 2 + i, _thrown(k), 'out'), (b - 4 + i, _thrown(k, 0.10, 0.97)), (b + 13 + i, {}))
        else:
            arm(c, k, (a + 2, {'c': 70.0, 's': 8.0}, 'out'), (b, {'c': 66.0, 's': 8.0}), (b + 12, {}))
    for i, k in enumerate(FLOOR):
        arm(c, k, (a, {'c': 52.0, 's': 13.0}, 'in'), (b, {'c': 48.0, 's': 13.0}))

    def layer(f, ch):  # (it shakes with it)
        g = held(f, a - 1, a + 5, b - 6, b + 8)
        ch.add('hood', (1.5 * g * sin(1.9 * f), 1.8 * g * sin(1.43 * f + 0.6), 1.3 * g * sin(2.3 * f)))
        ch.add('scale_hood', np.array([0.022, 0.020, 0.0]) * g * sin(2.1 * f))
        ch.add('bell', (1.5 * g * sin(0.9 * f),)).add('capeL', (13.0 * g + 3.0 * g * sin(0.8 * f), -5.0 * g)).add('capeR', (-13.0 * g + 3.0 * g * sin(0.83 * f + 1), -5.0 * g))
        for k in ARMS:
            ch.add(f'd{k}', [g * 5.0 * sin(1.7 * f + 0.9 * i + k) for i in range(6)])
            if k in FREE:
                ch.add(f'a{k}', np.array([0.014 * sin(2.0 * f + k), 0.014 * sin(2.4 * f + 2 * k), 0.0]) * g)
    c.layer(layer)  # (the howl itself is the blow's own sound, src/data/creatureSounds.ts: the sprite howls too)
    return lives(c.mark(snd_draw=6), much=lambda f: 1.0 - held(f, 4, 14, b, n - 4))


def maw():
    """The hollow opens, and what is before it is drawn in: hand over hand, as a rope is."""
    m = MOVES['nyar_maw']
    n, a = m['frames'], m['pull']['window'][0]
    e = kit.rest()
    into = MAW
    c = kit.Chaos('nyar_maw', n, base=e)
    for name in ('hips', 'hips_rot', 'spine', 'chest', 'hood', 'scale_hood', 'bell', 'sweep'):
        c.key(0, **{name: e[name]}).key(a - 8, 'smooth', **{name: np.asarray(e[name], float) + (np.asarray(into[name], float) - e[name]) * -0.18}).key(a + 5, 'smooth', **{name: into[name]}).key(n, **{name: into[name]})
    order = {0: 0.0, 1: 0.5, 2: 0.30, 3: 0.75}

    def drawn(k):
        s = 1.0 if ROOTS[k][0] > 0 else -1.0
        far = {'a': ((0.95 if k < 2 else 0.70) * s, 1.95 if k in (0, 1) else (2.55 if k == 2 else 1.35), 2.66 if k < 2 else 2.35), 'p': _unit((-0.10 * s, 0.05, 0.98)), 'n': _unit((-0.30 * s, -0.92, -0.10)), 'e': (0.90 * s, 0.10, -0.20), 'c': 4.0, 's': 10.0, 'ride': 0.0}
        near = {**far, 'a': ((0.88 if k < 2 else 0.80) * s, 2.35 if k in (0, 1) else (2.75 if k == 2 else 1.75), 1.55), 'p': _unit((-0.30 * s, 0.35, 0.80)), 'n': _unit((-0.45 * s, -0.25, -0.85)), 'c': 74.0, 's': 1.0}
        return far, near
    for k, late in order.items():
        far, near = drawn(k)
        per, f0 = 22.0, a - 6 + 11 * late
        arm(c, k, (f0, far), *[(f0 + per * i + dt, w, ease) for i in range(3) for dt, w, ease in ((11, near, 'in'), (per, far, 'smooth')) if f0 + per * i + dt < n - 6], (n, SHUT(k)), end=False)
    for k in (6, 7):
        arm(c, k, (a, {'c': 72.0}), (n, {'c': 72.0}), end=False)
    for k in FLOOR:
        arm(c, k, (a, {'c': 48.0, 's': 12.0}), (n, {'c': 48.0, 's': 12.0}), end=False)

    def layer(f, ch):
        g = held(f, a - 4, a + 8, n - 14, n)
        ch.add('hood', (2.0 * g * sin(0.29 * f), 5.0 * g * sin(0.21 * f), 4.0 * g * sin(0.25 * f + 1)))
        ch.add('hips', (0.02 * g * sin(0.29 * f), 0.03 * g * sin(0.29 * f + 1), 0.05 * g * sin(0.29 * f))).add('sweep', (4.0 * g * sin(0.21 * f), 3.0 * g * sin(0.31 * f)))
        ch.add('scale_hood', np.array([0.03, 0.03, 0.0]) * g * sin(0.36 * f)).add('capeL', (-5.0 * g, 9.0 * g + 4.0 * g * sin(0.33 * f))).add('capeR', (5.0 * g, 9.0 * g + 4.0 * g * sin(0.31 * f + 2)))
    c.layer(layer)
    return lives(c.mark(snd_maw=a - 2), much=lambda f: 1.0 - smooth(4, 16, f))


MAW = dict(hips=(0.0, -0.26, 0.02), hips_rot=(8.0, 0.0, 0.0), spine=(15.0, 0.0, 0.0), chest=(15.0, 0.0, 0.0), hood=(8.0, 0.0, 0.0), scale_hood=(1.24, 1.20, 1.05), bell=(-2.0,), sweep=(0.0, 9.0))


def SHUT(k):
    """Where each arm is as the maw gives over to what comes of it: drawn in about the hollow, the hands closed."""
    s = 1.0 if ROOTS[k][0] > 0 else -1.0
    a = {0: (1.05, 2.60, 1.70), 1: (-1.05, 2.60, 1.70), 2: (0.80, 3.05, 1.95), 3: (-0.92, 1.95, 1.75)}[k]
    return {'a': a, 'p': _unit((-0.45 * s, 0.70, 0.45)), 'n': _unit((-0.80 * s, -0.10, -0.55)), 'e': (0.95 * s, -0.25, -0.10), 'c': 86.0, 's': 0.0, 'ride': 0.0}


def burst():
    """And all its hands clap to, on the place; what is left of the sound goes round the hall."""
    m = MOVES['nyar_maw_burst']
    n, (a, b) = m['frames'], m['hit']['window']
    e = kit.rest()
    c = kit.Chaos('nyar_maw_burst', n, base=e)
    ways = dict(hips=[(14, (0, 0.10, -0.34)), (a, (0, -0.30, 0.16), 'in'), (b + 12, (0, -0.18, 0.06))], hips_rot=[(14, (-6, 0, 0)), (a, (14, 0, 0), 'in'), (b + 12, (8, 0, 0))],
                spine=[(14, (-2, 0, 0)), (a, (22, 0, 0), 'in'), (b + 14, (14, 0, 0))], chest=[(15, (0, 0, 0)), (a, (20, 0, 0), 'in'), (b + 15, (16, 0, 0))], hood=[(15, (-8, 0, 0)), (a + 1, (20, 0, 0), 'in'), (b + 16, (26, 0, 8))],
                scale_hood=[(14, (1.28, 1.24, 1.05)), (a, (0.86, 0.88, 0.98), 'in'), (b + 8, (1.05, 1.04, 1.0)), (b + 18, (1.0, 1.0, 1.0))], bell=[(14, (-4,)), (a + 3, (16,), 'out'), (b + 16, (3,))], sweep=[(14, (0, 4)), (a, (0, -14)), (b + 12, (0, 4))])
    for name, keys in ways.items():
        for f, v, *ease in [(0, MAW[name]), *keys, (n, e[name])]:
            c.key(f, *ease, **{name: np.ravel(np.asarray(v, float))})
    clap = {0: (0.30, 1.55, 2.62), 1: (-0.30, 1.50, 2.62), 2: (0.26, 1.98, 2.35), 3: (-0.28, 1.08, 2.38)}
    for k in (0, 1, 2, 3):
        s = 1.0 if ROOTS[k][0] > 0 else -1.0
        wide = {'a': tuple(np.asarray(_thrown(k, 0.15, 1.02)['a']) + [0.0, 0.0, 0.25]), 'p': _unit((0.70 * s, 0.50, 0.50)), 'n': _unit((-0.45 * s, -0.10, 0.88)), 'e': (0.7 * s, -0.4, -0.55), 'c': 2.0, 's': 13.0, 'ride': 0.0}
        shut = {'a': clap[k], 'p': _unit((-0.06 * s, 0.10, 0.99)), 'n': (-1.0 * s, 0.0, 0.0), 'e': (0.95 * s, 0.15, -0.1), 'c': 4.0, 's': 3.0, 'ride': 0.0}
        for f, w, ease in ((0, SHUT(k), 'cr'), (14 + (k % 2), wide, 'smooth'), (18, wide, 'smooth'), (a, shut, 'in'), (b + 2, {**shut, 'a': tuple(np.asarray(clap[k]) + [0.05 * s, 0.0, -0.05])}, 'smooth'), (b + 14 + 2 * k, {**shut, 'a': tuple(np.asarray(clap[k]) + [0.42 * s, 0.10, -0.55]), 'c': 26.0, 's': 6.0}, 'smooth'), (n, {}, 'smooth')):
            c.key(f, ease, **kit.put(k, {**REST[k], **{q: (v if np.ndim(v) else (v,)) for q, v in w.items()}}))
    for k in (6, 7, *FLOOR):
        was = {'c': 72.0} if k in (6, 7) else {'c': 48.0, 's': 12.0}
        for f, w in ((0, was), (12, {'c': 20.0}), (a, {'c': 64.0}), (b + 6, {'c': 58.0}), (n, {})):
            c.key(f, 'smooth', **kit.put(k, {**REST[k], **{q: (v,) for q, v in w.items()}}))

    def layer(f, ch):
        k = rung(f - a, 30, 8) if f >= a else 0.0
        ch.add('hood', (4.0 * k, 0.0, 3.0 * k)).add('capeL', (16.0 * k, -12.0 * k)).add('capeR', (-16.0 * k, -12.0 * k))
    c.layer(layer)
    struck(c, 'nyar_maw_burst').mark(snd_clap=a, snd_linen=a + 4)
    return lives(c, much=lambda f: smooth(b + 14, n, f))


def stars():
    """Every hand it can spare goes up to the ceiling, that is not there; and is turned over, and brings down what it was holding up."""
    m = MOVES['nyar_stars']
    n, on = m['frames'], m['marks']['frame']
    c = shot('nyar_stars', hips=[(on - 12, (0, 0.10, -0.16)), (on, (0, -0.16, 0.08), 'in'), (on + 18, (0, -0.10, 0.0))], hips_rot=[(on - 12, (-5, 0, 0)), (on, (7, 0, 0), 'in'), (on + 18, (5, 0, 0))],
             spine=[(on - 12, (-4, 0, 2)), (on, (14, 0, 0), 'in'), (on + 20, (11, 0, 0))], chest=[(on - 11, (-8, 0, 3)), (on + 1, (17, 0, 0), 'in'), (on + 20, (14, 0, 0))],
             hood=[(20, (-16, 0, -6)), (on - 10, (-26, 0, 6)), (on + 2, (22, 0, 0), 'in'), (on + 24, (20, 0, 10))], bell=[(on - 12, (2,)), (on + 3, (10,)), (on + 22, (1,))], sweep=[(on, (0, -8)), (on + 16, (0, 3))])
    up = {0: (1.35, 3.95, 0.95), 1: (-1.40, 3.85, 1.05), 2: (0.70, 4.05, 1.55), 3: (-1.20, 3.05, 1.35)}
    down_ = {0: (1.70, 1.75, 1.85), 1: (-1.75, 1.70, 1.80), 2: (0.95, 2.10, 2.35), 3: (-1.15, 1.30, 2.10)}
    for i, k in enumerate((0, 1, 2, 3)):
        s = 1.0 if ROOTS[k][0] > 0 else -1.0
        lifts = {'a': up[k], 'p': _unit((0.42 * s, 0.80, -0.30 if k < 2 else 0.35)), 'n': _unit((0.0, 0.55, 0.80)), 'e': (0.90 * s, -0.10, 0.30), 'c': 14.0, 's': 11.0, 'ride': 0.0}
        falls = {'a': down_[k], 'p': _unit((0.20 * s, -0.05, 0.97)), 'n': _unit((0.0, -0.97, 0.10)), 'e': (0.90 * s, 0.45, -0.20), 'c': 6.0, 's': 11.0, 'ride': 0.0}
        passes = {'a': tuple(0.5 * (np.asarray(up[k]) + REST[k]['a']) + [0.25 * s, 0.0, 0.35]), 'p': _unit((0.55 * s, 0.10, 0.80)), 'n': _unit((-0.50 * s, 0.45, 0.10)), 'e': (0.90 * s, 0.10, 0.0), 'c': 34.0, 'ride': 0.5}
        arm(c, k, (11 + i, passes, 'cr'), (on - 20 + 2 * i, lifts), (on - 9, {**lifts, 'a': tuple(np.asarray(up[k]) + [0.0, 0.14, -0.05]), 'c': 34.0}), (on + 2 + i, falls, 'in'), (on + 16 + 2 * i, {**falls, 'a': tuple(np.asarray(down_[k]) + [0.05 * s, -0.14, -0.05]), 'c': 22.0}))
    for k in (6, 7):
        arm(c, k, (on - 14, {'c': 64.0}), (on + 4, {'c': 12.0, 's': 10.0}))
    c.layer(lambda f, ch: ch.add('capeL', (9.0 * held(f, 14, on - 8, on - 4, on + 14), 0.0)).add('capeR', (-9.0 * held(f, 14, on - 8, on - 4, on + 14), 0.0)))
    return lives(c.mark(snd_linen=12, snd_stars=on), much=lambda f: 1.0 - 0.9 * held(f, 6, 20, on + 18, n - 4))


def fist():
    """All its hands make one fist. It is lifted a breath; and it falls."""
    m = MOVES['nyar_fist']
    a, b = m['hit']['window']
    c = shot('nyar_fist', hips=[(a - 18, (0, 0.05, -0.22)), (a - 7, (0, 0.10, -0.30)), (a, (0, -0.34, 0.34), 'in'), (b + 10, (0, -0.30, 0.28)), (b + 26, (0, -0.06, 0.0))], hips_rot=[(a - 10, (-6, 0, 0)), (a, (15, 0, 0), 'in'), (b + 12, (12, 0, 0))],
             spine=[(a - 10, (-6, 0, 0)), (a, (24, 0, 0), 'in'), (b + 12, (21, 0, 0))], chest=[(a - 10, (-6, 0, 0)), (a, (22, 0, 0), 'in'), (b + 13, (20, 0, 0))], hood=[(a - 10, (0, 0, -5)), (a + 1, (14, 0, 0), 'in'), (b + 14, (26, 0, 9))],
             sweep=[(a - 8, (0, 8)), (a, (0, -20)), (b + 10, (0, 5))], bell=[(a - 8, (0,)), (a + 3, (12,)), (b + 16, (2,))])
    # the knot they make: where each wrist is about its middle, and which way its fingers go into it
    knot = {0: ((0.38, 0.09, -0.20), (-0.72, -0.10, 0.66)), 1: ((-0.38, 0.08, -0.20), (0.72, -0.10, 0.66)), 2: ((0.21, 0.46, -0.32), (-0.30, -0.22, 0.90)), 3: ((-0.24, -0.30, -0.28), (0.24, 0.35, 0.88))}
    high, top, low = np.array([0.0, 3.75, 1.90]), np.array([0.0, 4.05, 1.55]), np.array([0.0, 0.62, 3.05])
    for i, (k, (off, way)) in enumerate(knot.items()):
        s = 1.0 if ROOTS[k][0] > 0 else -1.0
        on = np.array(off)
        palm = _unit(np.cross(np.cross(way, -on), way) + 1e-6)  # (toward the middle of it)
        shuts = {'a': tuple(high + on), 'p': _unit(way), 'n': palm, 'e': (0.95 * s, 0.05, 0.15), 'c': 82.0, 'd': (8.0, 0.0, 0.0, 0.0, 0.0, 0.0), 's': -2.0, 'ride': 0.0}
        falls = {**shuts, 'a': tuple(low + on * [1.0, 1.0, 0.8]), 'e': (0.90 * s, 0.45, -0.10)}
        arm(c, k, (a - 27 + 2 * i, {**shuts, 'a': tuple(high + on * [2.2, 1.5 if k == 2 else 2.2, 2.2]), 'c': 16.0, 's': 9.0}), (a - 17 + i, shuts), (a - 6, {**shuts, 'a': tuple(top + on)}), (a, falls, 'in'), (b + 9, {**falls, 'a': tuple(low + on * [1.0, 1.0, 0.8] + [0.0, 0.05, -0.02])}),
            (b + 20 + 2 * i, {**falls, 'a': tuple(low + on * 2.0 + [0.25 * s, 0.45, -0.75]), 'c': 34.0, 's': 6.0}))
    c.layer(lambda f, ch: [ch.add(f'a{k}', np.array([0.010 * sin(2.1 * f + k), 0.012 * sin(1.7 * f + 2 * k), 0.0]) * held(f, a - 16, a - 10, a - 4, a)) for k in knot] and None)
    c.layer(lambda f, ch: ch.add('hood', (5.0 * rung(f - a, 24, 7) if f >= a else 0.0, 0.0, 0.0)).add('hips', (0.0, 0.05 * rung(f - a, 24, 7) if f >= a else 0.0, 0.0)))
    struck(c, 'nyar_fist').mark(snd_linen=a - 22, snd_hands=a - 17, snd_fist=a)
    return lives(c, much=lambda f: 1.0 - held(f, 4, 16, b + 20, c.frames - 3), floor=0.5)


def clips(sk, mod):
    return [chaos(), grip(), howl(), maw(), burst(), stars(), fist()]
