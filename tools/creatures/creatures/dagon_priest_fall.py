"""
The priest struck off its balance, and its fall (docs/creature_models/dagon_priest.md). Staggered, the humped trunk is thrown back, the
tiara rocking and the paws flung up in their sleeves; it catches itself. Its death: it reels, sinks onto its knees in its robes, and
falls forward on its face, the tiara striking the ground before it. Nothing of it is in the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested, uncarried
from keykit import Clip

from dagon_priest_blows import rest
from dagon_priest_clips import FEET, GAME


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **dict(r, hips=(0.0, 0.01, -0.05), hips_rot=(-8, 3, 2), spine=(-5, 0, 0), chest=(-10, 4, -3), neck=(-4, 0, 0), head=(-12, 5, -4),
                                jaw=(20, 0, 0), handL=b['handL'] + [0.06, 0.22, -0.06], handR=b['handR'] + [-0.06, 0.26, -0.08], charm=(-30, 0, 20)))
    c.key(15, ease='smooth', **dict(r, hips=(0.0, 0.0, -0.06), hips_rot=(-5, 3, 2), chest=(-6, 4, -2), head=(-7, 5, -3), jaw=(12, 0, 0),
                                    handL=b['handL'] + [0.04, 0.14, -0.04], handR=b['handR'] + [-0.04, 0.16, -0.05], charm=(10, 0, -10)))
    c.key(24, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.01), hips_rot=(4, -2, 0), chest=(5, -2, 0), head=(3, -3, 1), jaw=(6, 0, 0)))
    c.key(f, ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    r = dict(rest(b), footL=b['footL'], footR=b['footR'], footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], kneeL=b['kneeL'], kneeR=b['kneeR'],
             toeL=(0.0,), toeR=(0.0,))
    c.key(0, **r)
    c.key(8, ease='out', **dict(r, hips=(0.0, 0.0, -0.05), hips_rot=(-8, 0, 3), chest=(-10, 0, -3), head=(-14, 6, -4), jaw=(26, 0, 0),
                                handL=b['handL'] + [0.08, 0.24, -0.04], handR=b['handR'] + [-0.08, 0.2, -0.04], charm=(-30, 0, 0)))
    kneel = dict(r, hips=(0.0, -0.46, -0.04), hips_rot=(6, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(-4, 0, 0), head=(6, 0, 0), jaw=(14, 0, 0),
                 kneeL=(0.2, 0.0, 1.0), kneeR=(-0.2, 0.0, 1.0), handL=np.array([0.44, 0.72, 0.42]), handR=np.array([-0.44, 0.72, 0.42]), charm=(10, 0, 0),
                 footL=np.asarray(b['footL']) + [0.0, 0.0, -0.06], footR=np.asarray(b['footR']) + [0.0, 0.0, -0.06], toeL=(40.0,), toeR=(40.0,),
                 footL_rot=(50, -6, 0), footR_rot=(50, 6, 0))
    c.key(26, ease='smooth', **kneel)  # sunk onto its knees in its robes
    c.key(36, ease='smooth', **dict(kneel, chest=(4, 0, 0), head=(-4, 0, 0), jaw=(20, 0, 0)))
    flat = uncarried(mod, dict(kneel, hips=(0.0, -0.66, 0.42), hips_rot=(74, 0, 4), spine=(8, 0, 0), chest=(6, 0, 0), neck=(-8, 0, 0), head=(-14, 18, 0),
                               jaw=(18, 0, 0), handL=np.array([0.5, 0.2, 0.95]), handR=np.array([-0.56, 0.2, 0.8]), elbowL=(0.8, 0.4, 0.0), elbowR=(-0.8, 0.4, 0.0),
                               charm=(30, 0, 0)), 0.6, hips=False)
    flat = rested(mod, sk, b, flat)
    c.key(52, ease='in', **flat)  # and down on its face, the tiara struck to the ground before it
    c.key(f, ease='hold', **dict(flat, jaw=(8, 0, 0)))
    return c


def made():
    return (stagger, death)
