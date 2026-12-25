"""
The Beast in the Cave struck off its balance, and its fall (docs/creature_models/beast_in_the_cave.md). Staggered, it is thrown up
and back, the open hands flung wide, and crouches again. Its death, as the tale has it ("the creature ... rolled over upon its back"):
the knees go, it sits back onto its heels, and rolls over onto its back, and as it rolls the lips try to form a sound, twice, softly;
the hands stay open. The roll is the tale's; the rest of the staging is invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested, uncarried
from keykit import Clip

from beast_in_the_cave_clips import FEET, GAME, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **dict(r, hips=(0.0, 0.02, -0.08), hips_rot=(-12, -4, 2), spine=(-6, 0, 0), chest=(-12, -4, -2), neck=(-6, 0, 0),
                                head=(-10, -5, -3), handL=r['handL'] + [0.2, 0.16, -0.04], handR=r['handR'] + [-0.22, 0.14, -0.04],
                                curlL=(-10.0,), curlR=(-10.0,), jaw=(12, 0, 0)))
    c.key(16, ease='smooth', **dict(r, hips=(0.0, -0.03, -0.07), hips_rot=(-6, -4, 1), spine=(-3, 0, 0), chest=(-6, -4, -1), head=(-4, -4, -2),
                                    handL=r['handL'] + [0.12, 0.08, 0.0], handR=r['handR'] + [-0.12, 0.08, 0.0]))
    c.key(25, ease='smooth', **dict(r, hips=(0.0, -0.05, 0.02), hips_rot=(6, 2, 0), chest=(4, 2, 0), head=(2, 2, 2)))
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
    c.key(8, ease='out', **dict(r, hips=(0.0, -0.02, -0.06), hips_rot=(-10, 0, 2), chest=(-10, 0, -2), head=(-12, 4, -2), jaw=(10, 0, 0),
                                handL=r['handL'] + [0.14, 0.18, 0.0], handR=r['handR'] + [-0.12, 0.18, 0.0], curlL=(-8.0,), curlR=(-8.0,)))
    sit = dict(r, hips=(0.0, -0.56, -0.12), hips_rot=(-6, 0, 0), spine=(6, 0, 0), chest=(8, 0, 0), neck=(-4, 0, 0), head=(-10, 6, 4),
               kneeL=(0.4, 0.0, 1.0), kneeR=(-0.4, 0.0, 1.0), footL_rot=(0, -8, 0), footR_rot=(0, 8, 0),
               handL=np.array([0.36, 0.2, 0.06]), handR=np.array([-0.36, 0.2, 0.02]), jaw=(2, 0, 0))
    c.key(28, ease='in', **sit)  # down onto its heels, the hands out to the ground
    c.key(36, ease='smooth', **dict(sit, jaw=(16, 0, 0)))  # the lips try once
    back = uncarried(mod, dict(r, hips=(0.0, -0.78, -0.5), hips_rot=(-84, 0, -6), spine=(-4, 0, 0), chest=(-4, 0, 0), neck=(6, 0, 0),
                               head=(10, -24, 0), kneeL=(0.5, 0.0, 1.0), kneeR=(-0.3, 0.0, 1.0),
                               footL=np.asarray(r['footL']) + [0.06, 0.18, -0.12], footR=np.asarray(r['footR']) + [-0.04, 0.0, 0.1],
                               footL_rot=(-30, 0, 0), footR_rot=(-50, 0, 0), handL=np.array([0.66, 0.08, -0.4]),
                               handR=np.array([-0.62, 0.08, -0.2]), elbowL=(0.8, 0.4, 0.0), elbowR=(-0.8, 0.4, 0.0),
                               curlL=(10.0,), curlR=(14.0,), jaw=(4, 0, 0)), 1.0)
    back = rested(mod, sk, b, back)
    c.key(54, ease='in', **back)  # rolled over onto its back
    c.key(62, ease='smooth', **dict(back, jaw=(14, 0, 0)))  # and tries again, softer
    c.key(70, ease='smooth', **dict(back, jaw=(5, 0, 0), head=(10, -28, 0)))
    c.key(f, ease='hold', **dict(back, jaw=(6, 0, 0), head=(10, -28, 0)))
    return c


def made():
    return (stagger, death)
