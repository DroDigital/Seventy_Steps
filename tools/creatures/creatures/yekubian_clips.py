"""
The Yekubian standing, struck, and out of the way of a blow (docs/creature_models/yekubian.md, Phase 18a). Standing, the raised half weaves
like a snake's that listens, its blank disc turned slowly from one thing to the next and held there, the trunk drawn after it and the box
after that; its fringe combs the air, its orifice draws in and out, and round its neck one red spike after another clicks over. Struck, it is
a boneless length: the wound sets a bend going that runs to both its ends, and what is thin on it shakes. Out of the way, it is drawn
together at once like a worm touched, runs low on all its legs, and stands up out of itself again. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import yekubian_life as life
import yekubian_rig as rig_
from keykit import Clip
from motion import wander
from yekubian_life import bump, held, rung, smooth
from yekubian_rig import HIND, LEGS, UP

STOOD = 336  # the idle's frames: twice seven spikes, one every 24
LIFTS = ((30, 64, ('L1', 'R4')), (104, 136, ('R0', 'L3')), (178, 214, ('L5', 'R2')), (250, 284, ('R1', 'L4')))  # which two legs shift, and when
LOOKS = ((0, (1, 0, 0)), (30, (0, 2, 1)), (50, (5, -23, -5)), (98, (3, -27, -7)), (116, (-7, -5, 2)), (154, (-8, 0, 3)), (174, (4, 19, 6)),
         (218, (6, 25, 8)), (238, (10, 9, 2)), (276, (11, 5, 1)), (306, (0, -2, 0)))  # where the disc is turned, and until when it is held there


def idle(sk, mod):
    n = STOOD
    c = Clip('idle', n, loop=True, base=life.rest())
    for f, v in LOOKS:
        c.key(f, ease='smooth', look=v)
    looks = Clip('looks', n, loop=True)
    for f, v in LOOKS:
        looks.key(f, ease='smooth', look=v)

    def stands(f, ch):
        u = (f / n) % 1.0
        after, last = looks.at((f - 13) % n).v('look'), looks.at((f - 26) % n).v('look')
        ch.add('bow', (0.35 * after[0] + 4.5 * wander(u, 3, 0.4), 0.55 * after[1] + 6.0 * wander(u, 2, 1.7), 0.8 * after[2] + 6.0 * wander(u - 0.04, 2, 0.2)))
        for i, name in enumerate(UP):
            v = u - 0.020 * i
            ch.add(name, (1.7 * wander(v, 4, 1.0), 2.8 * wander(v, 3, 0.6), 3.0 * wander(v, 3, 2.4)))
        for i, name in enumerate(HIND):  # (the tail stirs, and the bend hardly)
            v = u - 0.024 * i
            grow = (i / 6.0) ** 1.5
            ch.add(name, (0.5 * grow * wander(v, 3, 2.0), 5.5 * grow * wander(v, 2, 0.9) - 0.06 * last[1] * grow, 1.4 * grow * wander(v, 2, 2.2)))
        ch.add('root', (0.007 * wander(u, 2, 1.2), 0.004 * sin(tau * (3 * u + 0.1)), 0.006 * wander(u, 2, 2.9)))
        ch.add('look', (1.5 * wander(u, 7, 0.2), 1.6 * wander(u, 6, 1.4), 1.6 * wander(u, 5, 2.2)))
        life.swells(ch, 3 * u, 0.042, lag=0.07)
        life.cilia(ch, 6 * u, 13.0, waves=2)
        life.clock(ch, f, n, 24, 38.0)
        life.bristle(ch, 3 * u, 1.8, waves=1)
        life.ruffle(ch, 2 * u, 0.55)
        life.fan(ch, 3 * u, 6.0)
        ch.add('fan_open', (0.22 * wander(u, 3, 1.0),))
        life.mouth(ch, 0.34 * wander(u, 4, 0.5) + 0.12 * wander(u, 9, 1.8))
        life.feels(ch, u, 3, 0.022, 0.030, 0.4)
        life.claws(ch, 4 * u, 8.0)
        life.shown(ch, u, 3, 0.9)
        ch.add('box_rot', (0.35 * last[0], 0.45 * last[1], 0.3 * last[2]))
        ch.add('box', (0.0008 * last[1], 0.0, 0.0))
        for a, z, two in LIFTS:
            s = (f - a) / (z - a)
            if 0.0 < s < 1.0:
                for k, side in enumerate(two):
                    e = bump(s - 0.10 * k, 0.0, 0.9)
                    o = rig_.sign(side)
                    ch.add('foot' + side, (o * 0.045 * e, 0.075 * e, 0.030 * sin(tau * s) * e))
                    ch.add('knee' + side, (0.0, 0.14 * e, 0.0))
    c.layer(stands)
    for s in LEGS:
        lifts = [(a, z) for a, z, two in LIFTS if s in two]
        if not lifts:
            c.plant('foot' + s, 0, n)
        for a, z in lifts:
            c.plant('foot' + s, z + 1, n)
    return c


def _struck(name, up, hind, moved, hands, off, box, gape, comb, spikes, lag=1.2):
    """A wound: `up` and `hind` the bend it sets going at each trunk joint (degrees), `moved` how the whole of it is thrown, `hands` {arm: (its
    wrist flung, its forearm turned, its hand bent, its claws)}, `off` {leg: the way it is snatched off the ground}."""
    def make(sk, mod):
        n = 26
        c = Clip(name, n, base=life.rest())

        def thrown(f, ch):
            share = 1.0 - smooth(n - 10, n, f)
            life.runs(ch, f, 0.0, UP, up, lag, share=share)
            life.runs(ch, f, 0.6, HIND, hind, 1.5, share=share)
            hit = rung(f, 23.0, 7.5) * share
            ch.add('root', hit * np.asarray(moved, float))
            ch.add('level', (-0.42 * held(f, 0, 3, 10, 22),))
            for s, (way, turn, bend, close) in hands.items():
                late = rung(f - 1.5 - (0.8 if s[1:] else 0.0), 21.0, 8.0) * share
                ch.add('wrist' + s, late * np.asarray(way, float))
                ch.add('turn' + s, (turn * late,))
                ch.add('flex' + s, (bend * rung(f - 3.2, 19.0, 8.0) * share,))
                ch.add('dig' + s, (close * rung(f - 3.8, 18.0, 8.0) * share,))
                ch.add('thumb' + s, (0.8 * close * rung(f - 4.4, 18.0, 8.0) * share,))
            late = rung(f - 2.0, 22.0, 8.0) * share
            ch.add('box', late * np.asarray(box[0], float))
            ch.add('box_rot', late * np.asarray(box[1], float))
            for i, (s, way) in enumerate(off.items()):
                t = (f - 0.7 * i) / (n * 0.62)
                if 0.0 < t < 1.0:
                    e = bump(t ** 0.65, 0.0, 1.0)
                    ch.add('foot' + s, e * np.asarray(way, float))
                    ch.add('knee' + s, (0.0, 0.25 * e, 0.0))
            open_ = held(f, 1, 4, 8, 20)
            life.mouth(ch, gape * open_ - 0.55 * bump(f, 0, 5) * (gape > 0))
            life.shiver(ch, f, 1.0, 13.0, share)
            ch.add('flat', (spikes * held(f, 0, 3, 7, 22),))
            life.raised(ch, f, 0, 15, 1.6) if comb > 0 else [ch.add(f'morph_comb{i}', (-comb * held(f - 1.4 * i, 0, 3, 8, 20),)) for i in range(life.COMBS)]
        c.layer(thrown)
        c.layer(life.alive(n, 1.0, len(name) * 0.37, beat=15.0))
        for s in LEGS:
            if s not in off:
                c.plant('foot' + s, 0, n)
        return c
    return make


hurt_front = _struck(  # in the breast: the middle of the raised half driven in, the disc nodding over it and flung up; the front hands snatched in to it
    'hurt_front', [(-7, 2, 0), (-10, 3, 1), (-9, 2, 2), (2, 0, 1), (13, -3, 0), (17, -4, -2)], [(4, -1, 0), (3, 2, 0), (1, 3, 0), (-1, 2, 0), (-2, -2, 0), (-2, -4, 0), (-3, -5, 0)],
    (0.01, 0.0, -0.075), {'R': ((0.10, -0.05, -0.17), 24, 34, 46), 'L': ((-0.13, 0.03, -0.13), 14, 22, 38), 'R2': ((0, 0, 0), 0, 0, 0), 'L2': ((0, 0, 0), 0, 0, 0)},
    {'L0': (0.03, 0.11, -0.05), 'R1': (-0.02, 0.13, -0.06)}, ((0.0, -0.02, -0.055), (16, -5, 4)), 0.55, 1.0, 0.75)
hurt_back = _struck(  # over its comb: the raised half thrown ahead in a bow and the disc left behind, the tail's end flung up
    'hurt_back', [(9, -2, 1), (12, -3, 0), (9, -2, -2), (-2, 1, -1), (-13, 4, 2), (-16, 5, 3)], [(-2, 0, 0), (-3, -2, 0), (-3, -4, 0), (-1, -3, 0), (2, 2, 0), (5, 5, 2), (8, 7, 3)],
    (-0.01, -0.02, 0.070), {'R': ((-0.14, 0.10, 0.05), -22, -26, -10), 'L': ((0.10, 0.14, 0.02), -30, -20, -12)},
    {'R5': (-0.03, 0.12, 0.05), 'L4': (0.03, 0.10, 0.07), 'L5': (0.02, 0.09, 0.05)}, ((0.0, 0.03, 0.05), (-14, 6, -5)), 0.75, -0.55, 0.0)
hurt_left = _struck(  # from its left: bent like a bow away from it, the disc last, its left hand flung out to that side
    'hurt_left', [(1, 3, 7), (1, 5, 10), (0, 6, 10), (-1, 4, 5), (-3, -7, -8), (-4, -12, -11)], [(0, 4, 2), (0, 5, 3), (0, 3, 2), (0, -1, 0), (1, -4, -1), (1, -6, -2), (1, -8, -2)],
    (-0.065, 0.0, 0.0), {'L': ((0.17, 0.09, -0.03), -26, -24, -14), 'R': ((0.07, -0.07, -0.10), 18, 28, 34)},
    {'L1': (-0.05, 0.13, 0.02), 'L3': (-0.05, 0.10, -0.03)}, ((-0.035, -0.01, -0.02), (5, 13, 8)), 0.45, 1.0, 0.35)
hurt_right = _struck(  # from its right: lower down, so that the hips give and the neck comes round after; the right hand clutched to the place
    'hurt_right', [(3, -7, -11), (2, -7, -10), (0, -4, -6), (-1, 1, 1), (-2, 8, 9), (-1, 10, 13)], [(1, -5, -3), (1, -5, -3), (0, -1, -1), (0, 3, 1), (-1, 4, 2), (-1, 2, 2), (-1, -2, 1)],
    (0.070, -0.01, 0.01), {'R': ((0.02, -0.20, -0.12), 34, 38, 40), 'L': ((0.10, 0.06, 0.05), -14, -18, -8)},
    {'R2': (0.05, 0.14, -0.02), 'R3': (0.04, 0.11, 0.03), 'L0': (0.05, 0.07, 0.02), 'R5': (0.06, 0.08, 0.02)}, ((0.03, -0.02, -0.02), (7, -12, -9)), 0.35, 1.0, 0.5)


def evade(sk, mod):
    """Out of the way, whichever way the game carries it: drawn together and down, the raised half folded over what it holds, every spike flat,
    all its legs a flurry under it; then it stands up out of itself, neck last."""
    n = 26
    c = Clip('evade', n, base=life.rest())
    folded = ((27, 0, 2), (23, -4, 3), (6, -6, 2), (-16, -3, -1), (-25, 4, -3), (-20, 5, -2))
    wound = ((-3, 7, 0), (-3, 9, 1), (1, 4, 1), (2, -6, 0), (2, -11, -1), (1, -8, -1), (-3, 6, 0))

    def drawn(f, ch):
        for i, name in enumerate(UP):  # (down all at once; up again from the foot of it)
            ch.add(name, np.asarray(folded[i], float) * held(f, 0, 6, 11 + 0.9 * i, 19 + 1.2 * i))
        for i, name in enumerate(HIND):
            ch.add(name, np.asarray(wound[i], float) * held(f, 0, 6 + 0.4 * i, 11, 22))
        down = held(f, 0, 6, 12, 23)
        for i, name in enumerate(UP):  # (and never still while it is down: the running shakes it from the tail to the neck)
            a = tau * (f / 12.0 - 0.13 * i)
            ch.add(name, down * np.array([2.2 * sin(a), 3.4 * sin(a + 1.3), 2.0 * sin(a + 0.6)]))
        for i, name in enumerate(HIND):
            ch.add(name, (0.0, 3.0 * down * sin(tau * (f / 12.0 + 0.12 * (6 - i))), 0.0))
        ch.add('root', (0.0, -0.055 * down, 0.0))
        ch.add('level', (0.34 * down,))
        ch.add('flat', (1.0 * held(f, 0, 4, 13, 24),))
        fast = held(f, 1, 4, 13, 19)
        for s in LEGS:
            k = int(s[1:])
            a = tau * (f / 7.0 + 0.145 * k + (0.5 if s[0] == 'R' else 0.0))
            ch.add('foot' + s, (rig_.sign(s) * 0.03 * fast, 0.055 * fast * max(0.0, sin(a)), 0.085 * fast * np.cos(a)))
            ch.add('ride' + s, (0.75 * fast,))
        for s, way in (('R', (0.13, -0.10, -0.16)), ('L', (-0.10, -0.13, -0.19))):
            e = held(f - (1.0 if s == 'L' else 0.0), 0, 6, 12, 22)
            shaken = tau * (f / 9.0 + (0.4 if s == 'L' else 0.0))
            ch.add('wrist' + s, e * (np.asarray(way, float) + 0.022 * np.array([sin(shaken), cos(shaken), 0.0])))
            ch.add('flex' + s, ((30.0 + 6.0 * sin(shaken - 0.9)) * e,))
            ch.add('dig' + s, (34.0 * e,))
            ch.add('thumb' + s, (24.0 * e,))
        ch.add('box', (0.006 * down * sin(tau * f / 9.0), 0.008 * down * cos(tau * f / 9.0), -0.060 * down))
        ch.add('box_rot', (18.0 * held(f, 1, 7, 12, 24), 3.0 * down * sin(tau * f / 11.0), 0.0))
        for i in range(life.COMBS):
            ch.add(f'morph_comb{i}', (0.55 * held(f - i, 0, 4, 12, 21),))
        ch.add('fan_open', (-0.7 * held(f, 1, 6, 13, 25),))
        life.mouth(ch, -0.7 * held(f, 0, 4, 12, 22) + 0.4 * bump(f, 13, 26))
        for i, name in enumerate(life.LINE):
            life.swell(ch, name, 0.10 * held(f - 0.4 * i, 0, 5, 9, 20) - 0.05 * bump(f - 0.4 * i, 12, 22))
        life.shiver(ch, f, 14.0, 8.0, 1.0 - smooth(18, n, f))
    c.layer(drawn)
    c.layer(life.alive(n, 0.8, 1.9, beat=14.0))
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (idle, hurt_front, hurt_back, hurt_left, hurt_right, evade)]
