"""
The Deep One struck off its balance, and its fall (docs/creature_models/deep_one.md). Staggered, the lean trunk is thrown back, the gills
flare and the long paws fly up; it catches itself in its crouch. Its death ("Them things never died excep' they was kilt violent"): it
rears, the jaw wide, drops onto all four, and goes down flat on its white belly, the long arms out before it. Nothing of the staging is in
the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested
from keykit import Clip

from deep_one_clips import FEET, GAME
from deep_one_poses import four, gills, rest, way


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **gills(dict(r, hips=(0.0, 0.02, -0.06), hips_rot=(-8, 3, 2), spine=(-5, 0, 0), chest=(-10, 4, -3), neck=(-5, 0, 0), head=(-14, 5, -4), jaw=(22, 0, 0),
                                      handL=r['handL'] + [0.14, 0.3, 0.06], handR=r['handR'] + [-0.16, 0.34, 0.05], curlL=(0.0,), curlR=(0.0,)), 26.0, 6.0))
    c.key(14, ease='smooth', **gills(dict(r, hips=(0.0, 0.0, -0.07), hips_rot=(-6, 4, 2), spine=(-3, 0, 0), chest=(-7, 5, -3), neck=(-3, 2, 0), head=(-9, 6, -4), jaw=(14, 0, 0),
                                       handL=r['handL'] + [0.1, 0.2, 0.05], handR=r['handR'] + [-0.12, 0.24, 0.05], curlL=(8.0,), curlR=(8.0,)), 16.0, 4.0))
    c.key(24, ease='smooth', **gills(dict(r, hips=(0.0, -0.03, 0.02), hips_rot=(4, -2, 0), spine=(2, 0, 0), chest=(6, -3, 0), neck=(2, -2, 0), head=(4, -4, 2), jaw=(8, 0, 0),
                                       handL=r['handL'] + [0.03, 0.05, 0.04], handR=r['handR'] + [-0.03, 0.05, 0.04]), 8.0, 2.0))
    c.key(f, ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(8, ease='out', **gills(dict(r, hips=(0.0, 0.03, -0.07), hips_rot=(-10, 0, 3), spine=(-6, 0, 0), chest=(-12, 0, -4), neck=(-6, 0, 0), head=(-18, 6, -4), jaw=(32, 0, 0),
                                      handL=r['handL'] + [0.18, 0.36, 0.06], handR=r['handR'] + [-0.18, 0.32, 0.06], curlL=(0.0,), curlR=(0.0,)), 28.0, 10.0))  # reared, the jaw wide
    c.key(20, ease='smooth', **gills(way(r, four(b, head=6.0), 0.5), 18.0, 6.0))
    c.key(32, ease='smooth', **gills(dict(four(b, head=4.0), jaw=(22, 0, 0)), 14.0, 6.0))  # down onto all four
    flat = gills(dict(four(b, low=0.2, head=-6.0), hips=(0.0, -0.78, 0.3), hips_rot=(84, 0, 6), spine=(4, 0, 0), chest=(2, 0, 0), neck=(-14, 0, 0), head=(-22, 14, 0),
                      jaw=(16, 0, 0), handL=np.array([0.52, 0.12, 0.98]), handR=np.array([-0.46, 0.12, 0.86]), elbowL=(0.8, 0.5, 0.0), elbowR=(-0.8, 0.5, 0.0),
                      wristL=(0, 0, 0), wristR=(0, 0, 0), kneeL=(0.6, -0.4, 0.6), kneeR=(-0.6, -0.4, 0.6),
                      footL=np.asarray(r['footL']) + [0.06, 0.04, -0.3], footR=np.asarray(r['footR']) + [-0.06, 0.04, -0.3]), 4.0, 0.0)
    flat = rested(mod, sk, b, flat)
    c.key(52, ease='in', **flat)  # and down flat on its white belly, the long arms out before it
    c.key(f, ease='hold', **dict(flat, jaw=(8, 0, 0)))
    return c


def made():
    return (stagger, death)
