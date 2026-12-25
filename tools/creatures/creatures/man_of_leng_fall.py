"""
The Man of Leng struck off its balance, and its fall (docs/creature_models/man_of_leng.md: "On death the torch falls first").
Staggered, it is knocked back upright, the torch thrown up and out to its side and the spear held, the wide mouth open, and finds its
poise again. Its death: struck, the torch's hand drops and opens and the torch tips over out of the fingers, its head down to the
ground (it falls first: a rigid part cannot leave the hand, so it hangs from the loosened fist to the ground); then it sinks to its
knees in the robe, the spear's butt to the ground, and falls forward onto its side, the spear laid along the ground.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested, uncarried
from keykit import Clip

from man_of_leng_clips import FEET, GAME, rest
from man_of_leng_hold import hold


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **dict(r, hips=(0.0, -0.01, -0.06), hips_rot=(-8, 3, 2), spine=(-5, 0, 0), chest=(-10, 4, -3), neck=(-4, 0, 0),
                                head=(-10, 4, -3), jaw=(22, 0, 0), handL=np.asarray(r['handL']) + [0.18, 0.12, -0.08],
                                handR=np.asarray(r['handR']) + [-0.06, 0.1, -0.06]))
    c.key(15, ease='smooth', **dict(r, hips=(0.0, -0.02, -0.05), hips_rot=(-5, 3, 2), chest=(-6, 4, -2), head=(-6, 4, -2), jaw=(12, 0, 0),
                                    handL=np.asarray(r['handL']) + [0.1, 0.07, -0.05], handR=np.asarray(r['handR']) + [-0.04, 0.06, -0.04]))
    c.key(24, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.01), hips_rot=(3, -2, 0), chest=(4, -2, 0), head=(2, -2, 1), jaw=(6, 0, 0)))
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
    struck = dict(r, hips=(0.0, 0.0, -0.05), hips_rot=(-8, 0, 3), chest=(-10, 0, -3), head=(-12, 5, -4), jaw=(26, 0, 0),
                  handL=np.asarray(r['handL']) + [0.08, 0.1, -0.04], handR=np.asarray(r['handR']) + [-0.06, 0.12, -0.04])
    c.key(8, ease='out', **struck)
    dropped = dict(struck, hips=(0.0, -0.03, -0.03), hips_rot=(-2, 0, 2), chest=(2, 6, -2), head=(6, 8, -2), jaw=(18, 0, 0),
                   handL=np.array([0.3, 0.86, 0.16]), elbowL=(0.8, 0.0, -0.6), wristL=(0.0, 40.0, 30.0), curlL=(30.0,), thumbL=(10.0,), torch=(0.0, 0.0, 0.0))
    c.key(18, ease='smooth', **dropped)  # the torch's hand drops and opens
    tipped = dict(dropped, wristL=(0.0, 40.0, 55.0), curlL=(14.0,), thumbL=(0.0,), torch=(70.0, 0.0, 0.0))
    c.key(26, ease='in', **tipped)  # the torch tips out of the fingers, its head to the ground
    kneel = dict(tipped, hips=(0.0, -0.5, -0.04), hips_rot=(6, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(-4, 0, 0), head=(8, 0, 0), jaw=(16, 0, 0),
                 kneeL=(0.2, 0.0, 1.0), kneeR=(-0.2, 0.0, 1.0), handL=np.array([0.36, 0.52, 0.3]), handR=np.array([-0.36, 0.7, 0.36]),
                 footL=np.asarray(r['footL']) + [0.0, 0.0, -0.08], footR=np.asarray(r['footR']) + [0.0, 0.0, -0.08],
                 toeL=(40.0,), toeR=(40.0,), footL_rot=(50, -6, 0), footR_rot=(50, 6, 0))
    kneel = hold(mod, sk, kneel, 'R', 'palmR', (-0.42, 0.82, 0.3), 'spear', (-0.1, 1.0, 0.25), room=0.1, cost=0.0015)
    c.key(40, ease='smooth', **kneel)  # sunk onto its knees in the robe, leaning on the spear
    c.key(48, ease='smooth', **dict(kneel, chest=(6, 0, 0), head=(14, 0, 0)))
    side = uncarried(mod, dict(kneel, hips=(-0.1, -0.7, 0.3), hips_rot=(60, 0, -40), spine=(8, 0, 0), chest=(6, 0, -6), neck=(-6, 0, 4), head=(-10, 16, 8),
                               jaw=(22, 0, 0), handL=np.array([0.36, 0.2, 0.86]), elbowL=(0.8, 0.4, 0.0), elbowR=(-0.8, 0.4, 0.0), curlR=(40.0,)), 0.6, hips=False)
    side = hold(mod, sk, side, 'R', 'palmR', (-0.56, 0.1, 0.7), 'spear', (0.2, 0.0, 1.0), room=0.1, cost=0.0015)
    side = rested(mod, sk, b, side)
    c.key(62, ease='in', **side)  # forward onto its side, the spear along the ground
    c.key(f, ease='hold', **dict(side, jaw=(14, 0, 0)))
    return c


def made():
    return (stagger, death)
