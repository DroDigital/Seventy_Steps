"""
The Outsider's arrival (docs/CREATURE_MODELS.md §8), on the shots and sounds of its scene (data/cutscenesMore.ts): "Something is climbing
up out of the dark." In the tale it has climbed all its life in the dark, up the black tower's crumbling stones, and heaves up the slab
at the top to come out not at a giddy height but on "nothing less than the solid ground". So its right paw comes up through the ground
first, gropes and takes hold; the other after it; the bald head between them, bowed, and lifted into the light; it drags itself out to
the waist, gets a knee and then its feet under it and stands, staggering as it learns to; and it puts out its paw to who is there, "the
rotting outstretched paw", and lets it fall, for it has been alone a very long time.
"""

from __future__ import annotations

from math import sin

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

LENGTH = 440
UNDER = 2.05  # metres: how far under the ground it begins
OUT, GRIPS = 16, 46  # the right paw through the ground, and taking hold
SECOND, HOLDS = 62, 90  # the left
HEAD, LOOKS = 104, 140  # the head between them, bowed; and lifted
HEAVES = (150, 192)  # drags itself out to the waist
KNEE, STANDS = 218, 262  # a foot on the ground; and up on both
REACHES, FALLS = 332, 392  # the paw put out to who is there; and let fall
HOLD = {'R': (-0.27, 0.035, 0.40), 'L': (0.36, 0.035, 0.40)}  # where each paw takes hold of the ground


def arrive(sk, mod):
    b = mod.base(sk, hang=False)
    rest = held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR')
    c = Clip('arrive', LENGTH, base=b)

    def down(keys, y, **more):
        """A pose `y` metres under where it stands: its hips, its feet, and the hands but for those told."""
        out = dict(keys)
        out['hips'] = np.asarray(out['hips'], float) + [0.0, -y, 0.0]
        for k in ('footL', 'footR', 'handL', 'handR'):
            out[k] = np.asarray(out[k], float) + [0.0, -y, 0.0]
        out.update(more)
        return out

    def grips(keys, sides, curl=34.0):
        for s in sides:
            keys = place(mod, sk, dict(keys, **{'curl' + s: (curl,), 'thumb' + s: (26.0,), 'wrist' + s: (-48.0, 0.0, 0.0), 'elbow' + s: (0.9 if s == 'L' else -0.9, 0.5, -0.5)}), s, 'palm' + s, HOLD[s])
        return keys

    c.key(0, **down(rest, UNDER))
    climbs = down(dict(rest, chest=(4, 6, -4), clavR=(0, 0, -16), head=(20, 0, 0)), 1.74)
    up = lambda x, y, z, curl, wrist: dict(place(mod, sk, dict(climbs, curlR=(curl,), thumbR=(8,), wristR=wrist, elbowR=(-0.6, -0.4, -0.7)), 'R', 'palmR', (x, y, z)))  # noqa: E731
    c.key(OUT, ease='in', **up(-0.15, 0.04, 0.18, 62, (0, 0, 0)))
    c.key(OUT + 8, ease='out', **up(-0.16, 0.27, 0.20, 6, (-14, 0, 6)))  # it breaks the ground, the fingers flung open
    c.key(OUT + 17, ease='smooth', **up(-0.21, 0.24, 0.28, 30, (10, 0, -10)))  # and gropes
    c.key(GRIPS - 5, ease='smooth', **up(-0.27, 0.15, 0.36, 12, (-30, 0, 0)))
    one = grips(down(dict(rest, chest=(6, 8, -4), clavR=(0, 0, -14), head=(14, 0, 0)), 1.56), 'R')
    c.key(GRIPS, ease='in', **one)
    c.key(GRIPS + 9, ease='smooth', **dict(one, curlR=(58,), handL=np.asarray(one['handL'], float) + [0.22, 0.42, 0.10], elbowL=(0.8, -0.3, -0.6)))  # the fingers drawn in: it has hold
    drag = down(dict(rest, chest=(8, -8, 6), clavL=(0, 0, 16), clavR=(0, 0, -8), head=(20, 6, 0)), 1.46)
    drag = grips(dict(drag, handR=one['handR']), 'R', 58)
    c.key(SECOND, ease='smooth', **place(mod, sk, dict(drag, curlL=(50,), elbowL=(0.6, -0.3, -0.7)), 'L', 'palmL', (0.30, 0.02, 0.20)))
    c.key(SECOND + 10, ease='out', **place(mod, sk, dict(drag, curlL=(8,), wristL=(-16, 0, 0), elbowL=(0.6, -0.3, -0.7)), 'L', 'palmL', (0.34, 0.33, 0.30)))
    both = grips(drag, 'LR', 50)
    c.key(HOLDS, ease='in', **both)
    bowed = grips(down(dict(rest, hips_rot=(4, 0, 2), spine=(6, 0, 0), chest=(14, 0, 2), neck=(16, 0, 0), head=(30, 0, 6), jaw=(4, 0, 0)), 1.18), 'LR', 56)
    c.key(HEAD + 8, ease='smooth', **bowed)  # the bald head up between its paws, hanging
    looks = grips(down(dict(rest, hips_rot=(4, 0, 2), spine=(4, 0, 0), chest=(6, 0, 2), neck=(-6, 4, 0), head=(-16, 8, 8), jaw=(16, 0, 0)), 1.10), 'LR', 56)
    c.key(LOOKS, ease='smooth', **looks)  # and lifted into the light, the jaw falling on the breath
    c.key(HEAVES[0], ease='smooth', **grips(down(dict(rest, hips_rot=(6, 0, 0), spine=(8, 0, 0), chest=(12, 0, 0), neck=(4, 2, 0), head=(4, 4, 6), jaw=(6, 0, 0)), 1.14), 'LR', 60))  # it sinks to gather itself
    out_ = grips(down(dict(rest, hips=(0.0, 0.0, 0.05), hips_rot=(20, 0, 3), spine=(14, 0, 0), chest=(12, 0, -3), neck=(-6, 0, 0), head=(-14, 0, -4), jaw=(12, 0, 0)), 0.70), 'LR', 44)
    c.key(HEAVES[1], ease='smooth', **out_)  # out to the waist, on both its arms
    knee = down(dict(rest, hips=(0.03, 0.0, 0.10), hips_rot=(30, -6, -4), spine=(14, 0, 0), chest=(10, 0, 0), neck=(-2, 0, 0), head=(-6, -4, 0), jaw=(6, 0, 0)), 0.46)
    foot = np.asarray(b['footL'], float) + [0.03, 0.0, 0.10]
    c.key(KNEE - 12, ease='smooth', **grips(dict(knee, footL=foot + [0.02, 0.05, -0.12], footL_rot=(-10, 6, 0)), 'LR', 40))
    c.key(KNEE, ease='smooth', **grips(dict(knee, footL=foot, footL_rot=(0, 4, 0)), 'LR', 40))  # a foot on the ground
    crouched = dict(rest, hips=(0.04, -0.26, 0.12), hips_rot=(30, -4, -3), spine=(12, 0, 0), chest=(12, 0, 0), neck=(4, 0, 0), head=(6, 0, 4), jaw=(4, 0, 0), footL=foot, footL_rot=(0, 4, 0))
    crouched = place(mod, sk, dict(crouched, elbowL=(1.0, 0.0, -0.4)), 'L', 'palmL', (0.50, 0.42, 0.34))
    c.key(KNEE + 8, ease='smooth', **place(mod, sk, dict(grips(dict(knee, footL=foot, footL_rot=(0, 4, 0)), 'R', 40), elbowL=(1.0, 0.0, -0.4), curlL=(40,)), 'L', 'palmL', (0.50, 0.22, 0.42)))
    c.key(KNEE + 18, ease='smooth', **place(mod, sk, dict(crouched, footR=np.asarray(b['footR'], float) + [0.0, 0.06, -0.06], footR_rot=(24, 4, 0), curlR=(40,), curlL=(40,)), 'R', 'palmR', (-0.36, 0.26, 0.46)))
    reels = dict(rest, hips=(-0.03, -0.02, -0.03), hips_rot=(-2, 5, 4), spine=(-3, 0, 3), chest=(-6, 4, 3), neck=(2, 0, 4), head=(8, 6, 8), jaw=(12, 0, 0), footL=foot, footL_rot=(0, 4, 0),
                 handL=np.asarray(b['handL'], float) + [0.16, 0.16, 0.02], handR=np.asarray(b['handR'], float) + [-0.16, 0.12, 0.10], curlL=(24,), curlR=(24,))
    c.key(STANDS, ease='smooth', **reels)  # up, and swaying on its feet
    c.key(STANDS + 12, ease='smooth', **dict(reels, hips=(0.03, -0.05, 0.06), hips_rot=(6, 0, -4), chest=(6, -3, -3), head=(4, 0, -4), footL=np.asarray(b['footL'], float) + [0.02, 0.05, 0.11], footL_rot=(-6, 0, 0)))
    c.key(STANDS + 24, ease='smooth', **dict(rest, hips=(0.02, -0.03, 0.03), hips_rot=(4, -2, -2), chest=(5, 0, -2), head=(6, 0, -2), jaw=(6, 0, 0)))  # the foot drawn back under it: it has its feet
    c.key(STANDS + 44, ease='smooth', **dict(rest, chest=(2, 0, 0), head=(4, -2, 0)))
    asks = dict(rest, hips=(0.0, 0.0, 0.04), hips_rot=(2, 6, 0), spine=(-2, 2, 0), chest=(-4, 8, 2), neck=(-2, 0, 0), head=(-4, -10, 9), jaw=(12, 0, 0), curlR=(16,), thumbR=(8,), wristR=(-12, 0, 0), elbowR=(-0.8, -0.5, -0.2))
    c.key(REACHES - 22, ease='smooth', **place(mod, sk, dict(asks, curlR=(34,), chest=(-1, 4, 1), head=(-2, -6, 5)), 'R', 'palmR', (-0.22, 1.06, 0.44)))
    c.key(REACHES, ease='smooth', **place(mod, sk, asks, 'R', 'palmR', (-0.12, 1.32, 0.72)))  # the paw put out to who is there
    c.key(REACHES + 24, ease='smooth', **place(mod, sk, dict(asks, jaw=(6, 0, 0), curlR=(22,)), 'R', 'palmR', (-0.12, 1.29, 0.72)))
    c.key(FALLS, ease='smooth', **dict(rest, chest=(3, 0, 0), head=(8, -2, 2), jaw=(4, 0, 0)))  # and let fall
    c.key(LENGTH, ease='smooth', **rest)

    def strains(f, ch):  # what shakes in it while its arms hold all of it up
        k = np.interp(f, (HOLDS, HEAVES[0], HEAVES[1], KNEE + 14), (0.0, 1.0, 1.0, 0.0))
        ch.add('chest', (0.9 * k * sin(1.31 * f), 0.0, 0.8 * k * sin(1.07 * f + 1.0)))
        ch.add('head', (0.0, 0.8 * k * sin(0.9 * f), 0.9 * k * sin(1.23 * f)))
    c.layer(strains)
    c.mark(rises=[0], whole=[24])
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, STANDS + 30, LENGTH)
    return c.layer(reachable(mod, sk))
