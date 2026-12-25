"""
The Martense degenerate struck off its balance, and its fall (docs/creature_models/martense_degenerate.md). Staggered, it is knocked
back onto its haunches, the long arms flung out, the jaws wide on no sound, and it catches itself hunched again. Its death, as the
narrator's shot straggler ("The object was nauseous"): jerked upright, it sags back onto its haunches and topples onto its right side,
the limbs drawn up under it and the talons clutching. Nothing of the staging is in the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested, uncarried
from keykit import Clip

from martense_degenerate_clips import FEET, GAME
from martense_degenerate_poses import bared, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **bared(dict(r, hips=(0.0, -0.06, -0.08), hips_rot=(-10, -4, 3), spine=(-6, 0, 0), chest=(-12, -4, -3), neck=(-4, 0, 0),
                                      head=(-16, -6, -4), handL=r['handL'] + [0.2, 0.3, 0.02], handR=r['handR'] + [-0.22, 0.26, 0.0],
                                      curlL=(0.0,), curlR=(0.0,)), 30.0))
    c.key(15, ease='smooth', **bared(dict(r, hips=(0.0, -0.08, -0.07), hips_rot=(-6, -5, 2), spine=(-3, 0, 0), chest=(-7, -5, -2), neck=(-2, -2, 0),
                                        head=(-8, -6, -3), handL=r['handL'] + [0.12, 0.16, 0.04], handR=r['handR'] + [-0.14, 0.14, 0.04]), 18.0))
    c.key(24, ease='smooth', **bared(dict(r, hips=(0.0, -0.04, 0.02), hips_rot=(6, 2, 0), spine=(2, 0, 0), chest=(4, 2, 0), head=(3, 3, 1),
                                        handL=r['handL'] + [0.02, 0.03, 0.04], handR=r['handR'] + [-0.02, 0.03, 0.04]), 10.0))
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
    c.key(7, ease='out', **bared(dict(r, hips=(0.0, 0.02, -0.06), hips_rot=(-12, 0, 2), spine=(-6, 0, 0), chest=(-12, 0, -3), neck=(-6, 0, 0),
                                      head=(-20, 4, -4), handL=r['handL'] + [0.16, 0.34, 0.04], handR=r['handR'] + [-0.16, 0.3, 0.04],
                                      curlL=(0.0,), curlR=(0.0,)), 34.0))  # jerked upright, the jaws wide on no sound
    sat = bared(dict(r, hips=(0.0, -0.3, -0.12), hips_rot=(-14, 0, 6), spine=(4, 0, 0), chest=(6, 0, 0), neck=(-4, 0, 0), head=(10, 6, 6),
                     kneeL=(1.0, 0.0, 0.8), kneeR=(-1.0, 0.0, 0.8), handL=np.array([0.6, 0.16, 0.52]), handR=np.array([-0.6, 0.16, 0.52]),
                     elbowL=(1.0, 0.4, -0.2), elbowR=(-1.0, 0.4, -0.2)), 16.0)
    c.key(24, ease='smooth', **sat)  # sagged onto its haunches
    c.key(34, ease='smooth', **dict(sat, hips=(-0.08, -0.34, -0.12), hips_rot=(-18, 0, -24), handL=np.array([0.6, 0.5, 0.64]), elbowL=(1.0, 0.4, 0.0)))  # going over, the left arm up
    side = uncarried(mod, dict(r, hips=(-0.24, -0.5, -0.1), hips_rot=(-30, 0, -84), spine=(10, 0, 0), chest=(14, 0, -6), neck=(-10, 0, 4), head=(-6, 10, 10),
                               kneeL=(0.6, -0.5, 0.6), kneeR=(-0.6, -0.5, 0.6), footL=np.asarray(r['footL']) + [0.06, 0.08, -0.06],
                               footR=np.asarray(r['footR']) + [-0.06, 0.02, 0.26], handL=np.array([0.05, 0.14, 0.64]), handR=np.array([-0.42, 0.06, 0.64]),
                               elbowL=(0.2, 1.0, -0.3), elbowR=(-0.6, -0.4, -0.4), curlL=(60.0,), curlR=(70.0,), thumbL=(30.0,), thumbR=(30.0,),
                               jaw=(18, 0, 0)), 0.6)
    side = rested(mod, sk, b, side)
    c.key(46, ease='in', **side)  # toppled onto its right side, the limbs drawn up, the talons clutching
    c.key(58, ease='smooth', **dict(side, curlL=(76.0,), curlR=(80.0,), jaw=(12, 0, 0)))
    c.key(f, ease='hold', **dict(side, curlL=(78.0,), curlR=(82.0,), jaw=(10, 0, 0)))
    return c


def made():
    return (stagger, death)
