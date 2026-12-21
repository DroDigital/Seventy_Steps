"""
Nug struck off its balance, and its fall (docs/creature_models/nug.md). Staggered, the mass is rocked back onto its haunches, the left
forefoot lifted off and the right a beat after, the maw thrown open and the ridge swinging; both are slapped down again and it settles.
Its death (bossDeathsDeep.ts `nug`: the pale twin divides and divides again into a brood that crawls apart): a convulsion with the maw
flung wide and the throat swelling, the forelimbs giving way one after the other, their claws sliding out, the mass sinking onto its belly
between them, the ridge hung slack; the division into cells, widened to 1.2 and flattened to 0.7, is the game's, laid over the body after
this. Invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from nug_clips import CONTACTS, GAME, KNOTS, ONE, gape, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    back = dict(r, hips=(0.0, -0.05, -0.2), hips_rot=(-6, 3, 2), spine=(-3, 1, 0), chest=(-5, 3, 0), head=(-6, 4, 3), **gape(15.0),
                scale_throat=ONE * 1.12, beak1=(-10, 0, 4), beak2=(-12, 0, 6), handL=hl + [0.05, 0.34, -0.12], handL_rot=(-18, 0, 0),
                handR=hr + [-0.02, 0.12, -0.06], handR_rot=(-8, 0, 0))
    c.key(8, ease='out', **back)
    c.key(12, ease='smooth', **dict(back, handR=hr + [-0.04, 0.26, -0.1], handR_rot=(-14, 0, 0), head=(-4, 6, 2)))
    slap = dict(r, hips=(0.0, -0.1, -0.06), hips_rot=(2, 1, 0), chest=(2, -1, 0), head=(2, -3, -2), **gape(5.0), beak1=(6, 0, -3),
                beak2=(8, 0, -4))
    c.key(18, ease='in', **dict(slap, handR=hr + [-0.04, 0.1, -0.05], handR_rot=(-6, 0, 0)))  # the left slapped down
    c.key(21, ease='in', **slap)  # and the right after it
    c.key(27, ease='smooth', **dict(r, hips=(0.0, -0.03, -0.02), **gape(2.0)))
    c.key(f, ease='smooth', **r)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handL', 18, f)
    c.plant('handR', 21, f)
    c.mark(handL=18, handR=21)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    c = Clip('death', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    seize = dict(r, hips=(0.0, 0.04, -0.06), hips_rot=(-4, 0, 0), spine=(-3, 0, 0), chest=(-5, 0, 0), head=(-8, 0, 0), **gape(20.0),
                 scale_throat=ONE * 1.3, scale_foldL=np.array([1.2, 1.08, 1.12]), scale_foldR=np.array([1.2, 1.08, 1.12]),
                 beak1=(-8, 0, 0), beak2=(-10, 0, 0), **{f'scale_{k}': ONE * 1.18 for k in KNOTS})
    c.key(10, ease='out', **seize)  # the convulsion, the maw flung wide
    left = dict(seize, hips=(0.08, -0.22, 0.04), hips_rot=(4, 0, 5), chest=(3, 0, 4), head=(2, 0, 3), **gape(14.0), scale_throat=ONE * 1.1,
                handL=hl + [0.15, -0.35, 0.12], handL_rot=(-45, 0, -8))  # (the hand laid flat, the claws ahead)
    c.key(26, ease='in', **left)  # the left forelimb gives
    both = dict(left, hips=(0.0, -0.48, 0.12), hips_rot=(7, 0, 1), spine=(4, 0, 0), chest=(6, 0, 1), head=(5, 0, 0), **gape(9.0),
                handR=hr + [-0.25, -0.42, 0.22], handR_rot=(-45, 0, 8), beak0=(8, 0, 0), beak1=(10, 0, 0), beak2=(12, 0, 0))
    c.key(42, ease='in', **both)  # then the right, and it sinks onto its belly
    lie = dict(both, hips=(0.0, -0.58, 0.16), hips_rot=(8, 0, 2), chest=(7, 0, 2), head=(6, 0, 2), **gape(6.0), scale_throat=ONE * 0.9,
               scale_foldL=np.array([1.1, 0.96, 1.08]), scale_foldR=np.array([1.1, 0.96, 1.08]), **{f'scale_{k}': ONE * 1.0 for k in KNOTS})
    c.key(60, ease='smooth', **lie)
    c.key(f, ease='hold', **lie)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handL', 0, 10)
    c.plant('handR', 0, 26)
    return c


def made():
    return (stagger, death)
