"""
The standing serpent man struck off its balance, and its fall (docs/creature_models/serpent_man.md). Staggered, it is thrown back, the
neck whipping after the trunk and the jaw wide, and draws itself up again. Its death: the head thrown back on the long neck, the knees
giving, it drops onto its knees and falls on its side, the neck laid out along the ground and the jaw open. Invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested, uncarried
from keykit import Clip

from serpent_man_clips import FEET, GAME, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **dict(r, hips=(0.0, -0.01, -0.06), hips_rot=(-8, 3, 2), spine=(-5, 0, 0), chest=(-10, 4, -3), neck=(-14, 4, 0),
                                head=(16, 6, -4), jaw=(24, 0, 0), handL=np.asarray(r['handL']) + [0.16, 0.18, -0.04],
                                handR=np.asarray(r['handR']) + [-0.16, 0.18, -0.04]))
    c.key(15, ease='smooth', **dict(r, hips=(0.0, -0.02, -0.05), hips_rot=(-5, 3, 2), chest=(-6, 4, -2), neck=(-6, 2, 0), head=(4, 6, -2),
                                    jaw=(12, 0, 0), handL=np.asarray(r['handL']) + [0.1, 0.1, -0.02], handR=np.asarray(r['handR']) + [-0.1, 0.1, -0.02]))
    c.key(24, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.01), hips_rot=(3, -2, 0), chest=(4, -2, 0), neck=(3, -2, 0), head=(-2, -3, 1)))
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
    c.key(8, ease='out', **dict(r, hips=(0.0, 0.0, -0.05), hips_rot=(-8, 0, 3), chest=(-10, 0, -3), neck=(-16, 4, 0), head=(18, 6, -4), jaw=(30, 0, 0),
                                handL=np.asarray(r['handL']) + [0.12, 0.24, -0.04], handR=np.asarray(r['handR']) + [-0.12, 0.24, -0.04]))
    kneel = dict(r, hips=(0.0, -0.52, -0.06), hips_rot=(6, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(6, 0, 0), head=(10, 0, 0), jaw=(16, 0, 0),
                 kneeL=(0.3, 0.0, 1.0), kneeR=(-0.3, 0.0, 1.0), handL=np.array([0.36, 0.62, 0.34]), handR=np.array([-0.36, 0.62, 0.34]),
                 footL=np.asarray(r['footL']) + [0.0, 0.0, -0.12], footR=np.asarray(r['footR']) + [0.0, 0.0, -0.12],
                 toeL=(40.0,), toeR=(40.0,), footL_rot=(50, -10, 0), footR_rot=(50, 10, 0))
    c.key(28, ease='smooth', **kneel)  # onto its knees
    side = uncarried(mod, dict(kneel, hips=(-0.12, -0.72, 0.24), hips_rot=(56, 0, -46), spine=(8, 0, 0), chest=(6, 0, -6), neck=(-14, 0, 8),
                               head=(-10, 18, 10), jaw=(22, 0, 0), handL=np.array([0.36, 0.2, 0.8]), handR=np.array([-0.6, 0.1, 0.6]),
                               elbowL=(0.8, 0.4, 0.0), elbowR=(-0.8, 0.4, 0.0), curlL=(50.0,), curlR=(50.0,)), 0.6, hips=False)
    side = rested(mod, sk, b, side)
    c.key(48, ease='in', **side)  # on its side, the neck laid out, the jaw open
    c.key(f, ease='hold', **dict(side, jaw=(18, 0, 0)))
    return c


def made():
    return (stagger, death)
