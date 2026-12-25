"""
The Y'm-bhi struck off its balance, and its fall (docs/creature_models/ym_bhi.md). Staggered, it is knocked back upright, the arms hung
out and stiff, and bows again as it was, without a sound. Its death, as the sheet asks: the legs fold under it, and as they go the right
hand tries once more, reaching and closing on nothing; it goes down onto its knees, then forward onto its face, the hand still half
closed. Nothing of the staging is in the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested, uncarried
from keykit import Clip

from ym_bhi_clips import FEET, GAME, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **dict(r, hips=(0.0, -0.03, -0.07), hips_rot=(-10, -3, 2), spine=(-6, 0, 0), chest=(-10, -3, -2), neck=(-4, 0, 0),
                                head=(-8, -4, -2), handL=r['handL'] + [0.16, 0.16, -0.02], handR=r['handR'] + [-0.18, 0.14, -0.02],
                                curlL=(0.0,), curlR=(0.0,), jaw=(14, 0, 0)))
    c.key(16, ease='smooth', **dict(r, hips=(0.0, -0.05, -0.06), hips_rot=(-5, -4, 1), spine=(-3, 0, 0), chest=(-6, -4, -1), head=(-4, -4, -2),
                                    handL=r['handL'] + [0.1, 0.08, 0.02], handR=r['handR'] + [-0.1, 0.08, 0.02]))
    c.key(25, ease='smooth', **dict(r, hips=(0.0, -0.03, 0.02), hips_rot=(5, 2, 0), chest=(3, 2, 0), head=(2, 2, 1)))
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
    c.key(8, ease='out', **dict(r, hips=(0.0, -0.02, -0.05), hips_rot=(-8, 0, 2), chest=(-8, 0, -2), head=(-10, 4, -2), jaw=(16, 0, 0),
                                handL=r['handL'] + [0.12, 0.2, 0.0], handR=r['handR'] + [-0.1, 0.2, 0.0], curlL=(0.0,), curlR=(0.0,)))
    try_ = dict(r, hips=(0.0, -0.36, 0.04), hips_rot=(10, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), head=(-6, 0, 0), jaw=(10, 0, 0),
                kneeL=(0.4, 0.0, 1.0), kneeR=(-0.4, 0.0, 1.0), handR=np.array([-0.24, 0.92, 0.66]), elbowR=(-0.6, 0.2, -0.6), curlR=(-10.0,),
                handL=r['handL'] + [0.08, -0.12, 0.1])
    c.key(26, ease='smooth', **try_)  # the legs folding, the right hand reaching once more
    c.key(36, ease='smooth', **dict(try_, hips=(0.0, -0.5, 0.06), curlR=(70.0,), thumbR=(40.0,)))  # and closing on nothing
    knees = dict(try_, hips=(0.0, -0.62, 0.02), hips_rot=(18, 0, 0), kneeL=(0.3, 0.0, 1.0), kneeR=(-0.3, 0.0, 1.0),
                 footL=np.asarray(r['footL']) + [0.0, 0.0, -0.3], footR=np.asarray(r['footR']) + [0.0, 0.0, -0.3],
                 footL_rot=(60, 0, 0), footR_rot=(60, 0, 0), handR=np.array([-0.26, 0.4, 0.64]), curlR=(60.0,), thumbR=(30.0,),
                 handL=np.array([0.3, 0.4, 0.5]))
    c.key(46, ease='in', **knees)  # down on its knees
    face = uncarried(mod, dict(r, hips=(0.0, -0.74, 0.3), hips_rot=(82, 0, 4), spine=(4, 0, 0), chest=(2, 0, 0), neck=(-10, 0, 0), head=(-14, 18, 0),
                               kneeL=(0.3, 0.0, 1.0), kneeR=(-0.3, 0.0, 1.0), footL=np.asarray(r['footL']) + [0.0, 0.0, -0.5],
                               footR=np.asarray(r['footR']) + [0.0, 0.0, -0.46], footL_rot=(80, 0, 0), footR_rot=(80, 0, 0),
                               handL=np.array([0.5, 0.06, 0.7]), handR=np.array([-0.46, 0.06, 1.0]), elbowL=(0.8, 0.4, 0.0), elbowR=(-0.8, 0.4, 0.0),
                               curlL=(30.0,), curlR=(56.0,), thumbL=(10.0,), thumbR=(30.0,), jaw=(14, 0, 0)), 0.6)
    face = rested(mod, sk, b, face)
    c.key(60, ease='in', **face)  # forward onto its face
    c.key(f, ease='hold', **dict(face, curlR=(60.0,)))
    return c


def made():
    return (stagger, death)
