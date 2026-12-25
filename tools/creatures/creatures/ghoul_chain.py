"""
The ghoul's chain and its bound (docs/CREATURE_MODELS.md §10): the worry is three blows run on, a quick rake of the right claw,
a backhand the other way, then a pounce that ends in its jaws; a link ends as the next begins, so the arm that has swept across
is where the backhand starts from. The bound is how it closes ground: a leap, thrown out flat, the jaws leading, and down on its hands.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from ghoul_blows import carried, ease, polar, rest_keys
from ghoul_clips import GAME, HANG_CURL, HANG_ROT, base, ground



def _across(b):
    """As the first rake leaves it: the right claw swept across to its left, out before it, the trunk turned after it and the head still up off the arm."""
    return dict(rest_keys(b), hips=(0.02, -0.05, 0.04), hips_rot=(-3, 8, 0), spine=(-3, 7, 0), chest=(-1, 16, 2), neck=(-14, -9, 0), head=(-23, -14, 0), jaw=(4, 0, 0),
                handR=polar(-40, 0.95, 1.0), handR_rot=(-20, 40, 0), curlR=(18,), spreadR=(8,), elbowR=(-0.4, -0.5, -0.7), earL=(14, 0, 0), earR=(14, 0, 0))


def _flung(b):
    """As the backhand leaves it: the right arm flung out to its right, low, the trunk turned that way."""
    return dict(rest_keys(b), hips=(-0.02, -0.05, 0.03), hips_rot=(2, -7, 0), spine=(2, -6, 0), chest=(3, -15, -2), neck=(-2, 8, 0), head=(-3, 13, 0), jaw=(8, 0, 0),
                handR=polar(88, 0.9, 0.75), handR_rot=(-15, -88, 0), curlR=(14,), spreadR=(6,), elbowR=(-0.7, -0.2, -0.6), earL=(12, 0, 0), earR=(12, 0, 0))


def ghoul_worry(sk, mod):
    """The chain's first blow: the right claw alone, quick, from its right round to its left, the left hand kept under it."""
    m = GAME['moves']['ghoul_worry']
    f, (h0, h1), (a0, a1) = m['frames'], m['hit']['window'], m['hit']['arc']
    reach, high = m['hit']['reach'], m['hit']['height']
    b = base(sk, mod)
    c = Clip('ghoul_worry', f, base=b)
    c.key(0, **rest_keys(b))
    c.key(7, ease='out', hips=(0.03, -0.03, -0.04), hips_rot=(-4, -6, 0), spine=(-3, -5, 0), chest=(-4, -12, -3), neck=(-2, 6, 0), head=(-3, 10, 1), jaw=(10, 0, 0),
          handR=polar(74, 0.9, 0.7), handR_rot=(-25, -74, 0), curlR=(-6,), spreadR=(12,), elbowR=(-0.8, 0.2, -0.6), earL=(16, 0, 0), earR=(20, 0, 0))
    wound = h0 - 5  # the claw is cocked here, then thrown
    c.key(wound, ease='smooth', hips=(0.03, -0.05, -0.05), hips_rot=(-6, -9, 0), spine=(-4, -7, 0), chest=(-5, -16, -4), neck=(-3, 8, 0), head=(-4, 15, 2), jaw=(18, 0, 0),
          handR=polar(86, 0.98, 1.2), handR_rot=(-45, -86, 0), curlR=(-8,), spreadR=(16,), elbowR=(-0.8, 0.4, -0.5), earL=(22, 0, 0), earR=(26, 0, 0))
    span, rate = h1 - h0, (a1 - a0) / (h1 - h0)
    slow = (h0 - wound) * -rate - (86 - a0)
    for fr in range(wound + 1, h1 + 1):
        p, back = (fr - h0) / span, h0 - fr
        bearing = max(a1, a0 + (a1 - a0) * p if p >= 0 else a0 - rate * back - slow * (back / (h0 - wound)) ** 2)
        turn = -32 + 72 * ease((fr - wound - 1) / (h1 - wound - 1))
        go, thrown = ease((fr - wound) / (h0 - wound)), ease(p + 0.3)
        rear = ease((p + 0.35) / 0.6)  # the head thrown up and back off the line of its own arm, the claw raked across under its jaw (selfhit.py)
        c.key(fr, ease='linear', hips=(0.03 - 0.03 * go, -0.05, -0.05 + 0.12 * thrown), hips_rot=(-6 + 8 * thrown - 5 * rear, turn * 0.27, 0), spine=(-4 + 6 * thrown - 5 * rear, turn * 0.23, 0),
              chest=(-5 + 8 * thrown - 8 * rear, turn * 0.5, -4 + 4 * go), neck=(-3 - 14 * rear, -turn * 0.3, 0), head=(-4 - 22 * rear, -turn * (0.5 - 0.3 * rear), 0), jaw=(18 + 8 * go - 12 * rear, 0, 0),
              handR=polar(bearing, 0.98 + (reach - 0.14 - 0.98) * go - 0.08 * max(0.0, p - 0.5) / 0.5, 1.2 + (high + 0.04 - 1.2) * go - 0.05 * rear),
              handR_rot=(-45 + 10 * go, -bearing, 0), curlR=(-8 + 24 * go,), spreadR=(16,), elbowR=(-0.8 + 0.4 * go, 0.4 - 0.7 * go, -0.5 - 0.2 * go),
              earL=(22, 0, 0), earR=(26, 0, 0))
    c.key(f, ease='out', **_across(b))
    carried(c, m['motion']['window'], lift=0.04, reach=0.03, tuck=12, hands='L')
    c.mark(hit0=h0, hit1=h1, cry=4)
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, m['motion']['window'][0] - 1)
    return c


def ghoul_worry_2(sk, mod):
    """Its second: the same arm back the other way, a backhand from its left round to its right."""
    m = GAME['moves']['ghoul_worry_2']
    f, (h0, h1), (a0, a1) = m['frames'], m['hit']['window'], m['hit']['arc']
    reach, high = m['hit']['reach'], m['hit']['height']
    b = base(sk, mod)
    c = Clip('ghoul_worry_2', f, base=b)
    c.key(0, **_across(b))
    wound = h0 - 6
    c.key(wound, ease='smooth', hips=(0.02, -0.05, 0.03), hips_rot=(0, 9, 0), spine=(0, 8, 0), chest=(1, 19, 2), neck=(-18, -10, 0), head=(-28, -17, 0), jaw=(10, 0, 0),
          handR=polar(-62, 0.84, 1.0), handR_rot=(-30, 62, 0), curlR=(-4,), spreadR=(14,), elbowR=(-0.4, -0.4, -0.7), earL=(28, 0, 0), earR=(40, 30, -25))  # (the right ear laid back and splayed out: up, or flat back, with the head back, it met the hump)
    span, rate = h1 - h0, (a1 - a0) / (h1 - h0)
    for fr in range(wound + 1, h1 + 1):
        p, back = (fr - h0) / span, h0 - fr
        bearing = min(a1, max(-66.0, a0 + (a1 - a0) * p if p >= 0 else a0 - rate * back * (1 - back / (2.0 * (h0 - wound)))))
        turn = 36 - 66 * ease((fr - wound - 1) / (h1 - wound - 1))
        go, thrown = ease((fr - wound) / (h0 - wound)), ease(p + 0.3)
        rear = 1 - ease((p - 0.7) / 0.5)  # the head kept up and back off the arm's line until the backhand has passed under its jaw, then down after it
        under = go * max(0.0, 1 - abs(bearing) / 40)  # and the claw dipped and drawn in as it passes before it, under the jaw (selfhit.py)
        c.key(fr, ease='linear', hips=(0.02 - 0.04 * thrown, -0.05, 0.03 + 0.05 * thrown), hips_rot=(2 - 2 * rear, turn * 0.25, 0), spine=(2 - 2 * rear, turn * 0.22, 0),
              chest=(3 - 2 * rear, turn * 0.53, 2 - 4 * thrown), neck=(-2 - 16 * rear, -turn * 0.3, 0), head=(-4 - 24 * rear, -turn * 0.5, 0), jaw=(16 + 8 * go - 6 * rear, 0, 0),
              handR=polar(bearing, 0.84 + (reach - 1.0) * go - 0.37 * go * max(0.0, min(1.0, (10 - bearing) / 60)) - 0.1 * under, 1.0 + (high - 1.06) * go - 0.15 * under), handR_rot=(-30, -bearing, 0),
              curlR=(-4 + 14 * go,), spreadR=(14,), elbowR=(-0.4 - 0.3 * go, -0.4 + 0.2 * go, -0.7 + 0.7 * go), earL=(28, 0, 0), earR=(40, 30, -25))  # (across its own chest the arm is shorter)
    c.key(f, ease='out', **_flung(b))
    carried(c, m['motion']['window'], lift=0.04, reach=0.03, tuck=12, hands='L')

    c.mark(hit0=h0, hit1=h1)
    return c


def _pounce(c, b, m, start, crouch, lift, trail, g):
    """What the pounce and the bound share: gathered low, thrown out flat with the jaws wide on the game's frames, down on its hands, worrying, and back."""
    f, (h0, h1) = m['frames'], m['hit']['window']
    lo, hi = m['motion']['window']
    hl, hr = b['handL'], b['handR']
    gl, gr = g['handL'], g['handR']  # (where it comes down on its hands: flat on the ground)
    low = m['hit']['height'] < 0.9  # a bound's jaws strike lower than a pounce's
    c.key(0, **start)
    c.key(int(lo * 0.42), ease='smooth', **dict(rest_keys(b), hips=(0, -0.08, -0.1 * crouch), hips_rot=(-5, 0, 0), spine=(5, 0, 0), chest=(7, 0, 0), neck=(-9, 0, 0), head=(-9, 0, 0), jaw=(6, 0, 0),
                                                  earL=(-12, 0, 0), earR=(-12, 0, 0)))
    c.key(lo - 4, ease='smooth', hips=(0, -0.15, -0.17 * crouch), hips_rot=(-9, 0, 0), spine=(9, 0, 0), chest=(11, 0, 0), neck=(-13, 0, 0), head=(-13, 0, 0), jaw=(14, 0, 0),
          handL=hl + [0, 0, -0.07], handR=hr + [0, 0, -0.07], curlL=(10,), curlR=(10,), earL=(-16, 0, 0), earR=(-16, 0, 0))
    c.key(lo + 2, ease='in', hips=(0, -0.03, 0.05), hips_rot=(6, 0, 0), spine=(-3, 0, 0), chest=(-6, 0, 0), neck=(-6, 0, 0), head=(-10, 0, 0), jaw=(26, 0, 0),
          handL=hl + [-0.12, 0.3, 0.36], handR=hr + [0.12, 0.3, 0.36], handL_rot=(-22, 0, 0), handR_rot=(-22, 0, 0), curlL=(14,), curlR=(14,), spreadL=(10,), spreadR=(10,))
    c.key(h0, ease='linear', hips=(0, -0.02 - 0.05 * low, 0.2), hips_rot=(8 + 5 * low, 0, 0), spine=(0, 0, 0), chest=(-2, 0, 0), neck=(-4 + 4 * low, 0, 0), head=(-9 + 6 * low, 0, 0), jaw=(38 - 8 * low, 0, 0),
          handL=hl + [-0.17, 0.46 - 0.1 * low, 0.6], handR=hr + [0.17, 0.46 - 0.1 * low, 0.6], handL_rot=(-28, 0, 0), handR_rot=(-28, 0, 0), curlL=(10,), curlR=(10,), spreadL=(14,), spreadR=(14,),
          earL=(-18, 0, 0), earR=(-18, 0, 0))
    c.key(h1, ease='linear', hips=(0, -0.08, 0.25), hips_rot=(6, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(0, 3, 0), head=(-2, 8, 5), jaw=(-1, 0, 0),
          handL=gl + [-0.06, 0.03, 0.44], handR=gr + [0.06, 0.03, 0.44], handL_rot=(0, 0, 0), handR_rot=(0, 0, 0), curlL=(0,), curlR=(0,), spreadL=(0,), spreadR=(0,))
    c.key(h1 + 7, ease='smooth', hips=(0, -0.12, 0.18), spine=(7, 0, 0), chest=(7, 0, 0), neck=(0, -4, 0), head=(-1, -10, -6), jaw=(5, 0, 0),
          handL=gl + [-0.05, 0, 0.42], handR=gr + [0.05, 0, 0.42], earL=(6, 0, 0), earR=(6, 0, 0))
    c.key(h1 + 14, ease='smooth', hips=(0, -0.08, 0.13), spine=(5, 0, 0), chest=(5, 0, 0), neck=(0, 4, 0), head=(-2, 9, 5), jaw=(3, 0, 0), handL=gl + [-0.05, 0, 0.42], handR=gr + [0.05, 0, 0.42])
    back = f - h1 - 14  # then it pushes up off one hand and the other, and slumps upright again, the arms hanging
    c.key(h1 + 14 + back * 0.4, ease='smooth', hips=(0, -0.04, 0.06), spine=(2, 0, 0), chest=(2, 0, 0), neck=(0, 0, 0), head=(-2, 0, 0), jaw=(8, 0, 0),
          handL=hl + [0, 0.07, 0.14], handR=gr + [0.05, 0, 0.42], handL_rot=(16, 0, 0), curlL=HANG_CURL)
    c.key(h1 + 14 + back * 0.72, ease='smooth', hips=(0, -0.02, 0.02), spine=(1, 0, 0), chest=(1, 0, 0), jaw=(5, 0, 0), handL=hl, handR=hr + [0, 0.07, 0.14], handL_rot=HANG_ROT, handR_rot=(16, 0, 0),
          curlR=HANG_CURL)
    c.key(f, ease='smooth', **rest_keys(b))
    carried(c, (lo, hi), lift=lift, reach=-trail, tuck=38)
    c.mark(hit0=h0, hit1=h1, cry=max(2, lo - 10))
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, lo - 1)
    return c


def ghoul_worry_3(sk, mod):
    """Its third: it gathers the arm it has flung, drops low and pounces, its jaws closing where the game wounds."""
    b = base(sk, mod)
    m = GAME['moves']['ghoul_worry_3']
    return _pounce(Clip('ghoul_worry_3', m['frames'], base=b), b, m, _flung(b), 0.9, 0.2, 0.12, ground(sk, mod))


def ghoul_bound(sk, mod):
    """How it closes ground: back on its haunches, then a leap, thrown out flat, the jaws leading low, and down on its hands."""
    b = base(sk, mod)
    m = GAME['moves']['ghoul_bound']
    return _pounce(Clip('ghoul_bound', m['frames'], base=b), b, m, rest_keys(b), 1.15, 0.28, 0.26, ground(sk, mod))
