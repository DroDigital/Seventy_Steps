"""
The standing serpent man's blows from afar (docs/creature_models/serpent_man.md; data/foeMovesLesser.ts). The sheet asks it to lift
its chin before a cast. The drop: the chin lifted high, the jaw opened wide over the mouth (the tell: a wet hiss), then the head brought
over and down, nodding the bead of venom out of the mouth in a lob (the game looses it on that frame). The fix: the head drawn up, then
the brow levelled at what it looks at and held there, still, the eyes on it, while the whine gathers; the fang leaves the eyes on the
game's frame, and the head is jerked back a little after it. Invented to fit.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from serpent_man_clips import FEET, GAME, rest

MOVES = GAME['moves']


def valusia_drop(sk, mod):
    m = MOVES['valusia_drop']
    at = m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('valusia_drop', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    lifted = dict(r, hips=(0.0, 0.0, -0.03), hips_rot=(-4, 0, 0), chest=(-6, 0, 0), neck=(-20, 0, 0), head=(-16, 0, 0), jaw=(8, 0, 0),
                  handL=np.asarray(r['handL']) + [0.04, 0.04, 0.0], handR=np.asarray(r['handR']) + [-0.04, 0.04, 0.0])
    c.key(at - 26, ease='smooth', **lifted)  # the chin lifted
    c.key(at - 10, ease='smooth', **dict(lifted, jaw=(34, 0, 0), head=(-20, 0, 0)))  # the jaw wide: the hiss
    c.key(at, ease='in', **dict(r, hips=(0.0, -0.02, 0.04), hips_rot=(8, 0, 0), chest=(6, 0, 0), neck=(10, 0, 0), head=(10, 0, 0), jaw=(26, 0, 0)))
    c.key(at + 12, ease='out', **dict(r, hips_rot=(4, 0, 0), chest=(3, 0, 0), neck=(4, 0, 0), head=(2, 0, 0), jaw=(6, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, m['frames'])
    c.mark(loose=at, cry=at - 10)
    return c


def valusia_fix(sk, mod):
    m = MOVES['valusia_fix']
    at = m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('valusia_fix', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    up = dict(r, chest=(-4, 0, 0), neck=(-12, 0, 0), head=(-8, 0, 0))
    c.key(14, ease='smooth', **up)  # the chin lifted
    level = dict(r, hips_rot=(4, 0, 0), chest=(4, 0, 0), neck=(6, 0, 0), head=(-10, 0, 0),
                 handL=np.asarray(r['handL']) + [0.06, 0.02, -0.04], handR=np.asarray(r['handR']) + [-0.06, 0.02, -0.04])
    c.key(28, ease='smooth', **level)  # the brow levelled, and held: the whine gathers
    c.key(at - 1, ease='smooth', **dict(level, head=(-11, 0, 0)))
    c.key(at + 4, ease='out', **dict(level, neck=(0, 0, 0), head=(-18, 0, 0), jaw=(10, 0, 0)))  # jerked back as it leaves
    c.key(at + 24, ease='smooth', **dict(r, chest=(1, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, m['frames'])
    c.mark(loose=at, cry=28)
    return c


def made():
    return (valusia_drop, valusia_fix)
