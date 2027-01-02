"""
The Gnoph-keh's stagger and fall (docs/CREATURE_MODELS.md §8; docs/creature_models/gnoph_keh.md). Staggered, it reels back off its long
arms, horned head tossed up and all four upper limbs flailing wide before planting again. Dying, it rears in one final roar, drops
heavily onto its knees and middle limbs, then collapses forward onto the ice with its long arms sprawled wide and its horned snout
grounded.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from gnoph_keh_clips import GAME, carried, claws, mids, reachable


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    back = dict(
        rest,
        hips=(0.0, -0.06, -0.10), hips_rot=(-14, 6, -6), belly=(-8, 0, 0), chest=(-10, 8, -4),
        neck=(-10, 8, 0), head=(-14, 12, -6), jaw=(24, 0, 0),
        handL=(0.92, 0.92, 0.14), handR=(-0.90, 0.80, 0.24), wristL=np.array([0.7]), wristR=np.array([0.7]), curlL=np.array([-14.0]), curlR=np.array([-14.0]),
        **mids(pitch=-14, out=10, fore=-24, claw=12),
    )
    c.key(6, ease='out', **back)
    c.key(15, ease='smooth', **dict(back, hips_rot=(-10, -6, 6), head=(-10, -10, 6),
                                    handL=(0.78, 0.60, 0.30), handR=(-0.92, 0.90, 0.10)))
    c.key(24, ease='smooth', **dict(rest, hips=(0.0, -0.08, 0.04), hips_rot=(8, 0, 0), chest=(6, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    return c.layer(reachable(mod, sk))


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('death', f, base=b)
    c.key(0, **rest)
    struck = dict(
        rest,
        hips=(0.0, -0.04, -0.08), hips_rot=(-16, 0, 4), belly=(-8, 0, 0), chest=(-10, 0, 4),
        neck=(-10, 0, 0), head=(-16, 0, 6), jaw=(28, 0, 0),
        handL=(0.94, 1.12, 0.06), handR=(-0.90, 0.98, 0.10), **claws('L', (0, 0, 1), hook=-14.0, curl=-10.0, spread=16.0), **claws('R', (0, 0, 1), hook=-14.0, curl=-10.0, spread=16.0),
        **mids(pitch=-24, out=28, fore=-16, claw=20),
    )
    c.key(12, ease='out', **struck)
    kneel = dict(
        rest,
        hips=(0.0, -0.34, 0.08), hips_rot=(26, 4, 8), belly=(12, 0, 4), chest=(14, 4, 6),
        neck=(6, 4, 0), head=(8, 6, 4), jaw=(20, 0, 0),
        handL=(0.74, 0.30, 0.46), handR=(-0.70, 0.26, 0.50), **claws('L', (0, -1, 0), hook=-40.0, spread=14.0), **claws('R', (0, -1, 0), hook=-40.0, spread=14.0),
        **mids(pitch=-18, out=16, fore=10, claw=8),
        footL=np.array([0.28, 0.14, -0.26]), footR=np.array([-0.28, 0.14, -0.24]),
    )
    c.key(28, ease='in', **kneel)
    down = dict(
        rest,
        hips=(0.02, -0.58, 0.22), hips_rot=(64, 6, 12), belly=(10, 4, 4), chest=(8, 6, 6),
        neck=(-10, 8, 6), head=(-14, 12, 10), jaw=(16, 0, 0),
        handL=(0.82, 0.14, 0.86), handR=(-0.76, 0.12, 0.88), **claws('L', (0, -1, 0), hook=-14.0, curl=12.0, spread=16.0), **claws('R', (0, -1, 0), hook=-14.0, curl=16.0, spread=10.0),
        **mids(pitch=-26, out=24, fore=18, claw=6),
        footL=np.array([0.30, 0.12, -0.44]), footR=np.array([-0.28, 0.12, -0.40]),
        footL_rot=(-58.0, 0.0, 8.0), footR_rot=(-56.0, 0.0, -8.0),
    )
    c.key(44, ease='out', **down)
    c.key(54, ease='smooth', **dict(down, hips=(0.02, -0.54, 0.24), handL=(0.84, 0.16, 0.88)))
    c.key(64, ease='smooth', **down)
    c.key(f, ease='hold', **down)
    return c.layer(reachable(mod, sk))
