"""
The Blind Albino Penguin's stagger and fall (docs/CREATURE_MODELS.md §8; docs/creature_models/albino_penguin.md). Staggered, it reels
back onto its stiff wedged tail with flippers thrown wide and beak gaping before righting itself. Dying, it flails once and topples
heavily sideways onto its right flank, its broad webbed feet kicking clear of the ground and its long flippers twitching flat before
falling still.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Clip

from albino_penguin_clips import GAME, carried, flippers, reachable


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    back = dict(
        rest,
        hips=(0.0, -0.03, -0.06), hips_rot=(-14, 4, -5), belly=(-5, 0, 0), chest=(-6, 4, -3),
        neck=(-8, 6, -4), head=(-12, 10, -6), jaw=(20, 0, 0), tail0=(10, 0, 0),
        **flippers(out=34, fore=-12, flex=8),
    )
    c.key(6, ease='out', **back)
    c.key(14, ease='smooth', **dict(back, hips_rot=(-12, -5, 6), head=(-8, -10, 7), **flippers(out=28, fore=8, flex=4)))
    recover = dict(
        rest,
        hips=(0.0, -0.025, 0.02), hips_rot=(6, 0, 0), chest=(5, 0, 0), head=(4, 0, 0), jaw=(4, 0, 0),
        **flippers(out=14, fore=4, flex=0),
    )
    c.key(24, ease='smooth', **recover)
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
    # Struck: reels back, beak wide, flippers flung out
    struck = dict(
        rest,
        hips=(0.02, -0.045, -0.04), hips_rot=(-12, 0, 7), belly=(-5, 0, 4), chest=(-6, 0, 5),
        neck=(-10, 0, 4), head=(-14, 0, 6), jaw=(24, 0, 0),
        **flippers(out=44, fore=-10, flex=10),
    )
    c.key(10, ease='out', **struck)
    # Tilting heavily sideways toward its right flank
    tilt = dict(
        rest,
        hips=(-0.10, -0.09, -0.03), hips_rot=(-6, 4, 46), belly=(2, 0, 6), chest=(4, 0, 6),
        neck=(6, 4, 5), head=(8, 6, 6), jaw=(18, 0, 0),
        footL=np.asarray(b['footL'], float) + [-0.05, 0.14, 0.04],
        footL_rot=(-18.0, 0.0, 32.0),
        footR=np.asarray(b['footR'], float) + [-0.04, 0.03, 0.02],
        footR_rot=(0.0, 0.0, 36.0),
        **flippers(out=28, fore=8, flex=4, right=(14, 6, -2)),
    )
    c.key(24, ease='in', **tilt)
    # Heavy side-collapse onto its right flank (hips rolled ~84 deg onto the snow/stone, flippers settled cleanly)
    fallen = dict(
        rest,
        hips=(-0.22, -0.08, 0.0), hips_rot=(0, 6, 84), belly=(2, 0, 3), spine=(2, 0, 2), chest=(3, 0, 2),
        neck=(4, 6, 4), head=(10, 8, 6), jaw=(14, 0, 0), tail0=(4, -6, 0),
        footL=np.asarray(b['footL'], float) + [-0.14, 0.32, 0.04],
        footL_rot=(-10.0, 0.0, 76.0),
        footR=np.asarray(b['footR'], float) + [-0.07, 0.07, 0.02],
        footR_rot=(4.0, 0.0, 78.0),
        **flippers(out=12, fore=6, flex=2, right=(10, 8, -2)),
    )
    c.key(38, ease='out', **fallen)
    # Small heavy bounce and settle
    c.key(48, ease='smooth', **dict(fallen, hips=(-0.23, -0.06, 0.0), hips_rot=(0, 6, 80),
                                    footL=np.asarray(b['footL'], float) + [-0.15, 0.34, 0.04],
                                    **flippers(out=20, fore=4, flex=4, right=(12, 8, -2))))
    c.key(58, ease='smooth', **fallen)
    c.key(f, ease='hold', **fallen)

    def twitch(fr, ch):
        if 44 <= fr <= min(f - 6, 74):
            k = (min(f - 6, 74) - fr) / 30.0
            s = sin(tau * (fr - 44) / 14.0) * k
            ch.add('flipperUpperL', (0.0, 0.0, 10.0 * s))
            ch.add('flipperMidL', (0.0, 0.0, 8.0 * s))
            ch.add('jaw', (5.0 * abs(s), 0.0, 0.0))
    c.layer(twitch)
    return c
