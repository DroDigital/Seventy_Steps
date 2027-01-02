"""
What the cat of the streets does (docs/FAUNA_MODELS.md): it sits with its tail about its feet, looks past you, flicks an ear and washes (the old
general's own idle, on its own joints), stands with its tail up, lies with its paws under it, walks, slinks off low, sits down and gets up again, and
leaps at a throat for the general (src/render/clanCats.ts). The channels are the general's (cats_of_ulthar_pose.py).
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

import cats_of_ulthar_clips as general
from cats_of_ulthar_pose import CONTACTS, ERECT, LOW, STREAMS, ears, lag, reachable, rest, tail, wave, whiskers
from keykit import Clip
from motion import wander

AROUND = ((-49, -14, 4, 1, 0, 0, 3), (18, 50, 88, 122, 150, 178, 206))  # the tail laid round its feet as it sits
BESIDE = ((-34, -30, -6, 0, 0, 0, 2), (22, 48, 88, 124, 152, 176, 196))  # and along its flank as it lies


SEAT = [-0.250, 0.031, -63.0]  # its hips as it sits: down, ahead, and how far the trunk is reared (degrees)


def sat(r, **more):
    """It sits: the rump down, the back up it in a curve, the forelegs straight before it, the hind paws under its flanks."""
    fore, hind = (0.036, 0.053, 0.136), (0.070, 0.036, 0.040)
    out = dict(r, hips=(0.0, SEAT[0], SEAT[1]), hips_rot=(SEAT[2], 0, 0), loin=(17, 0, 0), spine=(15, 0, 0), chest=(8, 0, 0), neck=(2, 0, 0), head=(12, 0, 0),
               handL=fore, handR=(-fore[0], *fore[1:]), footL=hind, footR=(-hind[0], *hind[1:]), metaL=(84,), metaR=(84,),
               kneeL=(0.55, 0.6, 1.0), kneeR=(-0.55, 0.6, 1.0), footL_rot=(0, 14, 0), footR_rot=(0, -14, 0), elbowL=(0.15, 0.1, -1.0), elbowR=(-0.15, 0.1, -1.0),
               **tail(AROUND))
    return dict(out, **more)


general.sat = sat  # (its idle is keyed from how it sits)


def lain(r, **more):
    """It lies on its folded legs, its forepaws a little before its breast, its head up: a loaf of a cat."""
    fore, hind = (0.034, 0.048, 0.236), (0.074, 0.034, 0.010)
    out = dict(r, hips=(0.0, -0.204, 0.0), hips_rot=(-3, 0, 0), loin=(-1, 0, 0), spine=(-3, 0, 0), chest=(-6, 0, 0), neck=(-6, 0, 0), head=(8, 0, 0),
               handL=fore, handR=(-fore[0], *fore[1:]), handL_rot=(10, 0, 0), handR_rot=(10, 0, 0), footL=hind, footR=(-hind[0], *hind[1:]), metaL=(88,), metaR=(88,),
               kneeL=(0.75, 0.5, 1.0), kneeR=(-0.75, 0.5, 1.0), footL_rot=(0, 10, 0), footR_rot=(0, -10, 0), elbowL=(0.35, 0.5, -1.0), elbowR=(-0.35, 0.5, -1.0),
               clavL=(-10, 0, 0), clavR=(-10, 0, 0), **tail(BESIDE))
    return dict(out, **more)


def breathe(c, n, beats, deep=1.0, tip=1.0, flicks=()):
    """Laid over a still pose: its breath, its ears each now and then, and the end of its tail."""
    def life(f, ch):
        u = f / n
        breath = wander(u, beats, seed=0.7) * deep
        ch.add('loin', (-0.6 * breath, 0.0, 0.0))
        ch.add('spine', (-1.1 * breath, 0.0, 0.0))
        ch.add('chest', (-0.7 * breath, 0.0, 0.4 * sin(tau * 2 * u)))
        ch.add('head', (1.5 * breath, 0.0, 0.0))
        for at, who, big in flicks:
            t = (u - at) / (10.0 / n)
            if 0.0 < t < 1.0:
                m = 1.0 if who == 'L' else -1.0
                ch.add('ear' + who, (-10.0 * big * sin(pi * t), 34.0 * m * big * sin(pi * t), 0.0))
        k = np.arange(7) / 6.0
        lift = max(0.0, sin(tau * (3 * u + 0.1))) ** 3
        ch.add('tailup', tip * 26.0 * lift * k ** 3)
        ch.add('tailto', tip * (6.0 * sin(tau * 2 * u) * k ** 2 + 14.0 * lift * k ** 3))
    c.layer(life)
    return c


def stand(sk, mod):
    """Standing: its weight goes from one side to the other, it looks about, its tail up with the end bent, swaying."""
    n = 300
    r = rest(mod, sk)
    c = Clip('stand', n, loop=True, base=mod.base(sk))
    up = dict(r, neck=(-4, 0, 0), head=(3, 0, 0), **tail(ERECT, up=-6))
    c.key(0, ease='smooth', **up)
    c.key(48, ease='smooth', **dict(general.turned(up, (-3, 24, 0), (-2, 22, 4), 0.2), hips=(0.008, -0.004, 0.0), hips_rot=(0, 0, 1.5), **ears(back=-4, turn=(-4, 12))))
    c.key(110, ease='smooth', **dict(general.turned(up, (0, 27, 0), (2, 20, 2), 0.2), hips=(0.009, -0.005, 0.0), hips_rot=(0, 1, 1.8), **ears(back=-2, turn=(2, 8))))
    c.key(150, ease='smooth', **dict(general.turned(up, (10, -6, 0), (14, -4, -3), 0.2), hips=(-0.004, -0.006, 0.004), **ears(back=-8, turn=(0, 0)), **whiskers(8)))  # it smells the ground
    c.key(182, ease='smooth', **dict(general.turned(up, (12, -10, 0), (12, -8, -2), 0.2), hips=(-0.006, -0.006, 0.004), **ears(back=-6, turn=(6, 0)), **whiskers(10)))
    c.key(222, ease='smooth', **dict(general.turned(up, (-5, -22, 0), (-3, -18, -4), 0.2), hips=(-0.008, -0.004, 0.0), hips_rot=(0, 0, -1.5), **ears(back=-4, turn=(14, -4))))
    c.key(270, ease='smooth', **dict(general.turned(up, (-2, -4, 0), (-2, -2, 0), 0.2), **ears(back=-4)))

    def sway(f, ch):
        wave(ch, tau * 3 * f / n, 11.0, 3.0)
    c.layer(sway)
    breathe(c, n, 7, tip=0.0, flicks=((0.3, 'R', 1.0), (0.62, 'L', 0.8), (0.66, 'L', 0.6)))
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c.layer(reachable(mod, sk))


def lie(sk, mod):
    """Lying: its head sinks and comes up again at something heard, and sinks once more."""
    n = 420
    r = rest(mod, sk)
    low = lain(r)
    c = Clip('lie', n, loop=True, base=mod.base(sk))
    doze = dict(general.turned(low, (12, 2, 0), (8, 2, 3)), **ears(back=6, turn=(10, 10)))
    c.key(0, ease='smooth', **doze)
    c.key(110, ease='smooth', **dict(general.turned(low, (16, 4, 0), (10, 3, 5)), **ears(back=8, turn=(14, 12))))
    c.key(140, ease='smooth', **dict(general.turned(low, (-6, 20, 0), (-6, 20, 3)), **ears(back=-8, turn=(-6, 12)), **whiskers(6)))
    c.key(214, ease='smooth', **dict(general.turned(low, (-5, 23, 0), (-4, 22, 5)), **ears(back=-6, turn=(-4, 10))))
    c.key(246, ease='smooth', **dict(general.turned(low, (-4, -16, 0), (-4, -18, -4)), **ears(back=-6, turn=(20, -4))))
    c.key(300, ease='smooth', **dict(general.turned(low, (-2, -16, 0), (-1, -16, -5)), **ears(back=-2, turn=(12, 0))))
    c.key(360, ease='smooth', **dict(general.turned(low, (8, -2, 0), (6, 0, 0)), **ears(back=4, turn=(8, 8))))
    return breathe(c, n, 9, deep=1.2, tip=0.7, flicks=((0.33, 'R', 1.0), (0.36, 'R', 0.7), (0.8, 'L', 0.9)))


def _slink_life(u, ch):
    """Slinking off: low, its belly near the ground, its ears back, its tail held down behind it."""
    a = tau * u
    ch.add('hips', (0.0, -0.040 + 0.006 * sin(2 * a), 0.0))
    ch.add('hips_rot', (2.0, 3.2 * sin(a), 2.2 * sin(a + 0.4)))
    ch.add('loin', (-3.0, -1.6 * sin(a), 0.0))
    ch.add('spine', (-2.0, -1.8 * sin(a), 0.0))
    ch.add('chest', (6.0, -2.4 * sin(a + 0.3), -2.0 * sin(a + 0.8)))
    ch.add('neck', (12.0, 1.8 * sin(a + 0.6), 0.0))
    ch.add('head', (-14.0 + 1.5 * sin(2 * a), 1.2 * sin(a + 0.9), 0.0))
    for k, v in {**ears(back=20.0, flat=12.0), **whiskers(-8)}.items():
        ch.add(k, v)
    ch['tailup'], ch['tailto'] = np.asarray(LOW[0], float), np.asarray(LOW[1], float)
    wave(ch, a, 9.0, 4.0)


slink = general.gait('run', 22, 0.86, (0.44, 0.42), {'footL': 0.0, 'handR': 0.08, 'footR': 0.5, 'handL': 0.58}, (0.055, 0.055), _slink_life, fold=(60.0, 50.0), blades=20.0, splay=0.35, meta=8.0)


def _seat(name, up):
    """From standing to sitting, or from sitting to standing: the rump goes first, or the forepaws' push does; each hind paw steps under it in turn."""
    n = 34

    def make(sk, mod):
        r = rest(mod, sk)
        stood = dict(r, neck=(-4, 0, 0), head=(3, 0, 0), **tail(ERECT, up=-6))
        s = sat(r)
        ends = [s, stood] if up else [stood, s]
        c = Clip(name, n, base=mod.base(sk))
        c.key(0, ease='smooth', **ends[0])
        half = {k: (np.asarray(ends[0][k], float) + np.asarray(ends[1][k], float)) / 2 for k in ends[0]}
        half.update(neck=(10, 0, 0), head=(4, 0, 0), chest=np.asarray(half['chest']) + [4, 0, 0])
        for limb in CONTACTS:
            half.pop(limb), half.pop(limb + '_rot', None)
        c.key(n // 2, ease='smooth', **half)
        for k, limb in enumerate(('footL', 'footR', 'handL', 'handR')):  # each paw steps in its turn, the others bearing it
            a = 4 + 5 * k
            c.key(a, ease='smooth', **{limb: ends[0][limb]})
            c.key(a + 5, ease='smooth', **{limb: (np.asarray(ends[0][limb], float) + ends[1][limb]) / 2 + [0, 0.022, 0]})
            c.key(a + 10, ease='smooth', **{limb: ends[1][limb]})
        c.key(n, ease='smooth', **ends[1])
        return c.layer(reachable(mod, sk))
    return make


def leap(sk, mod):
    """At a throat: out of the dark at full stretch, the forepaws gathered and then thrown out with the claws as it strikes (frame 26), all four
    drawn up after, and the forepaws reaching for the ground."""
    n, hit = 46, 26
    r = rest(mod, sk)
    air = dict(r, elbowL=(0.4, -0.95, -0.3), elbowR=(-0.4, -0.95, -0.3), kneeL=(0.5, 0.2, 1.0), kneeR=(-0.5, 0.2, 1.0), **tail(STREAMS), **ears(back=26, flat=14), **whiskers(-10))

    def pose(pitch, fore, hind, back, neck, head, meta, curl=0.0, swing=0.0):
        """`fore`, `hind`: the paws from where they stand: (up, ahead); `meta`: the hind cannons' lean back from upright (below zero, forward: the leg
        thrown out behind it)."""
        out = dict(air, hips_rot=(pitch, 0, 0), loin=(back, 0, 0), spine=(back, 0, 0), chest=(back * 0.5, 0, 0), neck=(neck, 0, 0), head=(head, 0, 0), curlL=(curl,), curlR=(curl,))
        for s, m in (('L', 1.0), ('R', -1.0)):
            late = 0.012 * m  # (never both paws alike)
            out['hand' + s] = r['hand' + s] + [0.0, fore[0] + late, fore[1] - late]
            out['foot' + s] = r['foot' + s] + [0.0, hind[0] - late, hind[1] + late]
            out['hand' + s + '_rot'] = (-30.0 + swing, 0, 0)
            out['foot' + s + '_rot'] = (45.0 - 0.8 * (meta + 5.0 * m), 0, 0)
            out['meta' + s] = (meta + 5.0 * m,)
        return out
    c = Clip('leap', n, base=mod.base(sk))
    c.key(0, ease='smooth', **pose(-24, (0.13, 0.06), (0.00, -0.17), -5, 4, 14, -52, 20, 50))  # thrown up off its hind legs, those still behind it
    c.key(12, ease='smooth', **pose(-13, (0.12, 0.07), (0.05, -0.13), 2, 6, 4, -24, 26, 46))
    c.key(hit - 4, ease='smooth', **pose(-7, (0.17, 0.12), (0.10, -0.02), 8, 0, -4, 22, 10, 10))
    c.key(hit, ease='out', **pose(2, (0.20, 0.13), (0.12, 0.06), 10, -6, -10, 42, -8, -20))  # on it
    c.key(hit + 7, ease='smooth', **pose(12, (0.09, 0.13), (0.12, 0.00), 5, -10, -8, 20, 6, 20))
    c.key(n, ease='smooth', **pose(25, (-0.03, 0.10), (0.13, -0.12), -4, -18, -10, -30, 0, 40))  # and down, forepaws first
    lag(c, 0.8)
    return c.layer(reachable(mod, sk))


def clips(sk, mod):
    """All of them; `sit` is the general's idle, sat as this cat sits."""
    sit = general.idle(sk, mod)
    sit.name = 'sit'
    return [sit, stand(sk, mod), lie(sk, mod), general.walk(sk, mod), slink(sk, mod), _seat('down', False)(sk, mod), _seat('up', True)(sk, mod), leap(sk, mod)]


SIDE, FRONT, BEHIND = (-1.2, 0.18), (-0.5, 0.2), (2.4, 0.3)  # how the eye looks (yaw, pitch) on the sheet
SHEET = [('sit', 0, SIDE), ('sit', 0, FRONT), ('sit', 218, FRONT), ('sit', 263, FRONT), ('sit', 60, BEHIND), ('stand', 0, SIDE), ('stand', 80, FRONT), ('stand', 170, SIDE),
         ('lie', 60, SIDE), ('lie', 180, FRONT), ('walk', 0, SIDE), ('walk', 11, SIDE), ('walk', 22, FRONT), ('run', 0, SIDE), ('run', 8, SIDE), ('down', 12, SIDE), ('down', 22, SIDE),
         ('leap', 0, SIDE), ('leap', 14, SIDE), ('leap', 26, SIDE), ('leap', 34, SIDE), ('leap', 46, SIDE)]
