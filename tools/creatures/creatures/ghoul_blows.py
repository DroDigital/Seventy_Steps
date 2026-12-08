"""
The ghoul's blows (docs/CREATURE_MODELS.md §8 to §10): each its own move of the game (data/foeMoves.ts), its frames the move's and
what strikes inside the game's hit sphere on the frames the simulation opens it (check.py holds both). Here its two plain
blows: the snap of its jaws, and the rake of its arms as its painted attack shows them, one claw drawn back wide, then both
raked across before it. Its chain and its bound are in ghoul_chain.py, what it does from afar in ghoul_far.py.
"""

from __future__ import annotations

from math import cos, pi, radians, sin

import numpy as np

from keykit import Clip

from ghoul_clips import GAME, HANG_CURL, HANG_ROT, base




def polar(bearing, reach, height):
    """A point about the body: `bearing` degrees to its right of straight ahead (the game's arc), `reach` out, `height` up."""
    a = radians(bearing)
    return np.array([-sin(a) * reach, height, cos(a) * reach])


def rest_keys(b):
    """Every channel a blow keys, as it is carried: a blow's first key and (unless it runs on into another) its last."""
    return dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=b['handL'], handR=b['handR'],
                handL_rot=HANG_ROT, handR_rot=HANG_ROT, curlL=HANG_CURL, curlR=HANG_CURL, spreadL=(0,), spreadR=(0,), earL=(0, 0, 0), earR=(0, 0, 0),
                elbowR=(-0.6, 0.1, -0.8), elbowL=(0.6, 0.1, -0.8))


def carried(c, window, lift=0.07, reach=0.05, tuck=22.0, hands=''):
    """While the simulation carries the body over the ground its hooves are off it (and the hands named): nothing slides."""
    lo, hi = window

    def hop(fr, ch):
        if lo < fr < hi:
            up = sin(pi * (fr - lo) / (hi - lo))
            for side in 'LR':
                ch.add('foot' + side, (0, lift * up, reach * up))
                ch.add('foot' + side + '_rot', (tuck * up, 0, 0))
                ch.add('meta' + side, (12 * up,))
            for side in hands:
                ch.add('hand' + side, (0, 0.09 * up, 0.04 * up))
                ch.add('hand' + side + '_rot', (24 * up, 0, 0))
    c.layer(hop)


def ease(t):
    u = max(0.0, min(1.0, t))
    return u * u * (3 - 2 * u)


def ghoul_snap(sk, mod):
    """Its quick blow, the snap of its jaws (43 frames, the jaws on its hit sphere through frames 18 to 23, the body carried 0.6 m forward over 12 to 23):
    it rears and gapes, hops in, snaps and worries, and settles back."""
    m = GAME['moves']['ghoul_snap']
    f, (h0, h1) = m['frames'], m['hit']['window']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    c = Clip('ghoul_snap', f, base=b)
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=hl, handR=hr, handL_rot=HANG_ROT, handR_rot=HANG_ROT,
                curlL=HANG_CURL, curlR=HANG_CURL, earL=(0, 0, 0), earR=(0, 0, 0))
    c.key(0, **rest)
    # anticipation: back onto its haunches, the head up and aside, the jaws opening: the side it shows is the side it will snap from
    c.key(7, ease='out', hips=(0.02, -0.05, -0.09), hips_rot=(-7, 0, 0), spine=(-6, 0, 0), chest=(-8, 6, 3), neck=(-10, 5, 0), head=(-16, 12, 8), jaw=(22, 0, 0),
          handL=hl + [0, 0.02, 0.0], handR=hr, curlL=(14,), curlR=(14,), earL=(20, 0, 0), earR=(16, 0, 0))
    c.key(12, ease='smooth', hips=(0.02, -0.07, -0.11), hips_rot=(-9, 0, 0), spine=(-7, 0, 0), chest=(-9, 7, 3), neck=(-11, 6, 0), head=(-20, 13, 9), jaw=(33, 0, 0),
          handL=hl + [0, 0.03, 0.0], handR=hr, curlL=(20,), curlR=(20,), earL=(26, 0, 0), earR=(22, 0, 0))
    # the strike: thrown forward, the hands swung up as the body is carried, the neck out, the jaws level with their mark
    c.key(h0 - 2, ease='in', hips=(0.0, -0.05, 0.12), hips_rot=(2, 0, 0), spine=(3, 0, 0), chest=(2, -2, 0), neck=(-6, -2, 0), head=(-12, -3, 0), jaw=(36, 0, 0),
          handL=hl + [0, 0.1, 0.1], handR=hr + [0, 0.12, 0.12], handL_rot=(28, 0, 0), handR_rot=(32, 0, 0), curlL=(24,), curlR=(24,), earL=(30, 0, 0), earR=(28, 0, 0))
    c.key(h0, ease='linear', hips=(0.0, -0.08, 0.25), hips_rot=(3, 0, 0), spine=(4, 0, 0), chest=(3, -5, -2), neck=(-5, -5, 0), head=(-9, -8, -4), jaw=(30, 0, 0),
          handL=hl + [0, 0.07, 0.18], handR=hr + [0, 0.08, 0.2], handL_rot=(20, 0, 0), handR_rot=(22, 0, 0), curlL=(16,), curlR=(16,), earL=(30, 0, 0), earR=(28, 0, 0))
    c.key(h0 + 2, ease='linear', hips=(0.0, -0.09, 0.29), hips_rot=(4, 0, 0), spine=(4, 0, 0), chest=(4, -6, -2), neck=(-4, -6, 0), head=(-7, -10, -5), jaw=(-1, 0, 0),
          handL=hl + [0, 0.03, 0.21], handR=hr + [0, 0.04, 0.23], handL_rot=(8, 0, 0), handR_rot=(10, 0, 0), curlL=(6,), curlR=(6,), earL=(28, 0, 0), earR=(26, 0, 0))
    # the jaws shut: it worries what it has, a shake of the head
    c.key(h1, ease='linear', hips=(0.0, -0.09, 0.28), hips_rot=(4, 0, 0), spine=(4, 0, 0), chest=(4, 3, 2), neck=(-4, 5, 0), head=(-6, 10, 6), jaw=(-1, 0, 0),
          handL=hl + [0, 0.0, 0.22], handR=hr + [0, 0.0, 0.24], handL_rot=HANG_ROT, handR_rot=HANG_ROT, curlL=HANG_CURL, curlR=HANG_CURL, earL=(22, 0, 0), earR=(22, 0, 0))
    c.key(h1 + 5, ease='smooth', hips=(0.0, -0.06, 0.2), hips_rot=(3, 0, 0), spine=(3, 0, 0), chest=(3, -4, -2), neck=(-2, -4, 0), head=(-2, -8, -5), jaw=(5, 0, 0),
          handL=hl + [0, 0.0, 0.22], handR=hr + [0, 0.0, 0.24], handL_rot=HANG_ROT, handR_rot=HANG_ROT, earL=(12, 0, 0), earR=(10, 0, 0))
    # recovery: it draws back, one hand and then the other set back under it, licking its jaws
    c.key(h1 + 9, ease='smooth', hips=(0.0, -0.04, 0.12), hips_rot=(2, 0, 0), spine=(2, 0, 0), chest=(2, 0, 0), neck=(-1, 0, 0), head=(-3, 0, 0), jaw=(8, 0, 0),
          handL=hl + [0, 0.07, 0.1], handR=hr + [0, 0.0, 0.24], handL_rot=(16, 0, 0), handR_rot=HANG_ROT, earL=(8, 0, 0), earR=(6, 0, 0))
    c.key(h1 + 13, ease='smooth', hips=(0.0, -0.02, 0.06), hips_rot=(1, 0, 0), spine=(1, 0, 0), chest=(1, 1, 0), neck=(0, 2, 0), head=(-3, 4, 2), jaw=(10, 0, 0),
          handL=hl, handR=hr + [0, 0.07, 0.12], handL_rot=HANG_ROT, handR_rot=(16, 0, 0), earL=(4, 0, 0), earR=(3, 0, 0))
    c.key(h1 + 17, ease='smooth', hips=(0.0, -0.01, 0.02), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 1, 0), neck=(0, 1, 0), head=(-1, 2, 1), jaw=(6, 0, 0),
          handL=hl, handR=hr, handL_rot=HANG_ROT, handR_rot=HANG_ROT, earL=(2, 0, 0), earR=(1, 0, 0))
    c.key(f, ease='smooth', **rest)

    carried(c, m['motion']['window'])
    c.mark(hit0=h0, hit1=h1, cry=3)
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, 11)
    return c


def ghoul_rake(sk, mod):
    """Its heavy blow, the rake (50 frames, its hit sphere carried from its right round to its left through frames 22 to 28, no ground covered):
    it rears, the right claw drawn back wide and high, then throws both arms round before it, the right claw raking
    through the arc the game wounds along and the left flung out ahead of it, and slumps again turned half aside, its hands swung low before it."""
    m = GAME['moves']['ghoul_rake']
    f, (h0, h1) = m['frames'], m['hit']['window']
    a0, a1 = m['hit']['arc']
    reach, high = m['hit']['reach'], m['hit']['height']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    c = Clip('ghoul_rake', f, base=b)
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=hl, handR=hr, handL_rot=HANG_ROT, handR_rot=HANG_ROT,
                curlL=HANG_CURL, curlR=HANG_CURL, spreadL=(0,), spreadR=(0,), earL=(0, 0, 0), earR=(0, 0, 0), elbowR=(-0.6, 0.1, -0.8), elbowL=(0.6, 0.1, -0.8))
    c.key(0, **rest)
    # anticipation: the left arm braced low, the trunk winds to its right, the right claw comes up wide and back, the head stays on its mark
    c.key(8, ease='out', hips=(0.0, -0.04, -0.05), hips_rot=(-7, -9, 0), spine=(-5, -8, 0), chest=(-6, -16, -4), neck=(-3, 9, 0), head=(-5, 15, 2), jaw=(14, 0, 0),
          handR=polar(96, 0.98, 0.86), handR_rot=(-30, -90, 0), curlR=(-6,), spreadR=(12,), earL=(18, 0, 0), earR=(22, 0, 0), elbowR=(-0.8, 0.3, -0.6))
    c.key(16, ease='smooth', hips=(0.0, -0.06, -0.07), hips_rot=(-10, -13, 0), spine=(-7, -10, 0), chest=(-8, -22, -5), neck=(-4, 12, 0), head=(-7, 24, 3), jaw=(27, 0, 0),
          handR=polar(108, 1.02, 1.3), handR_rot=(-50, -100, 0), curlR=(-10,), spreadR=(18,), earL=(26, 0, 0), earR=(28, 0, 0), elbowR=(-0.8, 0.5, -0.5),
          handL=hl, handL_rot=HANG_ROT, curlL=HANG_CURL, spreadL=(0,), elbowL=(0.6, 0.1, -0.8))
    # the wind-back and the strike, a frame at a time: the trunk leads, turning to its left from its hips; the right claw is drawn a little further back as the
    # trunk starts, then thrown round, and is on the game's arc on every active frame
    span, rate = h1 - h0, (a1 - a0) / (h1 - h0)
    slow = (h0 - 16) * -rate - (108 - a0)  # (the pace gathered since the cocked claw of frame 16: at the window it is the arc's own)
    turn0 = -45 + 81 * ease((h0 - 17) / (h1 - 17))
    for fr in range(17, h1 + 1):
        p = (fr - h0) / span
        back = h0 - fr
        bearing = a0 + (a1 - a0) * p if p >= 0 else a0 - rate * back - slow * (back / (h0 - 16)) ** 2
        bearing = max(bearing, a1 + 15)  # the right arm ends short of the arc's far end, across its chest; the left hand is there
        turn = -45 + 81 * ease((fr - 17) / (h1 - 17))  # the whole trunk's turn to its left, shared out below
        go = ease((fr - 17) / (h0 - 17))  # how far the cocked arm has become the striking one
        thrown = ease(p + 0.3)  # the weight thrown forward behind it
        ahead = ease((fr - 16) / (h0 - 16))  # the left hand comes up before it as the right starts round (both claws out, as its painted attack has them)
        left = -20 - (turn - turn0) * max(0.0, p) ** 0.5  # and is carried out to its left by the trunk's turn, to the arc's far end
        rear = ease((p + 0.3) / 0.6)  # the head thrown up and back off the line of its own arm as the claw comes round under its jaw (selfhit.py)
        c.key(fr, ease='linear', hips=(0.05 * max(0, p), -0.06 - 0.01 * go, -0.07 + 0.01 * go + 0.17 * thrown), hips_rot=(-10 + go + 11 * thrown - 5 * rear, turn * 0.27, 0),
              spine=(-7 + go + 9 * thrown - 5 * rear, turn * 0.23, 0), chest=(-8 + 2 * go + 11 * thrown - 8 * rear, turn * 0.5, -5 + 5 * go + 3 * max(0, p)), neck=(-4 - 16 * rear, -turn * 0.3, 0),
              head=(-7 + go - 24 * rear, -turn * 0.52, 3 - 3 * go), jaw=(27 + 3 * go - 12 * rear, 0, 0),
              handR=polar(bearing, 1.02 + (reach - 0.2 - 1.02) * go - 0.14 * max(0.0, p - 0.6) / 0.4, 1.3 + (high + 0.05 - 1.3) * go - 0.07 * max(0.0, p)),
              handR_rot=(-50 + 12 * go, -bearing, 0), curlR=(-10 + 26 * go,), spreadR=(18 - 2 * go,), elbowR=(-0.8 + 0.4 * go, 0.5 - go, -0.5 - 0.2 * go + 0.9 * ease(p)),
              handL=hl + (polar(left, 0.95 + 0.12 * max(0.0, p), 1.0) - hl) * ahead, handL_rot=(-34 * ahead, -left * ahead, 0), curlL=(14 * ahead,), spreadL=(16 * ahead,), elbowL=(0.6, 0.1 - 0.4 * ahead, -0.8),
              earL=(26 + 2 * go + 10 * rear, 0, 0), earR=(36 + 2 * go + 12 * rear, 31 * rear, -27 * rear))  # (the right ear laid back and, as the head is thrown back, splayed out off the hump, selfhit.py)
    # (through the window the elbow is carried out before it, not back against its belly, so the arm comes down in front of its chest)
    # follow-through: the arms carry on round and down, the trunk past its mark, the head still up off the arm, the jaws snapping shut on nothing
    c.key(h1 + 4, ease='out', hips=(0.05, -0.08, 0.12), hips_rot=(3, 11, 0), spine=(4, 10, 0), chest=(6, 22, 4), neck=(-12, -13, 0), head=(-16, -20, -3), jaw=(4, 0, 0),
          handR=polar(-40, 0.86, 0.66), handR_rot=(-10, 40, 0), curlR=(22,), spreadR=(8,), elbowR=(-0.4, -0.5, 0.2),
          handL=polar(-104, 0.98, 0.62), handL_rot=(-10, 100, 0), curlL=(18,), spreadL=(8,), elbowL=(0.6, -0.2, -0.8), earL=(16, 0, 0), earR=(26, 31, -27))  # (the ear still splayed while the head is up)
    # recovery: both hands come down before it, the right across its front; then it sets the right back where it carries it and unwinds
    c.key(h1 + 9, ease='smooth', hips=(0.04, -0.06, 0.09), hips_rot=(2, 8, 0), spine=(3, 7, 0), chest=(5, 14, 2), neck=(-6, -8, 0), head=(-6, -12, -2), jaw=(8, 0, 0),
          handR=np.array([-0.08, 0.27, 0.72]), handR_rot=(0, 20, 0), curlR=(4,), spreadR=(0,), elbowR=(-0.6, 0.1, -0.8),
          handL=hl + [0.03, 0.0, -0.02], handL_rot=HANG_ROT, curlL=HANG_CURL, spreadL=(0,), elbowL=(0.6, 0.1, -0.8), earL=(8, 0, 0), earR=(10, 0, 0))
    c.key(h1 + 13, ease='smooth', hips=(0.02, -0.04, 0.05), hips_rot=(1, 4, 0), spine=(2, 4, 0), chest=(3, 8, 1), neck=(0, -4, 0), head=(1, -6, -1), jaw=(9, 0, 0),
          handR=np.array([-0.36, 0.37, 0.48]), handR_rot=(14, 8, 0), curlR=(8,), handL=hl + [0.03, 0.0, -0.02], earL=(4, 0, 0), earR=(5, 0, 0))
    c.key(h1 + 17, ease='smooth', hips=(0.01, -0.02, 0.02), hips_rot=(0, 1, 0), spine=(1, 1, 0), chest=(1, 2, 0), neck=(0, -1, 0), head=(0, -2, 0), jaw=(5, 0, 0),
          handR=hr, handR_rot=HANG_ROT, curlR=HANG_CURL, handL=hl + [0.02, 0.0, -0.01], earL=(2, 0, 0), earR=(2, 0, 0))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=5)
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, f)
    return c
