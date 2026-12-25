"""
The winged hybrid's stagger and its death (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, it rocks back on its
feet with the wings thrown out wide to keep it up and the neck snaking back, then gathers itself. Dying, it sinks: the legs
fold under it as a sitting bird's, the body goes down and over to its left onto the left wing crumpled under it, the right wing flopped
open, the long neck laid down toward the ground and the bill a little open, held so (every pose and timing invented, fitting: the sheet).
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from winged_hybrid_blows import planted, pose
from winged_hybrid_clips import GAME, carried, wings


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    c.key(5, ease='out', **pose(rest, hips=(0.0, -0.02, -0.06), hips_rot=(-10, 4, 3), spine=(-6, 0, 0), chest=(-8, 0, 0), neck1=(-16, 0, 0), neck2=(10, 0, 0),
                                head=(-14, 6, 0), jaw=(16, 0, 0), **wings(spread=30, back=8, fan=20, fold=-8)))
    c.key(14, ease='smooth', **pose(rest, hips=(0.0, -0.03, -0.04), hips_rot=(-6, -3, -2), chest=(-4, 0, 0), neck1=(-6, 0, 0), head=(-4, -4, 0), jaw=(8, 0, 0),
                                    **wings(spread=22, back=4, fan=12, fold=-4)))
    c.key(24, ease='smooth', **pose(rest, hips=(0.0, -0.02, 0.0), neck1=(4, 0, 0), head=(2, 0, 0), **wings(spread=12)))
    c.key(f, ease='smooth', **rest)
    c.mark(cry=2)
    planted(c, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('death', f, base=b)
    c.key(0, **rest)
    c.key(8, ease='out', **pose(rest, hips=(0.0, -0.03, -0.05), hips_rot=(-12, 0, 6), chest=(-8, 0, 0), neck1=(-20, 0, 0), neck2=(14, 0, 0), head=(-16, 0, 0),
                                jaw=(26, 0, 0), **wings(spread=34, back=10, fan=22, fold=-10)))
    meta = {f'meta{s}': (60.0,) for s in 'LR'}
    sag = pose(rest, hips=(0.03, -0.2, -0.04), hips_rot=(4, 4, 10), spine=(6, 0, 4), chest=(8, 0, 4), neck1=(18, 0, 6), neck2=(10, 0, 0), head=(8, 0, 4),
               jaw=(12, 0, 0), **meta, **wings(spread=10, back=-6, fan=6, right=(28, 0, 14, -10, 0)))
    c.key(26, ease='in', **sag)  # the legs give, folding under it
    meta = {f'meta{s}': (84.0,) for s in 'LR'}
    down = pose(rest, hips=(0.06, -0.4, -0.08), hips_rot=(10, 6, 22), spine=(10, 0, 8), chest=(12, 0, 8), neck1=(40, 0, -8), neck2=(20, 0, -10), head=(10, 0, -16),
                jaw=(10, 0, 0), **meta, **wings(spread=-6, back=-14, fold=10, right=(40, -10, 24, -16, 10)))
    c.key(46, ease='in', **down)  # down on its folded legs and over to its left, the right wing flopped open
    c.key(56, ease='out', **pose(down, hips=(0.07, -0.42, -0.08), **wings(spread=-6, back=-14, fold=10, right=(38, -12, 22, -14, 14))))
    c.key(f, ease='smooth', **pose(down, hips=(0.07, -0.42, -0.08), neck1=(44, 0, -8), head=(12, 0, -20), jaw=(14, 0, 0),
                                   **wings(spread=-6, back=-14, fold=10, right=(36, -12, 20, -14, 16))))
    c.mark(cry=3)
    planted(c, f)
    return c


def made():
    return (stagger, death)
