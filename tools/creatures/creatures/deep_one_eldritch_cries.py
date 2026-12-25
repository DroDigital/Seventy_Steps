"""
The eldritch Deep One's blows from afar (docs/creature_models/deep_one.md, "Its eldritch form"), the Deep One's on the same frames. The gout: it sits back, the
pouch at its throat swelling as a toad's does before it calls, the paws drawn up and the gills standing out (the tell), then the whole trunk is thrown forward, the
paws flung back, and the sea-water leaves the wide mouth. The bay ("Their croaking, baying voices"): up on its haunches, the pouch full, the head thrown back and shaken.
"""

from __future__ import annotations

import numpy as np

from deep_one_eldritch_blows import begun
from deep_one_eldritch_clips import GAME
from deep_one_eldritch_poses import added, carried_to, gills, pair, reared, sunk
from hands_facing import facing

HANGING = facing((0.0, -0.6, -0.5), (0.1, -0.55, 0.8))  # a paw held up off the ground, its claws hanging
FLUNG = facing((0.1, -0.7, -0.6), (0.75, -0.45, 0.35))  # flung back and out as the trunk is thrown forward: the palm down and behind


def deep_gout(sk, mod):
    c, m, _, r, b = begun(sk, mod, 'deep_gout')
    at = m['volley']['frame']
    full = gills(added(r, hips=(0.0, 0.08, -0.05), hips_rot=(-14, 0, 0), spine=(-4, 0, 0), chest=(-7, 0, 0), neck=(2, 0, 0), head=(4, 0, 0)), 12.0, 26.0)
    full.update(**pair('hand', (0.66, 0.70, 0.40), (-0.70, 0.62, 0.38)), **pair('elbow', (0.95, 0.0, -0.5)), **pair('face', HANGING), **pair('curl', (4.0,), (-6.0,)), **pair('thumb', (4.0,)))
    c.key(9, ease='smooth', **gills(added(sunk(b, 0.03), head=(3, 0, 0)), 6.0, 12.0))
    c.key(20, ease='smooth', **full)
    c.key(27, ease='smooth', **gills(added(full, hips=(0.0, -0.01, 0.0), chest=(1.5, 0, 0)), 18.0, 22.0))  # it swells in two gulps
    c.key(at - 6, ease='smooth', **gills(added(full, hips=(0.0, 0.02, -0.04), chest=(-4, 0, 0), head=(-5, 0, 0)), 24.0, 36.0))
    out = gills(added(r, hips_rot=(4, 0, 0), spine=(3, 0, 0), chest=(4, 0, 0), neck=(-8, 0, 0), head=(-8, 0, 0), jaw=(38, 0, 0)), 30.0, -6.0)
    out.update(**pair('hand', (0.86, 0.62, -0.02), (-0.82, 0.70, -0.08)), **pair('elbow', (0.8, 0.5, -0.6)), **pair('face', FLUNG), **pair('curl', (-22.0,)), **pair('thumb', (-16.0,)))
    out = carried_to(mod, sk, out, 'mouth', (0.0, GAME['aim'], GAME['radius'] + 0.3))  # (systems/projectiles.ts launch: the volley's source)
    c.key(at, ease='in', **out)
    c.key(at + 7, ease='out', **gills(added(out, hips=(0.0, -0.05, 0.02), hips_rot=(4, 0, 0), jaw=(-8, 0, 0)), 26.0, -4.0))
    c.key(at + 18, ease='smooth', **gills(added(r, hips=(0.0, -0.02, 0.03), hips_rot=(5, 0, 0), chest=(4, 0, 0), head=(4, -6, -3), jaw=(12, 0, 0)), 12.0, 2.0))
    c.key(at + 28, ease='smooth', **gills(added(r, hips=(0.0, 0.01, 0.0), head=(-2, 4, 2), jaw=(3, 0, 0)), 6.0, 10.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(loose=at)
    return c


def deep_bay(sk, mod):
    c, m, _, r, b = begun(sk, mod, 'deep_bay')
    w0, w1 = m['sanity']['window']
    c.key(9, ease='smooth', **gills(sunk(b, 0.05), 6.0, 10.0))
    up = added(reared(b, 0.7), chest=(-4, 0, 0), neck=(-6, 0, 0), head=(-14, 0, 0))
    up.update(**pair('hand', (0.80, 0.86, 0.36)), **pair('elbow', (0.9, 0.0, -0.6)), **pair('face', facing((0.0, -0.45, 1.0), (0.55, -0.25, 0.8))), **pair('curl', (-20.0,)))
    c.key(w0 - 18, ease='smooth', **gills(dict(up, jaw=np.array([5.0, 0, 0])), 10.0, 28.0))  # the breath drawn, the pouch filling
    c.key(w0 - 5, ease='smooth', **gills(added(up, hips=(0.0, 0.03, -0.02), chest=(-4, 0, 0), jaw=(10, 0, 0), handL=(0.03, 0.05, 0), handR=(-0.03, 0.03, 0)), 18.0, 40.0))
    for i, f in enumerate(range(w0, w1 + 1, 4)):  # the bay: shaken out of it in beats, from the haunches up, the paws trembling with it
        s = (-1) ** i
        shaken = added(up, hips=(0.012 * s, 0.02 - 0.004 * i, 0.03), hips_rot=(3, 0, 1.2 * s), chest=(4 + 2 * s, 0, -2.0 * s), head=(-10 + 4 * s, 3.5 * s, 2.5 * s), jaw=(38 + 6 * s, 0, 0),
                       handL=(0.02, 0.02 * s, 0.03), handR=(-0.02, -0.02 * s, 0.03))
        c.key(f, ease='smooth', **gills(shaken, 28.0 + 7.0 * s, 16.0 - 12.0 * s))
    c.key(w1 + 9, ease='smooth', **gills(added(up, hips=(0.0, -0.08, 0.02), hips_rot=(8, 0, 0), chest=(8, 0, 0), head=(14, 0, 0), jaw=(14, 0, 0), handL=(-0.04, -0.3, 0), handR=(0.04, -0.24, 0)), 14.0, 4.0))
    c.key(w1 + 19, ease='smooth', **gills(added(r, hips=(0.0, -0.02, 0.0), head=(5, 0, 0), jaw=(5, 0, 0)), 8.0, 10.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(cry=w0)
    return c


def made():
    return (deep_gout, deep_bay)
