"""
The K'n-yan Dweller struck off its balance, and its fall (docs/creature_models/kn_yan_dweller.md). Staggered, it is knocked back a
step's worth upright, the bare hand thrown out to its side and the sword held, and finds its poise again. Its death: it sinks to its
knees in the robe, the sword's point to the ground, and falls forward onto its side, the sword let go across the hem. The tale stages
neither: invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested, uncarried
from keykit import Clip

from kn_yan_dweller_clips import FEET, GAME, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **dict(r, hips=(0.0, -0.01, -0.06), hips_rot=(-8, 3, 2), spine=(-5, 0, 0), chest=(-10, 4, -3), neck=(-4, 0, 0),
                                head=(-10, 4, -3), jaw=(12, 0, 0), handL=np.asarray(r['handL']) + [0.2, 0.2, -0.04],
                                handR=np.asarray(r['handR']) + [-0.08, 0.14, -0.06]))
    c.key(15, ease='smooth', **dict(r, hips=(0.0, -0.02, -0.05), hips_rot=(-5, 3, 2), chest=(-6, 4, -2), head=(-6, 4, -2), jaw=(6, 0, 0),
                                    handL=np.asarray(r['handL']) + [0.12, 0.12, -0.02], handR=np.asarray(r['handR']) + [-0.05, 0.08, -0.04]))
    c.key(24, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.01), hips_rot=(3, -2, 0), chest=(4, -2, 0), head=(2, -2, 1)))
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
    c.key(8, ease='out', **dict(r, hips=(0.0, 0.0, -0.05), hips_rot=(-8, 0, 3), chest=(-10, 0, -3), head=(-12, 5, -4), jaw=(18, 0, 0),
                                handL=np.asarray(r['handL']) + [0.1, 0.24, -0.04], handR=np.asarray(r['handR']) + [-0.06, 0.16, -0.04]))
    kneel = dict(r, hips=(0.0, -0.5, -0.04), hips_rot=(6, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(-4, 0, 0), head=(8, 0, 0), jaw=(10, 0, 0),
                 kneeL=(0.2, 0.0, 1.0), kneeR=(-0.2, 0.0, 1.0), handL=np.array([0.4, 0.74, 0.36]), handR=np.array([-0.4, 0.66, 0.4]),
                 wristR=(-60, 0, 0), footL=np.asarray(r['footL']) + [0.0, 0.0, -0.08], footR=np.asarray(r['footR']) + [0.0, 0.0, -0.08],
                 toeL=(40.0,), toeR=(40.0,), footL_rot=(50, -6, 0), footR_rot=(50, 6, 0))
    c.key(28, ease='smooth', **kneel)  # sunk onto its knees in the robe, the sword's point to the ground
    c.key(40, ease='smooth', **dict(kneel, chest=(6, 0, 0), head=(14, 0, 0)))
    side = uncarried(mod, dict(kneel, hips=(-0.1, -0.7, 0.3), hips_rot=(60, 0, -40), spine=(8, 0, 0), chest=(6, 0, -6), neck=(-6, 0, 4), head=(-10, 16, 8),
                               jaw=(12, 0, 0), handL=np.array([0.36, 0.2, 0.86]), handR=np.array([-0.56, 0.1, 0.7]), elbowL=(0.8, 0.4, 0.0),
                               elbowR=(-0.8, 0.4, 0.0), curlR=(30.0,), wristR=(-20, 0, 0)), 0.6, hips=False)
    side = rested(mod, sk, b, side)
    c.key(56, ease='in', **side)  # forward onto its side, the sword across the hem
    c.key(f, ease='hold', **dict(side, jaw=(8, 0, 0)))
    return c


def made():
    return (stagger, death)
