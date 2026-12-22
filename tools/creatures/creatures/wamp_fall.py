"""
The wamp's stagger and its death (docs/creature_models/wamp.md: "on death the legs fold under it"). Staggered, it is knocked back off its
front webs and buckles over its right side, the webs snatched up and slapped down again wherever they find ground, the mouth gaping, and
comes up shaking its head. Killed, it is lifted stiff on spread webs, its mouth agape; the legs give way one after another, the webs
skidding in under it, and it comes down on them, the knees fallen out along the ground; every web curls shut like a dead spider's foot,
the last air goes out of the throat, one hind web twitches, and it lies. Invented to fit: the tale has no death of a wamp.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Clip

import wamp_legs as legs
from wamp_clips import GAME, SIDES, alive, bump, rest, smooth, swell, swung

SCRABBLE = {'R': (1, 9, 0.12), 'L1': (3, 11, 0.10), 'R3': (5, 13, 0.09), 'L': (8, 16, 0.10), 'R1': (10, 18, 0.10), 'L3': (13, 21, 0.08),
            'R2': (16, 24, 0.07), 'L2': (19, 27, 0.07)}  # stagger: each web lifted, down again, how high


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    c = Clip('stagger', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    c.key(0, **r)
    c.key(4, ease='out', **dict(r, hips=(0.020, 0.010, -0.095), hips_rot=(-12, 6, 6), spine=(-5, 4, 0), chest=(-7, 6, 3), head=(-15, -12, 9),
                                jaw=jaw(28), throat=(8, 0, 0)))
    c.key(11, ease='smooth', **dict(r, hips=(-0.060, -0.060, -0.080), hips_rot=(5, -7, -10), spine=(4, -4, 0), chest=(3, -6, -4), head=(9, 12, -10),
                                    jaw=jaw(12), throat=(-8, 0, 0)))
    c.key(18, ease='smooth', **dict(r, hips=(0.030, -0.030, -0.035), hips_rot=(-3, 5, 6), spine=(-1, 2, 0), chest=(-2, 4, 2), head=(-6, -11, 9),
                                    jaw=jaw(8), throat=(4, 0, 0)))
    c.key(25, ease='smooth', **dict(r, hips=(-0.010, -0.014, -0.010), hips_rot=(1, -2, -2), chest=(1, -2, 0), head=(3, 6, -6), jaw=jaw(3)))
    c.key(f, ease='smooth', **r)

    def scrabble(fr, ch):
        for s, (up, down, high) in SCRABBLE.items():
            t = (fr - up) / (down - up)
            if 0.0 < t < 1.0:
                o = legs.sign(s)
                e = bump(t, 0.0, 1.0)
                ch.add('foot' + s, (0.04 * o * e, high * e, -0.05 * e))
                swung(ch, t, s, 1.15)
    c.layer(scrabble)
    c.layer(alive(f, 1.2, 0.8, beat=14.0))
    return c


#  each leg as it is folded: its ankle out to its own side of the middle, up and ahead; its web's roll; its knee's way; when it gives way
FOLDED = {'L': (0.215, 0.060, 0.510, 16.0, (1.0, -0.90, -0.50), 17.0), 'L1': (0.000, 0.050, 0.280, -10.0, (1.0, -0.60, -0.20), 14.0),
          'L2': (0.050, 0.052, -0.300, 18.0, (1.0, -0.70, 0.10), 19.0), 'L3': (0.190, 0.060, -0.600, -8.0, (1.0, -0.90, 0.45), 15.5),
          'R': (0.165, 0.055, 0.440, -12.0, (1.0, -0.60, -0.30), 13.0), 'R1': (0.300, 0.060, 0.360, 20.0, (1.0, -0.45, -0.55), 18.0),
          'R2': (-0.010, 0.050, 0.075, 12.0, (1.0, -0.50, -0.30), 16.0), 'R3': (0.160, 0.060, -0.560, 10.0, (1.0, -0.90, 0.50), 20.0)}


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    c = Clip('death', f, base=mod.base(sk))
    r = rest(c.base)
    jaw = lambda a: r['jaw'] + [a, 0.0, 0.0]  # noqa: E731
    trunk = lambda **k: {n: k.get(n, r[n]) for n in ('hips', 'hips_rot', 'spine', 'chest', 'head', 'snout', 'jaw', 'throat')}  # noqa: E731
    c.key(0, **trunk())
    c.key(5, ease='out', **trunk(hips=(0.0, 0.050, -0.045), hips_rot=(-11, 4, 4), spine=(-5, 2, 0), chest=(-6, 4, 2), head=(-16, 9, 7), jaw=jaw(38), throat=(6, 0, 0)))
    c.key(13, ease='smooth', **trunk(hips=(0.010, 0.040, -0.030), hips_rot=(-7, 2, -4), spine=(-3, 0, 0), chest=(-5, 0, -2), head=(-20, -7, -8), jaw=jaw(30)))
    c.key(20, ease='smooth', **trunk(hips=(-0.030, -0.030, 0.010), hips_rot=(5, -5, -9), spine=(1, -2, 0), chest=(2, -3, -2), head=(-8, -9, 4), jaw=jaw(20), throat=(4, 0, 0)))
    c.key(28, ease='in', **trunk(hips=(0.010, -0.122, 0.014), hips_rot=(4, -3, 5), spine=(3, 0, 0), chest=(3, 0, 0), head=(6, -4, 2), jaw=jaw(6), throat=(-6, 0, 0)))
    c.key(33, ease='out', **trunk(hips=(0.010, -0.108, 0.016), hips_rot=(1, -3, 1), spine=(-1, 0, 0), chest=(-1, 0, 0), head=(-4, -5, -3), jaw=jaw(16), throat=(-2, 0, 0)))
    c.key(39, ease='in', **trunk(hips=(0.012, -0.124, 0.018), hips_rot=(3, -4, 4), spine=(3, -1, 0), chest=(3, -2, 1), head=(7, -7, 4), jaw=jaw(5), throat=(-8, 0, 0)))
    c.key(56, ease='smooth', **trunk(hips=(0.016, -0.127, 0.018), hips_rot=(3, -5, 6), spine=(3, -2, 1), chest=(3, -4, 2), head=(6, -12, 8), jaw=jaw(7), throat=(-10, 0, 0)))
    c.key(f, ease='smooth', **trunk(hips=(0.018, -0.130, 0.018), hips_rot=(3, -5, 7), spine=(3, -2, 1), chest=(3, -4, 2), head=(6, -13, 10), jaw=jaw(8), throat=(-12, 0, 0)))

    def fold(fr, ch):
        """The legs: stiffened and spread at the blow, then giving way one after another, the webs skidding in under it as the trunk
        comes down on them and the knees going over outward; and then the webs curling shut."""
        for i, s in enumerate(SIDES):
            o = legs.sign(s)
            x, y, z, roll, knee, gives = FOLDED[s]
            t = smooth(gives, gives + 13.0, fr)
            shut = smooth(gives + 14.0, gives + 46.0 + 1.5 * i, fr)
            stiff = bump(fr, 1, 24)
            at = r['foot' + s] + [o * 0.035 * stiff, 0.0, 0.0]
            home = np.array([o * x, y, z])
            ch['foot' + s] = at + (home - at) * t + [0.0, 0.02 * np.sin(np.pi * t), 0.0]
            ch['foot' + s + '_rot'] = np.array([12.0 * bump(t, 0.0, 1.0) - 14.0 * t, 0.0, roll * t])
            ch['cup' + s] = np.array([74.0 * shut + 14.0 * bump(t, 0.0, 1.0)])
            ch['fan' + s] = np.array([13.0 * stiff - 19.0 * shut])
            ch['loose' + s] = np.array([0.55 * t * (1.0 - 0.75 * smooth(gives + 8.0, gives + 24.0, fr))])  # (it drags after its shin, then flops down flat)
            ch['knee' + s] = np.asarray(knee, float) * [o, 1.0, 1.0] * 2.2 * smooth(gives - 2.0, gives + 16.0, fr)
        kick = bump(fr, 55, 69)
        ch.add('footR3', (-0.03 * kick, 0.035 * kick, -0.05 * kick))
        ch.add('cupR3', (-26.0 * kick * sin(tau * fr / 7.0) ** 2,))
        ch.add('cupL', (-20.0 * bump(fr, 61, 74),))
        air = 1.0 - smooth(24, 34, fr)
        out = smooth(36, 72, fr)
        flat = bump(fr, 26, 38)  # (the belly spreads as it strikes the ground)
        swell(ch, 'spine', (0.05 * air * stiffened(fr) + 0.07 * flat - 0.035 * out, -0.05 * flat - 0.05 * out, 0.0))
        swell(ch, 'chest', (0.05 * flat - 0.02 * out, -0.04 * flat - 0.03 * out, 0.0))
        swell(ch, 'hips', (0.05 * flat - 0.02 * out, -0.04 * flat - 0.03 * out, 0.0))
        pressed = smooth(23, 29, fr)  # (the loose sac squashed out sideways between the jaw and the ground)
        swell(ch, 'throat', (0.25 * flat + 0.22 * pressed, 0.16 * bump(fr, 42, 64) - 0.36 * pressed, 0.0))
        ch.add('head', (0.0, 0.0, 1.5 * bump(fr, 56, 72) * sin(tau * fr / 8.0)))
    c.layer(fold)
    return c


def stiffened(fr):
    return smooth(0, 5, fr)


def made():
    return (stagger, death)
