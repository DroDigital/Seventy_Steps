"""
Mother Hydra struck off her balance, and her fall (docs/creature_models/mother_hydra.md), keyed at a man's measure. Staggered, the
heavy trunk is thrown back and the long paws fly up; the game lays her `stoop` over it, so she comes down onto all four. Her death is her
own (data/bossDeathsDeep.ts: "She sinks into a whirl of the deep she rose from, turning as she goes under"): struck, she sways, goes down
onto all four and under, turning, the head last; the game lowers her the rest of the way. Nothing of it is in the tale: invented to fit.
"""

from __future__ import annotations

from keykit import Clip

from mother_hydra_clips import FEET, GAME
from mother_hydra_poses import four, gills, rest, turned, way, yawed


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='out', **gills(dict(r, hips=(0.0, 0.02, -0.07), hips_rot=(-8, 3, 2), spine=(-5, 0, 0), chest=(-10, 4, -3), neck=(-5, 0, 0), head=(-14, 5, -4), jaw=(22, 0, 0),
                                      handL=r['handL'] + [0.16, 0.34, 0.1], handR=r['handR'] + [-0.18, 0.4, 0.08], curlL=(0.0,), curlR=(0.0,)), 24.0, 6.0))
    c.key(14, ease='smooth', **gills(dict(r, hips=(0.0, 0.0, -0.09), hips_rot=(-6, 4, 2), spine=(-3, 0, 0), chest=(-7, 5, -3), neck=(-3, 2, 0), head=(-9, 6, -4), jaw=(14, 0, 0),
                                       handL=r['handL'] + [0.12, 0.24, 0.08], handR=r['handR'] + [-0.14, 0.28, 0.08], curlL=(8.0,), curlR=(8.0,)), 16.0, 4.0))
    c.key(24, ease='smooth', **gills(dict(r, hips=(0.0, -0.03, 0.02), hips_rot=(4, -2, 0), spine=(2, 0, 0), chest=(6, -3, 0), neck=(2, -2, 0), head=(4, -4, 2), jaw=(8, 0, 0),
                                       handL=r['handL'] + [0.03, 0.05, 0.05], handR=r['handR'] + [-0.03, 0.05, 0.05]), 8.0, 2.0))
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
    c.key(7, ease='out', **gills(dict(r, hips=(0.0, 0.02, -0.08), hips_rot=(-9, 0, 3), spine=(-6, 0, 0), chest=(-12, 0, -4), neck=(-6, 0, 0), head=(-16, 6, -4), jaw=(30, 0, 0),
                                      handL=r['handL'] + [0.2, 0.42, 0.1], handR=r['handR'] + [-0.2, 0.36, 0.1], curlL=(0.0,), curlR=(0.0,)), 26.0, 10.0))
    c.key(19, ease='smooth', **gills(turned(dict(r, hips=(0.0, -0.06, 0.04), hips_rot=(10, 0, -3), spine=(6, 0, 0), chest=(8, 0, 4), neck=(4, 0, 0), head=(8, -6, 4), jaw=(20, 0, 0),
                                                 handL=r['handL'] + [0.04, 0.06, 0.16], handR=r['handR'] + [-0.04, 0.06, 0.16]), 14.0), 18.0, 6.0))
    c.key(29, ease='smooth', **gills(turned(dict(way(r, four(b, head=6.0), 0.5), jaw=(22, 0, 0)), 34.0, sink=0.02), 16.0, 8.0))
    c.key(40, ease='smooth', **gills(turned(dict(four(b, head=6.0), jaw=(24, 0, 0)), 56.0, sink=0.06), 14.0, 8.0))  # down onto all four, turning
    c.key(58, ease='smooth', **gills(turned(dict(four(b, low=0.04), jaw=(14, 0, 0)), 108.0, sink=0.24), 8.0, 4.0))  # and under
    c.key(f, ease='smooth', **gills(turned(dict(four(b, low=0.02, head=-14.0), jaw=(6, 0, 0)), 150.0, sink=0.4), 2.0, 0.0))  # the head last
    return c.layer(yawed)


def made():
    return (stagger, death)
