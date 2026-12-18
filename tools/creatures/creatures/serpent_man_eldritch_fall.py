"""
The serpent man's coil struck off its balance, and its fall (docs/creature_models/serpent_man.md). Staggered, the reared trunk is thrown
back and sways, the hood folding, and rears again. Its death: the hood folds, the trunk sways and falls forward along the ground out of
its coil, the head last, the jaw open; the tail's tip goes down. Invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from serpent_man_eldritch_clips import GAME, rest


def _folded(keys, by):
    out = dict(keys)
    for s, sign in (('L', 1.0), ('R', -1.0)):
        out['hood' + s + '1'] = np.array([0.0, 0.0, -by * sign])
        out['hood' + s + '2'] = np.array([0.0, 0.0, -by * 0.8 * sign])
    return out


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    c = Clip('stagger', f, base=mod.base(sk))
    r = rest(mod)
    c.key(0, **r)
    c.key(6, ease='out', **_folded(dict(r, hips_rot=(-14, 4, 4), spine=(-8, 0, 0), chest=(-8, 4, 0), neck=(-6, 0, 0), head=(12, 6, 0), jaw=(24, 0, 0)), 12.0))
    c.key(16, ease='smooth', **_folded(dict(r, hips_rot=(-6, -4, -3), spine=(-3, 0, 0), chest=(-2, -4, 0), head=(4, -4, 0), jaw=(10, 0, 0)), 6.0))
    c.key(25, ease='smooth', **dict(r, hips_rot=(3, 2, 0), chest=(2, 2, 0)))
    c.key(f, ease='smooth', **r)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    c = Clip('death', f, base=mod.base(sk))
    r = rest(mod)
    c.key(0, **r)
    c.key(10, ease='out', **_folded(dict(r, hips_rot=(-10, 0, 6), chest=(-8, 0, 0), neck=(-10, 0, 0), head=(16, 6, 0), jaw=(30, 0, 0)), 14.0))
    c.key(30, ease='smooth', **_folded(dict(r, hips_rot=(20, 10, -6), spine=(10, 6, 0), chest=(6, 0, 0), neck=(0, 0, 0), head=(-10, 0, 0),
                                            jaw=(20, 0, 0)), 18.0))  # swaying over
    tip = {name: np.array([8.0 * i, 0.0, 0.0]) for i, name in enumerate(mod.TAIL[-3:])}  # (the raised tip let down)
    down = _folded(dict(r, hips=(0.0, -0.02, 0.06), hips_rot=(84, 12, 0), spine=(4, -6, 0), chest=(2, -4, 0), neck=(0, 6, 0), head=(-36, 10, 10),
                        jaw=(22, 0, 0), **tip), 20.0)
    c.key(50, ease='in', **down)  # down along the ground out of its coil
    c.key(f, ease='hold', **dict(down, jaw=(16, 0, 0)))
    return c


def made():
    return (stagger, death)
