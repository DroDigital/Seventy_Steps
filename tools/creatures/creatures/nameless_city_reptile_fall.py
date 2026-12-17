"""
Stagger and death clips for the Nameless City Reptile (docs/CREATURE_MODELS.md §8; docs/creature_models/nameless_city_reptile.md).
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from nameless_city_reptile_clips import GAME, carried, cloth_pose, reachable, tail_pose


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    back = dict(
        rest,
        hips=(0.0, -0.02, -0.06), hips_rot=(-8, 6, -3), spine=(-6, 4, 0), chest=(-6, 6, -2),
        neck=(-8, 6, 0), head=(-10, 10, -4), jaw=(18, 0, 0),
        handL=(0.38, 0.12, 0.40), handR=(-0.38, 0.12, 0.40),
        **tail_pose(yaw0=-10, yaw1=12), **cloth_pose(pitch=8, sway=6),
    )
    c.key(6, ease='out', **back)
    c.key(15, ease='smooth', **dict(back, hips_rot=(-6, -6, 3), head=(-8, -10, 4)))
    c.key(24, ease='smooth', **dict(rest, hips=(0.0, -0.02, 0.04), hips_rot=(4, 0, 0)))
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
    thrashed = dict(
        rest,
        hips=(0.0, 0.04, -0.06), hips_rot=(-10, 10, 6), spine=(-6, 6, 2), chest=(-8, 8, 4),
        neck=(-10, 8, 0), head=(-14, 12, 6), jaw=(24, 0, 0),
        handL=(0.44, 0.22, 0.42), handR=(-0.44, 0.20, 0.42),
        **tail_pose(yaw0=14, yaw1=-14), **cloth_pose(pitch=10, sway=10),
    )
    c.key(14, ease='out', **thrashed)
    down = dict(
        rest,
        hips=(0.04, -0.05, 0.06), hips_rot=(8, 18, 68), spine=(6, 6, 8), chest=(6, 4, 8),
        neck=(-8, -10, 10), head=(-10, -14, 14), jaw=(30, 0, 0),
        handL=(0.46, 0.10, 0.48), handR=(-0.44, 0.24, 0.48), fingersL=(-24, 0, 0), fingersR=(-24, 0, 0),
        footL=(0.36, 0.06, -0.36), footR=(-0.34, 0.18, -0.32),
        **tail_pose(yaw0=-14, yaw1=18, pitch0=8), **cloth_pose(pitch=4, sway=-6),
    )
    c.key(42, ease='out', **down)
    c.key(f, ease='hold', **down)
    return c.layer(reachable(mod, sk))
