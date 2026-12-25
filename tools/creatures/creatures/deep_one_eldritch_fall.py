"""
The eldritch Deep One struck off its balance, and its fall (docs/creature_models/deep_one.md, "Its eldritch form"). Staggered, it is knocked back to sit on its
haunches, the paws flung up; it slaps them down again. Its death ("Them things never died excep' they was kilt violent"): it rears, clawing, goes over on its
back as a toad does, the white belly up, and its limbs draw in. Nothing of the staging is in the tale: invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import rested
from hands_facing import facing
from keykit import Clip

from deep_one_eldritch_clips import FEET, GAME
from deep_one_eldritch_poses import added, gills, mixed, pair, reared, rest


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    back = added(reared(b, 0.1), hips=(0.0, 0.0, -0.08), hips_rot=(-6, 5, 3), chest=(-6, 4, -4), head=(-10, 8, -6), jaw=(24, 0, 0), handL=(0.02, -0.16, 0.04), handR=(0.02, 0.06, -0.04))
    c.key(6, ease='out', **gills(back, 30.0, 12.0))
    c.key(12, ease='smooth', **gills(added(back, hips=(0.02, -0.03, 0.02), chest=(3, 3, -2), head=(6, 4, -3), jaw=(-6, 0, 0), handL=(0.0, -0.14, 0.0), handR=(0.0, -0.1, 0.0)), 20.0, 6.0))
    c.key(22, ease='smooth', **gills(added(r, hips=(0.0, -0.03, 0.03), hips_rot=(5, -3, 0), chest=(5, -4, 2), head=(6, -6, 3), jaw=(9, 0, 0), handR=(-0.04, 0.05, 0.03)), 10.0, 4.0))
    c.key(27, ease='smooth', **added(r, hips=(0.0, -0.015, 0.01), chest=(2, -1, 0), head=(2, -2, 1), jaw=(3, 0, 0)))
    c.key(f, ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    r = rest(b)
    c.key(0, **r)
    high = added(reared(b, 0.9), hips_rot=(-6, 4, 3), chest=(-7, 4, 3), head=(-14, 8, -6), jaw=(34, 0, 0), handL=(-0.12, 0.10, 0.12), handR=(0.06, 0.22, 0.02))
    c.key(9, ease='out', **gills(high, 32.0, 14.0))
    c.key(17, ease='smooth', **gills(added(high, hips=(0.02, 0.02, -0.03), chest=(-3, -8, -5), head=(4, -18, 8), handL=(0.0, 0.10, -0.08), handR=(0.02, -0.26, 0.10)), 24.0, 4.0))  # clawing at nothing
    over = dict(high, hips=np.array([0.0, -0.52, -0.22]), hips_rot=np.array([-46.0, 2, 5]), chest=np.array([-6.0, 0, 0]), neck=np.array([10.0, 0, 0]), head=np.array([12.0, -6, 0]), jaw=np.array([24.0, 0, 0]),
                handL=np.array([1.02, 1.06, -0.10]), handR=np.array([-1.06, 0.92, -0.06]), footL=r['footL'] + [0.02, 0.12, 0.10], footR=r['footR'] + [-0.02, 0.06, 0.08],
                footL_rot=np.array([-26.0, 6, 0]), footR_rot=np.array([-18.0, -6, 0]))
    c.key(29, ease='in', **gills(over, 18.0, 0.0))
    flat = _on_its_back(mod, sk, b, r)
    c.key(39, ease='in', **gills(rested(mod, sk, b, added(flat, chest=(-6, 0, 0), handL=(-0.06, 0.34, 0.04), handR=(0.04, 0.40, 0.0), footL=(0.06, 0.14, 0.06), footR=(-0.06, 0.20, 0.06), jaw=(16, 0, 0))), 30.0, 10.0))
    c.key(47, ease='out', **gills(rested(mod, sk, b, added(flat, handL=(0.02, 0.0, 0.0), handR=(-0.02, 0.10, 0.0), footL=(0.04, 0.0, 0.05), jaw=(8, 0, 0))), 12.0, 4.0))
    c.key(56, ease='smooth', **gills(rested(mod, sk, b, added(flat, handL=(0.0, 0.06, 0.02), handR=(0.02, 0.0, 0.0), footL=(0.0, 0.05, 0.0), footR=(0.0, -0.02, 0.02))), 16.0, 10.0))  # one more breath
    c.key(68, ease='smooth', **gills(rested(mod, sk, b, flat), 2.0, 0.0))
    c.key(f, ease='hold', **gills(rested(mod, sk, b, flat), 2.0, 0.0))
    return c


def _on_its_back(mod, sk, b, r):
    """Flat on its back as a dead toad lies: the white belly up, the head fallen back, the haunches open and the paws dropped out to the sides, half closed."""
    keys = dict(mixed(r, reared(b), 1.0), hips=np.array([0.0, -0.80, 0.18]), hips_rot=np.array([-94.0, 0, 5]), spine=np.array([-9.0, 0, 0]), chest=np.array([-14.0, 0, 3]), neck=np.array([-4.0, 5, 0]),
                head=np.array([-6.0, 14, 4]), jaw=np.array([14.0, 0, 0]), **pair('hand', (1.00, 0.34, -0.62), (-0.98, 0.42, -0.42)), **pair('elbow', (0.5, -0.9, -0.3)),
                **pair('face', facing((-0.35, 0.9, 0.2), (0.85, 0.05, 0.45))), **pair('curl', (30.0,), (42.0,)), **pair('thumb', (20.0,)),
                **pair('foot', (0.66, 0.50, 0.40), (-0.72, 0.40, 0.36)), footL_rot=np.array([-62.0, 24, 0]), footR_rot=np.array([-52.0, -28, 0]), **pair('knee', (1.0, 0.6, 0.1)))
    return {k: np.asarray(v, float) for k, v in keys.items()}


def made():
    return (stagger, death)
