"""
The Innsmouth man struck off its balance, and its fall (docs/creature_models/innsmouth_hybrid.md). Staggered, the stooped trunk is thrown
back, the lantern swinging wide and the free hand flung up; it catches itself. Its death: it reels, its knees give, and it pitches forward
on its face, the lantern dropped before it. Nothing of it is in the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested, uncarried
from keykit import Clip

from innsmouth_hybrid_blows import rest
from innsmouth_hybrid_clips import FEET, GAME


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **dict(r, hips=(0.0, 0.01, -0.05), hips_rot=(-8, 3, 2), spine=(-5, 0, 0), chest=(-10, 4, -3), neck=(-4, 0, 0), head=(-12, 5, -4),
                                jaw=(18, 0, 0), handL=b['handL'] + [0.08, 0.18, -0.06], handR=b['handR'] + [-0.08, 0.3, -0.06], lantern=(-30, 0, 20)))
    c.key(15, ease='smooth', **dict(r, hips=(0.0, 0.0, -0.06), hips_rot=(-5, 3, 2), chest=(-6, 4, -2), head=(-7, 5, -3), jaw=(10, 0, 0),
                                    handL=b['handL'] + [0.05, 0.1, -0.04], handR=b['handR'] + [-0.05, 0.16, -0.04], lantern=(14, 0, -10)))
    c.key(24, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.01), hips_rot=(4, -2, 0), chest=(5, -2, 0), head=(3, -3, 1), jaw=(6, 0, 0), lantern=(-6, 0, 4)))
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
    c.key(8, ease='out', **dict(r, hips=(0.0, 0.0, -0.05), hips_rot=(-8, 0, 3), chest=(-10, 0, -3), head=(-14, 6, -4), jaw=(24, 0, 0),
                                handL=b['handL'] + [0.08, 0.2, -0.04], handR=b['handR'] + [-0.08, 0.24, -0.04], lantern=(-24, 0, 10)))
    kneel = dict(r, hips=(0.0, -0.42, -0.04), hips_rot=(10, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(-4, 0, 0), head=(4, 0, 0), jaw=(14, 0, 0),
                 kneeL=(0.3, 0.0, 1.0), kneeR=(-0.3, 0.0, 1.0), handL=np.array([0.42, 0.66, 0.36]), handR=np.array([-0.4, 0.7, 0.36]), lantern=(0, 0, 0),
                 footL=np.asarray(b['footL']) + [0.0, 0.0, -0.06], footR=np.asarray(b['footR']) + [0.0, 0.0, -0.06], toeL=(40.0,), toeR=(40.0,),
                 footL_rot=(50, -10, 0), footR_rot=(50, 10, 0))
    c.key(26, ease='smooth', **kneel)  # down on its knees
    c.key(36, ease='smooth', **dict(kneel, chest=(4, 0, 0), head=(-4, 0, 0), jaw=(18, 0, 0)))
    flat = uncarried(mod, dict(kneel, hips=(0.0, -0.66, 0.42), hips_rot=(74, 0, 4), spine=(8, 0, 0), chest=(6, 0, 0), neck=(-8, 0, 0), head=(-14, 18, 0),
                               jaw=(16, 0, 0), handL=np.array([0.6, 0.16, 0.9]), handR=np.array([-0.5, 0.18, 0.74]), elbowL=(0.8, 0.4, 0.0), elbowR=(-0.8, 0.4, 0.0),
                               lantern=(80, 0, 0)), 0.6, hips=False)
    flat = rested(mod, sk, b, flat)
    c.key(52, ease='in', **flat)  # and down on its face, the lantern let go before it
    c.key(f, ease='hold', **dict(flat, jaw=(8, 0, 0)))
    return c


def made():
    return (stagger, death)
