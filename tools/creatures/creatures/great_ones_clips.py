"""
The Great One's carried clips (docs/creature_models/great_ones.md). The dancer first: gods who "dance reminiscently on the summit under a clear
moon" and "will prance and jump with antique mirth". It stands on the balls of its feet and sways as if it still heard the measure, one hand
and then the other going up through the air of its own accord, and once in the round it rises on its toes and makes the ring of the old dance
with its arms; it walks on one line, and in haste it prances, each step a leap. From half its life it is "falling into the sky": it rides the
air with its feet hanging, is tugged at by the left wrist, and looks down on whoever stands there. What both phases play is made for each
(`staged`); its blows are great_ones_blows.py, its wounds and what befalls it great_ones_fall.py.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import biped
import great_ones as made
import great_ones_feet as feet
from great_ones_feet import Tread
from great_ones_ways import aired, arms, elbows, face, hand, lived, palms, smooth, staged, strung
from keykit import Clip


def swung(s, forward, out=0.0):
    return biped.swung(made, s, forward, out)


def _still(c):
    for s in 'LR':
        c.plant('ball' + s, 0, c.frames)
    return c


def _hang(s):
    return np.array(made.HANG[s], float)


# ---- standing

def idle_dancer(sk, mod):
    """It sways to a measure it alone hears, the weight gone from one leg to the other; the left hand floats up and is looked after, and sinks;
    and it rises on its toes and makes the dance's ring before it, turns in it a little one way and the other, and comes down. Between the
    two it only sways, and is mostly where it stands (what a blow is held to between its moves: tests/hurtShapes.test.ts)."""
    n = 640
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    L, R = _hang('L'), _hang('R')
    floats = palms(mod, sk, {**arms(L=(0.86, -0.42, 0.30)), **elbows(L=(0.55, -0.65, -0.45)), 'chest': (-2, 5, 2), 'head': (-2, 12, 3), 'clavL': (0, 0, 7),
                             **hand('L', fingers=(-36, -26, -16, -8), thumb=2)}, L=((0.15, -0.9, 0.35), (0.85, 0.35, 0.3)))
    turned = palms(mod, sk, {**floats, **arms(L=(0.90, -0.24, 0.34)), 'head': (-5, 15, 3), 'clavL': (0, 0, 9), **hand('L', fingers=(-40, -32, -24, -16), thumb=0)},
                   L=((0.05, 0.85, 0.35), (0.85, 0.2, 0.4)))
    sinks = palms(mod, sk, {**floats, **arms(L=(0.72, -0.86, 0.22)), 'head': (3, 6, 1), 'clavL': (0, 0, 3), **hand('L', fingers=(-14, -6, 0, 4), thumb=8)},
                  L=((-0.35, -0.7, 0.2), (0.7, -0.65, 0.2)))
    out = palms(mod, sk, {**arms(L=(1.10, 0.16, 0.34), R=(0.30, -0.38, 1.02)), **elbows(L=(0.3, -0.5, -0.8), R=(0.9, -0.4, -0.2)), 'hips': (0.0, 0.045, 0.01),
                          'hips_rot': (-1, 0, -1.5), 'spine': (-1, 0, 0), 'chest': (-4, 0, 1), 'neck': (-3, 0, 0), 'head': (-4, 0, 0), 'clavL': (0, 0, 8),
                          'clavR': (0, 0, -6), 'tipL': (12.0,), 'tipR': (14.0,), **hand('L', fingers=(-34, -24, -16, -20), thumb=2),
                          **hand('R', fingers=(-34, -24, -16, -20), thumb=2)},
                L=((0.1, -0.8, 0.6), (1.0, 0.1, 0.2)), R=((0.5, 0.2, -0.8), (0.6, 0.2, 0.8)))  # (the left goes up by the side, the right before it)
    ring = palms(mod, sk, {**out, **arms(L=(0.210, 1.19, 0.19), R=(0.195, 1.21, 0.08)), **elbows(L=(1.0, 0.0, -0.15), R=(1.0, 0.0, -0.15)), 'hips': (0.0, 0.085, 0.02),
                           'spine': (-2, 0, 0), 'chest': (-5, 0, 1), 'head': (-7, 0, 0), 'clavL': (0, 0, 14), 'clavR': (0, 0, -14), 'tipL': (22.0,), 'tipR': (24.0,)},
                 L=((-0.5, -0.8, 0.2), (-0.8, 0.5, 0.1)), R=((0.5, -0.8, 0.2), (0.8, 0.5, 0.1)))  # the ring of the old dance, held over the crown
    way = lambda m: {**ring, 'hips_rot': (-1, 8 * m, 2 * m), 'spine': (-2, 5 * m, 2 * m), 'chest': (-5, 11 * m, 5 * m), 'head': (-5, -9 * m, 6 * m),  # noqa: E731
                     'hangL': ring['hangL'] + [-0.07 * m, 0.0, 0.05 * m], 'hangR': ring['hangR'] + [-0.07 * m, 0.0, -0.05 * m], 'hips': (0.040 * m, 0.095, 0.02)}
    opens = palms(mod, sk, {**out, **arms(L=(0.26, -0.44, 1.02), R=(1.04, -0.26, 0.44)), **elbows(L=(0.9, -0.4, -0.2), R=(0.3, -0.5, -0.8)),
                            'hips': (0.0, 0.02, 0.0), 'tipL': (8.0,), 'tipR': (8.0,), 'chest': (-1, 0, 0),
                            'head': (2, 0, 0), 'clavL': (0, 0, 2), 'clavR': (0, 0, -2)}, L=((-0.4, 0.7, -0.5), (-0.5, 0.2, 0.8)), R=((0.0, -0.95, 0.2), (-0.9, -0.2, 0.3)))
    rest = {k: np.atleast_1d(np.asarray(c.base[k], float)) if k in c.base else np.zeros(3) for k in {**floats, **ring}}
    for k in made.CARRIED[0]:
        rest[k] = np.zeros(3)
    beats = [(0, 'smooth', rest), (84, 'linear', rest), (138, 'smooth', floats), (166, 'smooth', turned), (206, 'smooth', sinks), (244, 'smooth', rest),
             (346, 'linear', rest), (374, 'smooth', out), (404, 'smooth', ring), (436, 'smooth', way(1.0)), (472, 'smooth', way(-1.0)), (506, 'smooth', opens),
             (542, 'smooth', rest)]
    late = {'head': 6, 'neck': 4, 'chest': 3, 'spine': 2, 'wristL': 5, 'wristR': 8, 'fingersL': 8, 'fingersR': 11, 'thumbL': 7, 'thumbR': 9, 'hangR': 5, 'elbowR': 5}
    for f, ease, pose in beats:
        for k, v in pose.items():
            c.key((f + (late.get(k, 0) if 84 < f < 542 else 0)) % n, ease=ease, **{k: np.atleast_1d(np.asarray(v, float))})
    c.key(0, morph_mirth=(0.35,))
    c.key(424, ease='smooth', morph_mirth=(0.95,))
    c.key(472, ease='linear', morph_mirth=(0.95,))
    c.key(526, ease='smooth', morph_mirth=(0.35,))

    def sways(f, ch):
        a = tau * f / n
        s = lambda beats_, off=0.0: sin(beats_ * a + off)  # noqa: E731
        ch.add('hips', (0.040 * s(4), -0.010 - 0.012 * cos(8 * a), 0.014 * s(4, 1.3)))
        ch.add('hips_rot', (0.6 * s(4, 1.6), 1.8 * s(4, -0.6), 1.8 * s(4, 0.1)))
        ch.add('spine', (0.7 * s(4, 1.0), -1.2 * s(4, -0.9), -1.9 * s(4, -0.35)))
        ch.add('chest', (0.9 * s(4, 0.6), -1.6 * s(4, -1.2), -2.1 * s(4, -0.75)))
        ch.add('neck', (0.0, 0.8 * s(4, -1.4), 1.2 * s(4, -1.1)))
        ch.add('head', (0.8 * s(8, 0.3), 1.0 * s(4, -1.7), 1.7 * s(4, -1.45)))
        ch.add('tipL', (3.0 + 3.0 * s(4, 0.4),))
        ch.add('tipR', (2.4 - 2.4 * s(4, 0.2),))
        ch.add('hangL', (0.030 * s(4, -0.9), 0.014 * s(4, -0.4), 0.026 * s(4, -1.4)))
        ch.add('hangR', (0.026 * s(4, -1.3), 0.022 * s(4, -1.0), 0.024 * s(4, -1.8)))
    c.layer(sways)
    return _still(lived(aired(c, 10), mod))


def idle_fallen(sk, mod):
    """It rides the air under the sky that has hold of it. It is tugged up by the left wrist, the shoulder and the breast after it and the
    legs swung out behind, and let down again; and it bends its face on whoever stands there, to one side and then the other, and spreads its
    hand over them. (Between the two it only rides, as the dancer only sways.)"""
    n = 560
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    tugged = palms(mod, sk, {**arms(L=(0.44, 0.98, 0.02), R=(0.80, -0.70, 0.30)), 'hips': (0.03, 0.13, -0.02), 'hips_rot': (2, 4, 5), 'spine': (-3, 0, 3),
                             'chest': (-6, 3, 6), 'neck': (-3, 5, 2), 'head': (-10, 12, 5), 'clavL': (0, 0, 8), 'clavR': (0, 0, -3), 'printL': _print('L', 0.02, 0.10, -0.16),
                             'printR': _print('R', -0.02, 0.10, -0.24), 'tipL': (48.0,), 'tipR': (54.0,), **hand('L', fingers=(-20, -10, 0, -6), thumb=10)},
                   L=((0.15, 0.2, 0.95), (0.2, 0.97, 0.0)), R=((0.2, -0.9, 0.3), (-0.75, -0.3, 0.55)))
    let = {'hips': (0.0, -0.045, 0.01), 'hips_rot': (-2, 0, -1), 'chest': (3, 0, -1), 'head': (3, 0, 0), 'printL': _print('L', 0.0, -0.02, 0.07),
           'printR': _print('R', 0.0, -0.05, 0.09)}
    down = lambda m: {**palms(mod, sk,
                              {**arms(R=(0.50 - 0.34 * m, -0.52, 0.86)), 'hips_rot': (4, 7 * m, -2 * m), 'spine': (3, 4 * m, 0), 'chest': (6, 8 * m, -2 * m),
                                'neck': (3, 5 * m, 0),  # noqa: E731
                                        'head': (6, 13 * m, -5 * m), 'hips': (0.02 * m, -0.01, 0.05), **hand('R', fingers=(-42, -34, -30, -36), thumb=-4, spread=8)},
                               R=((0.0, -0.95, 0.25), (0.1, -0.1, 1.0)))}
    used = {**tugged, **let, **down(1.0)}
    rest = {k: np.atleast_1d(np.asarray(c.base[k], float)) if k in c.base and k not in made.CARRIED[1] else np.zeros(3) for k in used}
    beats = [(0, 'smooth', rest), (74, 'linear', rest), (108, 'out', {**rest, **tugged}), (140, 'linear', {**rest, **tugged, 'hips': (0.03, 0.15, -0.03)}),
             (176, 'smooth', {**rest, **let}), (212, 'smooth', rest), (300, 'linear', rest), (344, 'smooth', {**rest, **down(0.75)}), (380, 'linear', {**rest, **down(0.85)}),
             (432, 'smooth', {**rest, **down(-0.75)}), (456, 'linear', {**rest, **down(-0.85)}), (494, 'smooth', rest)]
    late = {'head': 7, 'neck': 5, 'chest': 4, 'spine': 2, 'wristL': 3, 'wristR': 8, 'fingersL': 6, 'fingersR': 12, 'spreadR': 10, 'thumbR': 9, 'hangR': 6,
            'printL': 9, 'printR': 14, 'tipL': 10,
            'tipR': 16}
    for f, ease, pose in beats:
        for k, v in pose.items():
            c.key((f + (late.get(k, 0) if 74 < f < 494 else 0)) % n, ease=ease, **{k: np.atleast_1d(np.asarray(v, float))})
    return lived(aired(c, 8), mod)


def _print(s, out, up, ahead):
    """A foot's place in the air, so far from where it hangs as it is carried."""
    return np.array(made.FEET[1][s][0]) + [out if s == 'L' else -abs(out), up, ahead]


# ---- going

def _treading(u, ch, swing):
    """On one line, as a dancer goes on: over each foot in turn and up on it, the breast carried level, the hands left a little behind."""
    a = tau * u
    ch.add('hips', (0.052 * sin(a - 0.25), -0.050 + 0.034 * cos(2 * (a - 0.29 * tau)), 0.02))
    ch.add('hips_rot', (1.0, -7.0 * cos(a - 0.1), 3.0 * sin(a - 0.25)))
    ch.add('spine', (0.6 * cos(2 * a), 3.5 * cos(a - 0.3), -2.6 * sin(a - 0.55)))
    ch.add('chest', (-1.0 + 1.0 * cos(2 * a - 0.5), 5.0 * cos(a - 0.5), -2.6 * sin(a - 0.9)))
    ch.add('neck', (0.0, -1.5 * cos(a - 0.9), 1.4 * sin(a - 1.2)))
    ch.add('head', (-1.0 + 1.0 * cos(2 * a - 1.0), -2.5 * cos(a - 1.1), 2.2 * sin(a - 1.6)))
    ch.add('hangL', swung('L', -3.0 - 13.0 * cos(a - 0.35), 5.0 + 3.0 * sin(a - 1.1)))
    ch.add('hangR', swung('R', 1.0 + 10.0 * cos(a - 0.6), 3.0 - 3.0 * sin(a - 1.5)))
    ch.add('wristL', (-4.0 + 12.0 * sin(a - 1.4), 0.0, 3.0 * sin(a - 0.8)))
    ch.add('wristR', (-2.0 - 10.0 * sin(a - 1.8), 0.0, -3.0 * sin(a - 1.2)))
    for s, seed in (('L', 0.0), ('R', 2.9)):
        ch['fingers' + s] = ch.v('fingers' + s, np.zeros(4)) + np.array([8.0 * sin(a - 2.0 - 0.55 * i + seed) for i in range(4)])
    ch['wind'] = np.array([0.10 * sin(a - 0.6), 0.0, -0.20 - 0.05 * cos(2 * a)])
    ch['morph_breath'] = np.array([0.45 + 0.35 * sin(a)])
    ch['morph_mirth'] = np.array([0.45])


walk = feet.gait('walk', 84, 2.20, {'L': Tread(0.0, 0.58, 0.20, ahead=0.12, line=0.45, strike=20, low=-5, push=30, hang=40, yaw=9),
                                    'R': Tread(0.5, 0.58, 0.20, ahead=0.12, line=0.45, strike=20, low=-5, push=30, hang=40, yaw=-9)}, _treading)


def _prancing(u, ch, swing):
    """"Prance and jump with antique mirth": from foot to foot by leaps, the knee thrown up before it and the other leg left long behind; the
    arms go up with it, one side and then the other, and the head is tossed."""
    a = tau * u
    leap = -cos(2 * (a - 0.15 * tau))  # (the middle of a leap 1, the weight on a foot -1)
    ch.add('hips', (0.030 * sin(a - 0.3), 0.010 + 0.170 * leap, 0.04))
    ch.add('hips_rot', (2.0 - 3.0 * leap, -12.0 * cos(a), 4.0 * sin(a - 0.3)))
    ch.add('spine', (-2.0 + 3.0 * cos(2 * a - 2.4), 6.0 * cos(a - 0.2), -3.0 * sin(a - 0.5)))
    ch.add('chest', (-5.0 + 4.0 * cos(2 * a - 2.8), 10.0 * cos(a - 0.35), -4.0 * sin(a - 0.8)))
    ch.add('neck', (-2.0 + 2.0 * cos(2 * a - 3.2), -3.0 * cos(a - 0.6), 2.0 * sin(a - 1.0)))
    ch.add('head', (-7.0 + 5.0 * cos(2 * a - 3.6), -6.0 * cos(a - 0.9), 7.0 * sin(a - 1.2)))
    left, right = 0.5 + 0.5 * cos(a - 0.85 * tau), 0.5 + 0.5 * cos(a - 0.35 * tau)  # (each arm up on the leap from the foot of its own side, the other before it)
    ch.add('clavL', (0.0, 0.0, 12.0 * left))
    ch.add('clavR', (0.0, 0.0, -14.0 * right))
    for s, m, up, base in (('L', 1.0, left, made.HUNG[0]['L']), ('R', -1.0, right, made.HUNG[0]['R'])):
        high, low = np.array([0.66 * m, 0.98, 0.22]), np.array([0.66 * m, -0.62, 0.82])  # (up and out; low and before it)
        side = np.array([0.34 * m, 0.0, -0.10]) * sin(np.pi * up)  # (from one to the other by the side)
        ch['hang' + s] = low + (high - low) * up + side
        ch['elbow' + s] = np.array([0.85 * m, -0.45 - 0.15 * up, -0.45])
        late = 0.5 + 0.5 * cos(a - (0.85 if s == 'L' else 0.35) * tau - 0.7)
        ch['wrist' + s] = np.array([-26.0 + 44.0 * late, 0.0, m * (14.0 - 10.0 * late)])
    for s, seed in (('L', 0.0), ('R', 3.1)):
        ch['fingers' + s] = ch.v('fingers' + s, np.zeros(4)) + np.array([12.0 * sin(a - 2.1 - 0.5 * i + seed) for i in range(4)])
    ch['wind'] = np.array([0.0, 0.10 * sin(2 * a - 1.4), -0.42 - 0.10 * cos(2 * a - 0.8)])
    ch['jaw'] = np.array([3.0 + 2.0 * sin(2 * a), 0.0, 0.0])
    ch['morph_breath'] = np.array([0.5 + 0.45 * sin(2 * a)])
    ch['morph_mirth'] = np.array([1.0])


prance = feet.gait('run', 66, 3.80, {'L': Tread(0.0, 0.29, 0.74, ahead=0.04, line=0.35, strike=30, low=-10, push=46, hang=54, yaw=8),
                                     'R': Tread(0.5, 0.29, 0.74, ahead=0.04, line=0.35, strike=30, low=-10, push=46, hang=54, yaw=-8)}, _prancing)


def _floating(name, frames, stride, lean, haste):
    """The god that has left the ground goes over it on the air: leaning on it, the legs hung behind and treading it slowly."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=mod.base(sk))

        def layer(f, ch):
            a = tau * f / frames
            ch.add('hips', (0.030 * sin(a), 0.040 + 0.045 * haste + 0.045 * cos(a - 0.4), 0.02))
            ch.add('hips_rot', (lean + 2.0 * cos(a), -4.0 * sin(a - 0.3), 3.0 * sin(a)))
            ch.add('spine', (0.2 * lean + 1.0 * cos(a - 0.4), 2.0 * sin(a - 0.6), -2.0 * sin(a - 0.5)))
            ch.add('chest', (-0.15 * lean + 2.0 * cos(a - 0.7), 3.0 * sin(a - 0.9), -2.6 * sin(a - 0.9)))
            ch.add('neck', (-0.40 * lean, -1.0 * sin(a - 1.2), 1.0 * sin(a - 1.2)))
            ch.add('head', (-0.55 * lean + 1.6 * cos(a - 1.4), -1.6 * sin(a - 1.4), 1.8 * sin(a - 1.6)))
            ch.add('hangL', (0.10 * haste + 0.05 * sin(a - 0.8), 0.06 * cos(a - 1.0) - 0.20 * haste, -0.30 * haste - 0.06 * sin(a - 0.6)))
            ch.add('hangR', (0.04 * sin(a - 1.2), 0.16 * haste + 0.05 * cos(a - 1.5), 0.24 * haste + 0.05 * sin(a - 1.0)))
            ch.add('wristL', (6.0 * sin(a - 1.8), 0.0, 4.0 * sin(a - 1.0)))
            ch.add('wristR', (6.0 * sin(a - 2.2), 0.0, -4.0 * sin(a - 1.5)))
            for s, m, off in (('L', 1.0, 0.0), ('R', -1.0, 3.1)):  # (each leg let forward through the air and drawn back, the foot hanging from it)
                k = sin(a + off)
                ch.add('print' + s, (0.0, 0.05 + 0.10 * haste + 0.10 * cos(a + off), -0.10 - 0.26 * haste + 0.24 * k))
                ch.add('tip' + s, (8.0 * haste - 10.0 * sin(a + off - 0.8),))
                ch.add('bow' + s, (0.05, 0.0))
                ch['fingers' + s] = ch.v('fingers' + s, np.zeros(4)) + np.array([7.0 * sin(a - 0.7 * i + off) for i in range(4)])
            ch['wind'] = np.array([0.12 * sin(a - 0.5), 0.0, -0.55 - 0.85 * haste])
            ch['morph_breath'] = np.array([0.3 + 0.3 * sin(a)])
        c.layer(layer)
        return aired(c, 2)
    make.__name__ = name
    return make


glide = _floating('walk', 120, 2.80, 7.0, 0.0)
fly = _floating('run', 96, 3.60, 17.0, 1.0)


# ---- round

def _pivoting(u, ch, swing):
    """A dancer's turn: the eyes and the head are there first and wait, the breast comes round after them and the hips after the breast, the
    arms carried round open."""
    a = tau * u
    ch.add('hips', (0.040 * sin(a), 0.014 + 0.036 * cos(2 * a), 0.0))
    ch.add('hips_rot', (0.0, -4.0 + 4.0 * sin(2 * a), 2.4 * sin(a - 0.2)))
    ch.add('spine', (0.0, 3.0 + 2.0 * sin(2 * a - 0.5), -1.6 * sin(a - 0.5)))
    ch.add('chest', (-1.0 + 1.0 * cos(2 * a), 6.0 + 3.0 * sin(2 * a - 0.9), -2.2 * sin(a - 0.8)))
    ch.add('neck', (0.0, 5.0 + 2.0 * sin(2 * a - 0.2), 1.2 * sin(a - 1.1)))
    ch.add('head', (-1.0, 11.0 + 6.0 * sin(2 * a + 0.4), 2.4 * sin(a - 1.4)))
    ch.add('hangL', (0.24 + 0.04 * sin(a - 0.6), 0.24 + 0.04 * sin(2 * a - 1.0), -0.10 + 0.05 * sin(a)))
    ch.add('hangR', (-0.12 - 0.04 * sin(a - 1.0), 0.10 + 0.04 * sin(2 * a - 1.6), 0.12 + 0.05 * sin(a - 0.7)))
    ch.add('wristL', (4.0 + 8.0 * sin(2 * a - 1.8), 0.0, 4.0 * sin(a)))
    ch.add('wristR', (-4.0 + 8.0 * sin(2 * a - 2.4), 0.0, -4.0 * sin(a)))
    for s, seed in (('L', 0.0), ('R', 2.6)):
        ch['fingers' + s] = ch.v('fingers' + s, np.zeros(4)) + np.array([7.0 * sin(a - 2.2 - 0.6 * i + seed) for i in range(4)])
    ch['bell'], ch['spin'] = np.array([2.0 + 1.5 * sin(2 * a), 3.0 + 2.5 * sin(2 * a - 0.8)]), np.array([0.34 + 0.14 * sin(2 * a - 0.6), 0.10])
    ch['morph_breath'] = np.array([0.5 + 0.3 * sin(a)])


pivot = feet.turn('turn', 60, 0.90,
                  {'L': Tread(0.0, 0.60, 0.10, strike=20, low=2, push=26, hang=36), 'R': Tread(0.5, 0.60, 0.10, strike=20, low=2, push=26, hang=36)}, _pivoting)


def wheel(sk, mod):
    """Hung in the air it comes round as a thing on a cord does: the head first, the legs swung out after all the rest."""
    c = Clip('turn', 72, loop=True, stride=0.90, base=mod.base(sk))

    def layer(f, ch):
        a = tau * f / 72
        ch.add('hips', (0.020 * sin(a), 0.030 + 0.030 * cos(a), 0.0))
        ch.add('hips_rot', (1.5 * sin(a), -5.0 + 2.0 * sin(a), -3.0 + 1.5 * cos(a)))
        ch.add('spine', (0.0, 3.0 + 1.5 * sin(a - 0.4), 1.0 * sin(a - 0.4)))
        ch.add('chest', (1.0 * sin(a - 0.6), 6.0 + 2.0 * sin(a - 0.7), 1.6 * sin(a - 0.8)))
        ch.add('neck', (0.0, 5.0 + 1.5 * sin(a - 1.0), 0.0))
        ch.add('head', (1.5 * sin(a - 1.2), 10.0 + 4.0 * sin(a - 1.3), 2.0 * sin(a - 1.5)))
        ch.add('hangL', (0.05 * sin(a - 0.8), 0.05 * cos(a - 0.8), -0.10 + 0.04 * sin(a)))
        ch.add('hangR', (0.10 + 0.05 * sin(a - 1.2), 0.05 * cos(a - 1.4), 0.06 * sin(a - 0.5)))
        ch.add('wristL', (6.0 * sin(a - 1.8), 0.0, 0.0))
        ch.add('wristR', (6.0 * sin(a - 2.3), 0.0, 0.0))
        for s, m, off in (('L', 1.0, 0.0), ('R', -1.0, 2.4)):
            ch.add('print' + s, (-0.14 + 0.03 * sin(a + off), 0.03 + 0.04 * cos(a + off), -0.08 + 0.05 * sin(a + off - 0.6)))
            ch.add('tip' + s, (4.0 * sin(a + off - 1.0),))
            ch['fingers' + s] = ch.v('fingers' + s, np.zeros(4)) + np.array([6.0 * sin(a - 0.7 * i + off) for i in range(4)])
        ch['spin'] = np.array([0.50 + 0.10 * sin(a), 0.16])
        ch['morph_breath'] = np.array([0.4 + 0.3 * sin(a)])
    c.layer(layer)
    return aired(c, 1)


# ---- its voice

def speak(sk, mod):
    """Its mouth to its words (a loop laid over whatever plays while it speaks): "the voices of earth's gods are high and wild"; the lips
    rounded on them, the long head carried on them from side to side."""
    n = 96
    c = Clip('speak', n, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / n
        opened = max(0.0, sin(tau * k * 5.0)) ** 1.3 * (0.62 + 0.38 * sin(tau * k * 2.0 + 0.4))
        rounded = max(0.0, sin(tau * k * 3.0 - 0.7)) ** 1.5
        ch['jaw'] = np.array([12.0 * opened + 1.6 * rounded, 0.0, 0.0])
        ch['morph_round'] = np.array([0.75 * rounded])
        ch.add('chest', (-1.4 * sin(tau * k), 0.0, 1.0 * (sin(tau * k + 0.5) - sin(0.5))))
        ch.add('neck', (-2.0 * sin(tau * k), 0.0, 1.4 * (sin(tau * k + 0.7) - sin(0.7))))
        ch.add('head', (-3.6 * (sin(tau * k - 0.4) + sin(0.4)), 3.4 * sin(tau * k * 2.0), 3.4 * (sin(tau * k + 0.9) - sin(0.9))))
    c.layer(mouth)
    return c


def _named(make, name):
    make.__name__ = name
    return make


def clips(sk, mod):
    """Every clip of its: what both phases play made for each (`<clip>@1`: the god in the sky), what one of them alone plays made for it."""
    import great_ones_blows as blows
    import great_ones_fall as fall
    dancer = [_named(m, n) for m, n in ((idle_dancer, 'idle'), (walk, 'walk'), (prance, 'run'), (pivot, 'turn'), (speak, 'speak'))]
    dancer += [*fall.wounds(0), fall.stagger_dancer, fall.arrive, fall.phase, *blows.danced()]
    fallen = [_named(m, n) for m, n in ((idle_fallen, 'idle'), (glide, 'walk'), (fly, 'run'), (wheel, 'turn'))]
    fallen += [*fall.wounds(1), fall.stagger_fallen, *blows.fallen()]
    out = [staged(make, 0)(sk, mod) for make in dancer]
    out += [staged(make, 1, True)(sk, mod) for make in fallen]
    return out + [staged(make, 1)(sk, mod) for make in (fall.death, blows.stars, blows.glance)]
