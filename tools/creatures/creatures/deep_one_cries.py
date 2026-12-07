"""
The Deep One's blows from afar (docs/creature_models/deep_one.md; data/foeMovesLesser.ts). The gout, invented and kin to Mother Hydra's
(mother_hydra_blows.py `spit`): the throat's pouch fills and the gills stand out (the tell), then the head is thrust forward and low with
the jaw wide, and the sea-water leaves its mouth where the game looses its volley, on that frame. The bay ("Their croaking, baying voices";
"a bestial babel of croaking, baying and barking"): drawn up, the head thrown back, the jaw wide and shaken while the game takes the mind.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from deep_one_clips import GAME
from deep_one_poses import carried_to, gills, rest

MOVES = GAME['moves']


def deep_gout(sk, mod):
    m = MOVES['deep_gout']
    at = m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('deep_gout', m['frames'], base=b)
    r = rest(b)
    full = gills(dict(r, hips=(0.0, 0.03, -0.05), hips_rot=(-6, 0, 0), spine=(-4, 0, 0), chest=(-6, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0),
                      handL=r['handL'] + [0.04, 0.05, -0.08], handR=r['handR'] + [-0.04, 0.05, -0.08]), 8.0, 26.0)
    c.key(0, **r)
    c.key(16, ease='smooth', **full)
    c.key(at - 8, ease='smooth', **gills(dict(full, hips=(0.0, 0.03, -0.07), head=(-10, 0, 0)), 6.0, 32.0))  # held, swollen: the tell
    out = gills(dict(r, hips_rot=(30, 0, 0), spine=(12, 0, 0), chest=(10, 0, 0), neck=(-14, 0, 0), head=(-16, 0, 0), jaw=(36, 0, 0),
                     kneeL=(1.0, 0.0, 0.8), kneeR=(-1.0, 0.0, 0.8), handL=np.array([0.46, 0.5, 0.36]), handR=np.array([-0.46, 0.5, 0.36])), 26.0, -4.0)
    aim = (0.0, GAME['aim'], GAME['radius'] + 0.3)  # (systems/projectiles.ts launch: the volley's source)
    out = carried_to(mod, sk, out, 'mouth', aim)
    c.key(at, ease='in', **out)
    c.key(at + 8, ease='smooth', **dict(out, jaw=(28, 0, 0)))
    c.key(at + 24, ease='smooth', **gills(dict(r, hips=(0.0, -0.08, 0.04), hips_rot=(12, 0, 0), jaw=(10, 0, 0)), 10.0, 2.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(loose=at)
    return c


def deep_bay(sk, mod):
    m = MOVES['deep_bay']
    w0, w1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('deep_bay', m['frames'], base=b)
    r = rest(b)
    up = dict(r, hips=(0.0, 0.05, -0.04), hips_rot=(-6, 0, 0), spine=(-6, 0, 0), chest=(-10, 0, 0), neck=(-12, 0, 0), head=(-26, 0, 0),
              handL=np.array([0.52, 0.96, 0.12]), handR=np.array([-0.52, 0.96, 0.12]), elbowL=(0.8, 0.2, -0.6), elbowR=(-0.8, 0.2, -0.6),
              curlL=(0.0,), curlR=(0.0,), thumbL=(0.0,), thumbR=(0.0,))
    c.key(0, **r)
    c.key(w0 - 18, ease='smooth', **gills(dict(up, head=(-14, 0, 0), jaw=(6, 0, 0)), 8.0, 18.0))  # the breath drawn, the throat full
    c.key(w0 - 4, ease='smooth', **gills(dict(up, jaw=(14, 0, 0)), 16.0, 12.0))  # the head thrown back: the tell
    for i, fr in enumerate(range(w0, w1 + 1, 4)):  # the bay: the jaw wide and shaken by it, the frills standing out
        c.key(fr, ease='smooth', **gills(dict(up, jaw=(34 + 5 * (-1) ** i, 0, 0), head=(-28 + 3 * (-1) ** i, 0, 0)), 24.0 + 5.0 * (-1) ** i, 6.0 - 4.0 * (-1) ** i))
    c.key(w1 + 12, ease='smooth', **gills(dict(up, jaw=(10, 0, 0), head=(-8, 0, 0), chest=(-2, 0, 0)), 10.0, 4.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(cry=w0)
    return c


def made():
    return (deep_gout, deep_bay)
