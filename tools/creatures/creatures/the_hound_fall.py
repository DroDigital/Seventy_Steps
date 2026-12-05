"""
The Hound's stagger and its fall (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, it is knocked back off its
forefeet, the wings flung up and the head snapped back, the jaw wide; it comes down again and shakes its head. Its death ends in the
figure on its own amulet, "the oddly conventionalised figure of a crouching winged hound": struck, it throws its head back with the jaw
wide and the wings flared, then sinks back onto its haunches, the forelegs straight before it, the wings raised and drawn in over its
back, the head up; and holds so while the bats go up out of it (the death's own treatment, data/bossDeathsWaking.ts).
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from the_hound_kit import GAME, base, carried, reachable, wings


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = base(sk, mod)
    c = Clip('stagger', f, base=b)
    rest = carried(b)
    hl, hr = np.asarray(b['handL'], float), np.asarray(b['handR'], float)
    c.key(0, **rest)
    back = dict(rest, hips=(0.0, -0.02, -0.08), hips_rot=(-14, 4, -3), spine=(-2, 0, 0), chest=(-4, 4, 2), neck=(-16, 6, 0), head=(-12, 8, 6), jaw=(34, 0, 0),
                earL=(30, 0, 0), earR=(26, 0, 0), **wings(lift=26, sweep=-10, fan=-14), tail1=(18, 10, 0), tail2=(8, 14, 0))
    back['handL'], back['handR'] = hl + [0.0, 0.16, -0.04], hr + [0.0, 0.2, -0.02]
    back['handL_rot'] = back['handR_rot'] = (40.0, 0.0, 0.0)
    c.key(5, ease='out', **back)
    c.key(12, ease='smooth', **dict(back, hips_rot=(-12, 8, -4), neck=(-12, 12, 0), head=(-8, 14, 6), jaw=(24, 0, 0)))
    down = dict(rest, hips=(0.0, -0.05, -0.02), hips_rot=(4, 0, 0), chest=(2, 0, 0), neck=(4, -6, 0), head=(4, -10, -4), jaw=(12, 0, 0), **wings(lift=-8))
    c.key(19, ease='in', **down)
    c.key(25, ease='smooth', **dict(down, neck=(4, 8, 0), head=(4, 12, 4)))  # it shakes its head
    c.key(f, ease='smooth', **rest)
    for a in ('footL', 'footR'):
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = base(sk, mod)
    c = Clip('death', f, base=b)
    rest = dict(carried(b), kneeL=np.array([0.35, 0.1, 1.0]), kneeR=np.array([-0.35, 0.1, 1.0]))  # (the knees' own poles, jointed.py's: keyed only where it sits, the first frame took the sitting one)
    hl, hr, fl, fr_ = (np.asarray(b[k], float) for k in ('handL', 'handR', 'footL', 'footR'))
    c.key(0, **rest)
    struck = dict(rest, hips=(0.0, 0.0, -0.04), hips_rot=(-10, 0, 0), neck=(-40, 0, 0), head=(-24, 0, 0), jaw=(48, 0, 0), earL=(30, 0, 0), earR=(30, 0, 0),
                  **wings(lift=-26, sweep=-12, fan=-16), tail1=(-14, 0, 0))
    c.key(10, ease='out', **struck)  # the head thrown back, the jaw wide, the wings flared
    c.key(18, ease='smooth', **dict(struck, neck=(-34, 4, 0), jaw=(40, 0, 0)))
    sit = dict(rest, hips=(0.0, -0.42, -0.02), hips_rot=(-30, 0, 0), spine=(10, 0, 0), chest=(8, 0, 0), neck=(-6, 0, 0), head=(16, 0, 0), jaw=(2, 0, 0),
               earL=(-6, 0, 0), earR=(-6, 0, 0), **wings(lift=30, sweep=12, fan=34), tail1=(26, -10, 0), tail2=(16, -20, 0))
    sit['footL'], sit['footR'] = fl + [0.02, 0.0, 0.08], fr_ + [-0.02, 0.0, 0.08]
    sit['metaL'] = sit['metaR'] = np.array([84.0])  # the hocks down on the ground under it
    sit['kneeL'], sit['kneeR'] = np.array([0.4, 0.2, 1.0]), np.array([-0.4, 0.2, 1.0])
    sit['handL'], sit['handR'] = hl + [0.0, 0.0, -0.06], hr + [0.0, 0.0, -0.06]  # the forelegs straight before it
    c.key(30, ease='in', **dict(sit, hips=(0.0, -0.24, -0.03), hips_rot=(-18, 0, 0), neck=(-18, 0, 0), head=(2, 0, 0), jaw=(20, 0, 0)))
    c.key(40, ease='out', **sit)  # down on its haunches: the crouching winged hound of its amulet
    c.key(46, ease='smooth', **dict(sit, hips=(0.0, -0.43, -0.02), head=(18, 0, 0)))
    c.key(56, ease='smooth', **sit)
    c.key(f, ease='hold', **sit)
    for a in ('handL', 'handR'):
        c.plant(a, 40, f)
    return c.layer(reachable(mod, sk))
