"""
Nug's arrival (docs/CREATURE_MODELS.md §8), on the shots, sounds and captions of its scene (data/cutscenesDeep.ts): "The mound is
breathing." In "The Last Test" a man out of the Crimson Desert "had seen Irem, the City of Pillars, and had worshipped at the underground
shrines of Nug and Yeb"; in "The Mound" the ceremonies of the two sicken Zamacona so that he will not write them down. No tale shows
either, but they are under the ground, and they are never named apart. So the mound is Nug's back: it breathes, and there is nothing else.
Then the ground breaks, and the fists come over the edge of it one after the other and haul the rest out; it rises on them, and turns its
head from who is there to where the other one is coming up ("There are two of them."), and calls to it (yeb_arrive.py is the answer);
and only then does it bring the maw round and open it on them.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Clip

import nug_clips as clips

FRAMES = 460
UNDER = 4.3  # metres: how far under it lies, its back the mound
BREAKS = 72  # the ground (the scene's, 1.2 s)
FIST_R, FIST_L = (80, 98, 109), (112, 130, 142)  # each fist out, over the edge, and down: the first on the croak (1.8 s)
HAULED = 192  # out, on its four feet
CALLS = 211  # the groan (3.5 s): to its twin
ROUND = (262, 300)  # and round to them
OPENS = 376  # the maw, on the last shot
TWIN = -26.0  # degrees: the other is to its right (world/arenaPlace.ts: the two stand side by side)


def arrive(sk, mod):
    gape, ONE = clips.gape, clips.ONE
    b = mod.base(sk)
    r = clips.rest(b)
    c = Clip('arrive', FRAMES, base=b)

    def at(under, **more):
        keys = dict(r, **more)
        keys['hips'] = np.asarray(keys['hips'], float) + [0.0, -under, 0.0]
        keys['ground'] = (-max(0.0, under - 0.2),)
        return {k: np.asarray(v, float) for k, v in keys.items() if k not in clips.CONTACTS}

    def folds(k):
        return {'scale_foldL': np.array([k, 1.0 + 0.3 * (k - 1.0), 1.0 + 0.6 * (k - 1.0)]), 'scale_foldR': np.array([k, 1.0 + 0.3 * (k - 1.0), 1.0 + 0.6 * (k - 1.0)])}
    lies = dict(hips_rot=(10, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), head=(10, 0, 0), **gape(clips.SHUT))
    c.key(0, **at(UNDER + 1.6))  # (as it is carried, and under all of it)
    c.key(8, ease='smooth', **at(UNDER, **lies))
    for f, up, k in ((22, 0.16, 1.14), (42, -0.03, 0.97), (60, 0.24, 1.18)):  # the mound, breathing
        c.key(f, ease='smooth', **at(UNDER - up, **lies, **folds(k), scale_throat=ONE * k))
    c.key(BREAKS - 2, ease='smooth', **at(UNDER + 0.12, **lies, **folds(0.92)))
    c.key(BREAKS + 12, ease='out', **at(2.3, hips_rot=(-7, 0, 0), chest=(-5, 0, 0), head=(-9, 0, 0), **gape(15.0), **folds(1.2), scale_throat=ONE * 1.12))
    c.key(FIST_R[1], ease='smooth', **at(1.75, hips_rot=(-3, 4, 5), chest=(-2, 5, 4), head=(-3, 4, 0), **gape(6.0)))
    c.key(FIST_R[2] + 3, ease='out', **at(1.3, hips_rot=(6, -3, -4), chest=(5, -4, -3), head=(-4, -3, 0), **gape(12.0), scale_throat=ONE * 1.3))  # the croak
    c.key(FIST_L[1], ease='smooth', **at(1.15, hips_rot=(3, -5, -6), chest=(2, -5, -4), head=(-2, -5, 0), **gape(3.0)))
    c.key(FIST_L[2] + 4, ease='smooth', **at(1.0, hips_rot=(9, 0, 1), spine=(3, 0, 0), chest=(6, 0, 0), head=(-6, 0, 0), **gape(5.0), **folds(0.95)))
    c.key(HAULED - 12, ease='smooth', **at(0.35, hips=(0.0, 0.0, 0.10), hips_rot=(7, 0, 0), chest=(3, 0, 0), head=(-4, 0, 0), **gape(2.0), **folds(1.08)))
    c.key(HAULED, ease='smooth', **at(0.10, hips_rot=(3, -2, 0), chest=(1, -4, 0), head=(0, -8, 0), **gape(1.0)))
    calls = dict(hips=(0.0, 0.08, -0.04), hips_rot=(-5, -5, 0), spine=(-3, -4, 0), chest=(-5, -6, 0), head=(-8, 0.5 * TWIN, -3), **gape(16.0), scale_throat=ONE * 1.2, beak1=(-6, 0, 0), beak2=(-8, 0, 0))
    c.key(CALLS, ease='out', **at(0.0, **calls))
    c.key(CALLS + 34, ease='smooth', **at(0.0, **dict(calls, hips=(0.0, 0.06, -0.03), head=(-6, 0.56 * TWIN, -4), **gape(13.0), scale_throat=ONE * 1.12)))
    c.key(ROUND[0], ease='smooth', **at(0.06, chest=(0, -5, 0), head=(0, 0.5 * TWIN, 0), **gape(2.0)))  # and it listens
    c.key(ROUND[1], ease='smooth', **at(0.08, hips_rot=(2, 1, 0), chest=(2, 1, 0), head=(3, 2, 0), **gape(1.0)))
    c.key(346, ease='smooth', **at(0.14, hips_rot=(3, 0, 0), chest=(3, 0, 0), head=(4, 0, 0), **gape(clips.SHUT), scale_throat=ONE * 0.92))
    c.key(OPENS, ease='smooth', **at(-0.04, hips=(0.0, 0.0, 0.10), hips_rot=(-2, 0, 0), chest=(-3, 0, 0), head=(-5, 0, 0), **gape(17.0), scale_throat=ONE * 1.18))
    c.key(OPENS + 34, ease='smooth', **at(-0.02, hips=(0.0, 0.0, 0.08), hips_rot=(-1, 0, 0), chest=(-2, 0, 0), head=(-4, 0, 0), **gape(14.0), scale_throat=ONE * 1.1))
    c.key(FRAMES, ease='smooth', **at(0.0))
    for limb, falls, lift, turn in (('handR', FIST_R, 0.10, -34.0), ('handL', FIST_L, 0.32, -56.0)):  # the fists: under, out, over the edge (low: the skin of the arm draws out in a web from a high one) and down, and there they stay
        x = 1.0 if limb == 'handL' else -1.0
        home = r[limb]
        c.key(0, **{limb: home - [0.0, UNDER + 1.6, 0.0]})
        c.key(8, ease='smooth', **{limb: home + [-0.35 * x, -UNDER - 0.4, -0.7]})
        c.key(falls[0], ease='smooth', **{limb: home + [-0.25 * x, -1.6, -0.35]})
        c.key(falls[0], ease='smooth', **{limb + '_rot': (-85.0, 0.0, 0.0)})  # the claws up
        c.key(falls[1], ease='out', **{limb: home + [0.05 * x, lift, 0.0], limb + '_rot': (turn, 0.0, 0.0)})
        c.key(falls[2], ease='in', **{limb: home, limb + '_rot': (0.0, 0.0, 0.0)})
        c.key(FRAMES, ease='linear', **{limb: home, limb + '_rot': (0.0, 0.0, 0.0)})
        c.plant(limb, falls[2], FRAMES)
    for limb in ('footL', 'footR'):  # the hind feet as far under as the bulk, folded up toward the fists as those go out (the skin of its flank runs from the one to the other), and on the ground when it is out
        for f, ease, under in ((0, 'smooth', UNDER + 1.6), (8, 'smooth', UNDER), (BREAKS - 2, 'smooth', UNDER), (BREAKS + 12, 'out', 1.7), (FIST_R[1], 'smooth', 0.95), (FIST_R[2] + 3, 'out', 0.8),
                               (FIST_L[1], 'smooth', 0.65), (FIST_L[2] + 4, 'smooth', 0.6), (HAULED - 12, 'smooth', 0.15), (HAULED - 6, 'smooth', 0.0), (FRAMES, 'linear', 0.0)):
            c.key(f, ease=ease, **{limb: r[limb] - [0.0, under, 0.0]})
        c.plant(limb, HAULED - 6, FRAMES)

    def shakes(f, ch):  # the weight of it coming out
        k = float(np.interp(f, (BREAKS, BREAKS + 10, HAULED - 20, HAULED), (0.0, 1.0, 0.7, 0.0)))
        ch.add('hips', (0.05 * k * sin(tau * f / 17.0), 0.04 * k * sin(tau * f / 11.0), 0.0))
        ch.add('hips_rot', (0.0, 1.2 * k * sin(tau * f / 23.0), 1.6 * k * sin(tau * f / 17.0 + 0.8)))
    c.layer(shakes)
    return c.mark(cry=CALLS, snd_heave=BREAKS - 2, rises=[0], whole=[16])
