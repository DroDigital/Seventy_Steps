"""
The priest's rites from afar (docs/creature_models/dagon_priest.md; data/foeMovesLesser.ts). The call (`order_call`): "drop it daown with
the right kind o' prayers an' sech": the lead charm swung out on its cord from the right paw, then let go: it falls to the ground and
lies there through the prayers, the jaw working, while a Deep One comes up where it fell; then the priest stoops and takes it up by its
cord. The chant (`order_chant`): "the haowlin' night arter night": the head thrown back, the tiara catching the light, the jaw wide and
shaken by the howl, the paws raised. The rite (`order_rite`, invented, fitting: the Order's rite at the water): the right paw lifted and
pointed at the prey, and the sea rises under its feet a moment later. The staging of each is invented to fit the tale (the sheet).
"""

from __future__ import annotations

from math import sin

import numpy as np

from keykit import Clip

from dagon_priest_blows import rest
from dagon_priest_clips import GAME

MOVES = GAME['moves']


def order_call(sk, mod):
    m = MOVES['order_call']
    f, at = m['frames'], m['effect']['window'][0]
    drop, take = at - 12, at + 12  # let go so that it lies by the summons; taken up after the prayer
    b = mod.base(sk, hang=False)
    c = Clip('order_call', f, base=b)
    r = rest(b)
    c.key(0, **r)
    out = dict(r, hips_rot=(4, 0, 0), chest=(4, -6, 0), head=(-4, 4, 0), jaw=(8, 0, 0), handR=np.array([-0.5, 1.28, 0.42]), elbowR=(-0.9, 0.0, -0.4),
               wristR=(-10, 0, 0), curlR=(30.0,), charm=(0, 0, 40))
    c.key(14, ease='smooth', **out)  # the charm swung out on its cord: the tell
    for i, fr in enumerate(range(18, drop - 12, 6)):  # swung to and fro as it prays
        c.key(fr, ease='smooth', **dict(out, charm=(0, 0, 40 * (-1) ** (i + 1)), jaw=(14 + 6 * (-1) ** i, 0, 0), head=(-4 + 3 * (-1) ** i, 4, 0)))
    low = dict(r, hips=(0.0, -0.2, 0.04), hips_rot=(30, 0, 0), spine=(12, 0, 0), chest=(16, 0, 0), neck=(-16, 0, 0), head=(-14, 0, 0), jaw=(18, 0, 0),
               handR=np.array([-0.4, 0.5, 0.56]), elbowR=(-0.9, 0.0, -0.3), wristR=(-30, 0, 0), curlR=(10.0,), thumbR=(4.0,), charm=(0, 0, 0),
               handL=np.array([0.46, 0.92, 0.42]), elbowL=(0.9, 0.0, -0.3))
    c.key(drop - 1, ease='smooth', **low)  # bowed, the charm hanging low and still
    c.key(drop + 4, ease='out', **dict(low, curlR=(0.0,), thumbR=(0.0,), jaw=(22, 0, 0)))  # the paw opens: it drops, with the prayer
    c.key(at, ease='smooth', **dict(low, curlR=(0.0,), thumbR=(0.0,), jaw=(12, 0, 0)))
    c.key(at + 6, ease='smooth', **dict(low, curlR=(0.0,), thumbR=(0.0,), jaw=(20, 0, 0)))
    deep = dict(low, hips=(0.0, -0.33, 0.02), hips_rot=(40, 0, 0), spine=(18, 0, 0), chest=(22, 0, 0), neck=(-20, 0, 0), head=(-16, 0, 0), jaw=(10, 0, 0),
                handR=np.array([-0.4, 0.36, 0.56]), curlR=(0.0,), thumbR=(0.0,), handL=np.array([0.42, 0.74, 0.44]))
    c.key(take, ease='smooth', **deep)  # stooped to it, the paw over the lump
    c.key(take + 8, ease='smooth', **dict(deep, curlR=(30.0,), thumbR=(10.0,)))  # the cord's end taken
    c.key(f, ease='smooth', **r)
    import dagon_priest_charm as charm
    c.layer(charm.let_go(mod, sk, c, drop, take, take + 16))
    c.mark(cry=at - 20, summon=at)
    return c


def order_chant(sk, mod):
    m = MOVES['order_chant']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('order_chant', f, base=b)
    r = rest(b)
    c.key(0, **r)
    back = dict(r, hips=(0.0, 0.01, -0.04), hips_rot=(-8, 0, 0), spine=(-6, 0, 0), chest=(-12, 0, 0), neck=(-10, 0, 0), head=(-22, 0, 0), jaw=(30, 0, 0),
                handL=np.array([0.42, 1.58, 0.3]), handR=np.array([-0.42, 1.58, 0.3]), elbowL=(0.9, -0.2, -0.4), elbowR=(-0.9, -0.2, -0.4),
                curlL=(4.0,), curlR=(20.0,), charm=(-20, 0, 0))
    c.key(s0 - 14, ease='smooth', **dict(back, jaw=(8, 0, 0), head=(-14, 0, 0)))  # the breath drawn, the head going back: the tell
    c.key(s0, ease='out', **back)
    c.key(s1, ease='linear', **dict(back, head=(-20, 0, 0)))
    c.key(s1 + 14, ease='smooth', **dict(r, jaw=(8, 0, 0)))
    c.key(f, ease='smooth', **r)

    def howl(fr, ch):  # the howl shakes the jaw and sways the head and the tiara
        if s0 <= fr < s1:
            k = min(1.0, (fr - s0) / 4.0, (s1 - fr) / 4.0)
            ch.add('jaw', (6.0 * k * sin(fr * 1.3), 0.0, 0.0))
            ch.add('head', (0.0, 5.0 * k * sin(fr * 0.35), 3.0 * k * sin(fr * 0.35 + 1.0)))
            ch.add('chest', (0.0, 3.0 * k * sin(fr * 0.35 - 0.6), 0.0))
    c.layer(howl)
    c.mark(cry=s0)
    return c


def order_rite(sk, mod):
    m = MOVES['order_rite']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('order_rite', f, base=b)
    r = rest(b)
    c.key(0, **r)
    lift = dict(r, hips_rot=(-2, 0, 0), chest=(-6, -6, 0), head=(-8, 4, 0), jaw=(12, 0, 0), handR=np.array([-0.3, 1.66, 0.3]), elbowR=(-0.9, -0.4, -0.3),
                curlR=(30.0,), charm=(-30, 0, 0))
    c.key(at - 18, ease='smooth', **lift)  # the paw raised over the tiara's band
    point = dict(r, hips=(0.0, -0.02, 0.04), hips_rot=(8, 0, 0), chest=(8, 4, 0), neck=(-6, 0, 0), head=(-8, 0, 0), jaw=(20, 0, 0),
                 handR=np.array([-0.2, 1.34, 0.72]), elbowR=(-0.9, 0.0, -0.3), wristR=(10, 0, 0), curlR=(4.0,), thumbR=(4.0,), charm=(20, 0, 0))
    c.key(at, ease='in', **point)  # and brought down to point at the prey
    c.key(at + 20, ease='smooth', **dict(point, jaw=(10, 0, 0)))
    c.key(f, ease='smooth', **r)
    c.mark(cry=at - 18, marks=at)
    return c


def made():
    return (order_call, order_chant, order_rite)
