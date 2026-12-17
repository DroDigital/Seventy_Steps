"""
Stagger and death clips for the Hybrid Mummy (docs/CREATURE_MODELS.md §8; docs/creature_models/hybrid_mummy.md).
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from hybrid_mummy_clips import GAME, carried, reachable, wraps_pose


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    back = dict(
        rest,
        hips=(0.0, -0.04, -0.08), hips_rot=(-14, 8, -4), spine=(-8, 6, 0), chest=(-10, 8, -4),
        neck=(-10, 8, 0), head=(-14, 14, -6), jaw=(24, 0, 0),
        handL=(0.60, 1.44, 0.16), handR=(-0.60, 1.44, 0.16), **wraps_pose(pitch=14, sway=8),
    )
    c.key(6, ease='out', **back)
    c.key(15, ease='smooth', **dict(back, hips_rot=(-10, -8, 4), head=(-10, -12, 6)))
    c.key(24, ease='smooth', **dict(rest, hips=(0.0, -0.02, 0.04), hips_rot=(6, 0, 0)))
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
        hips=(0.0, -0.02, -0.06), hips_rot=(-16, 6, 4), spine=(-8, 0, 4), chest=(-10, 4, 4),
        neck=(-12, 0, 0), head=(-18, 8, 6), jaw=(30, 0, 0),
        handL=(0.58, 1.56, 0.14), handR=(-0.58, 1.56, 0.14), **wraps_pose(pitch=18, sway=10),
    )
    c.key(14, ease='out', **struck)
    kneel = dict(
        rest,
        hips=(0.0, -0.36, 0.08), hips_rot=(24, 6, 8), spine=(10, 0, 4), chest=(12, 4, 6),
        neck=(6, 4, 0), head=(8, 6, 4), jaw=(20, 0, 0),
        handL=(0.50, 0.72, 0.38), handR=(-0.50, 0.72, 0.38),
        footL=np.array([0.20, 0.115, -0.18]), footR=np.array([-0.20, 0.115, -0.16]),
        **wraps_pose(pitch=22),
    )
    c.key(32, ease='in', **kneel)
    down = dict(
        rest,
        hips=(0.02, -0.78, 0.24), hips_rot=(76, 8, 10), spine=(8, 4, 4), chest=(6, 6, 4),
        neck=(-14, 8, 6), head=(-16, 12, 8), jaw=(16, 0, 0),
        handL=(0.52, 0.14, 0.92), handR=(-0.50, 0.14, 0.94),
        footL=np.array([0.22, 0.10, -0.46]), footR=np.array([-0.20, 0.10, -0.44]),
        footL_rot=(-68.0, 0.0, 6.0), footR_rot=(-66.0, 0.0, -6.0),
        **wraps_pose(pitch=26, sway=-8),
    )
    c.key(50, ease='out', **down)
    c.key(f, ease='hold', **down)
    return c.layer(reachable(mod, sk))
