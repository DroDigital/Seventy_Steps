"""
The Gyaa-yothn struck off its balance, and its fall (docs/creature_models/gyaa_yothn.md). Staggered, it is rocked back onto its
haunches, the forefeet stamping and the head thrown up, and settles square again. Its death: the forelegs buckle and it goes down on
its knees, the head low; the hind end sinks after; it rolls over heavily onto its right side and the legs stretch out and are still,
the lip slack. None of it is in the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip
from rig import euler, qinv, qmul, qrot

from gyaa_yothn_clips import GAME, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    back = dict(r, hips=(0.0, -0.06, -0.12), hips_rot=(-6, 4, 0), spine=(-3, 0, 0), chest=(-4, 3, 0), neck=(-14, 6, 0), head=(-10, 8, 4),
                jaw=(16, 0, 0), handL=hl + [0.0, 0.12, 0.02], handR=hr + [0.0, 0.05, -0.04], handL_rot=(-30, 0, 0), handR_rot=(-12, 0, 0))
    c.key(7, ease='out', **back)
    c.key(15, ease='smooth', **dict(back, handL=hl + [0.0, 0.0, -0.08], handL_rot=(0, 0, 0), handR=hr + [0.0, 0.1, 0.0],
                                    handR_rot=(-24, 0, 0), neck=(-8, -4, 0), head=(-6, -6, -2)))  # the forefeet stamping
    c.key(24, ease='smooth', **dict(r, hips=(0.0, -0.02, -0.03), jaw=(8, 0, 0)))
    c.key(f, ease='smooth', **r)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handL', 24, f)
    c.plant('handR', 24, f)
    return c


def _rolled(sk, was, now):
    """Each leg's target and its foot's turn where they lay against the body in `was`, carried round with the hips into `now`: the
    legs hold their fold while the trunk rolls over (a target left where it lay swings a limb through its own joint)."""
    root = sk.head[sk.index('hips')]
    before = root + np.asarray(was['hips'])
    after = root + np.asarray(now['hips'])
    turn = qmul(euler(*now['hips_rot']), qinv(euler(*was['hips_rot'])))
    out = {}
    for k in ('handL', 'handR', 'footL', 'footR'):
        out[k] = after + qrot(turn, np.asarray(was[k]) - before)
        out[k + '_rot'] = np.add(was.get(k + '_rot', (0.0, 0.0, 0.0)), now['hips_rot']) - np.asarray(was['hips_rot'])
    return out


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    c = Clip('death', f, base=b)
    r = rest(b)
    hl, hr, fl, fr = r['handL'], r['handR'], r['footL'], r['footR']
    c.key(0, **r)
    c.key(8, ease='out', **dict(r, hips=(0.0, 0.0, -0.04), neck=(-12, 0, 0), head=(-8, 0, 0), jaw=(18, 0, 0)))
    knees = dict(r, hips=(0.0, -0.24, 0.02), hips_rot=(10, 0, 0), chest=(4, 0, 0), neck=(-4, 0, 0), head=(-4, 0, 0), jaw=(10, 0, 0),
                 handL=hl + [0.09, -0.2, 0.2], handR=hr + [-0.09, -0.2, 0.2], handL_rot=(-80, 0, 0), handR_rot=(-80, 0, 0))  # (the knees out beside the brisket, the head held up)
    c.key(26, ease='smooth', **knees)  # down on its knees
    sunk = dict(knees, hips=(0.0, -0.44, 0.0), hips_rot=(2, 0, 0), footL=fl + [0.17, -0.2, 0.1], footR=fr + [-0.17, -0.2, 0.1],
                footL_rot=(70, 0, 0), footR_rot=(70, 0, 0), neck=(-10, 0, 0), head=(-6, 0, 0))  # the hocks folded out beside the belly, the head up
    c.key(42, ease='smooth', **sunk)  # the hind end after it
    tipping = dict(sunk, hips=(0.12, -0.54, 0.0), hips_rot=(1, 0, -40), chest=(2, 0, -2), neck=(-4, 0, -4), head=(-2, 2, -6))
    tipping.update(_rolled(sk, sunk, tipping))  # the legs kept folded as they were against the body, turned over with it
    c.key(50, ease='smooth', **tipping)  # going over: the upper legs kept folded on the side coming up, clear of the lower and the head
    side = dict(r, hips=(0.24, -0.62, 0.0), hips_rot=(0, 0, -78), spine=(0, 0, -2), chest=(2, 0, -4), neck=(8, 0, -6), head=(4, 4, -10),
                jaw=(14, 0, 0), handL=np.array([-0.46, 0.5, 0.64]), handR=np.array([-0.7, 0.06, 0.12]), footL=np.array([-0.46, 0.48, -0.98]),
                footR=np.array([-0.7, 0.04, -0.46]), handL_rot=(0, 0, -70), handR_rot=(0, 0, -78), footL_rot=(0, 0, -70), footR_rot=(0, 0, -78))
    c.key(58, ease='in', **side)  # rolled heavily onto its right side, the upper legs out past the lower, not over them; the lower gathered
    still = dict(side, handL=np.array([-0.5, 0.5, 0.7]), footL=np.array([-0.5, 0.48, -1.04]), jaw=(18, 0, 0), head=(6, 6, -12))
    c.key(68, ease='smooth', **still)  # the legs stretched out
    c.key(f, ease='hold', **still)
    c.plant('footL', 0, 26)
    c.plant('footR', 0, 26)
    return c


def made():
    return (stagger, death)

