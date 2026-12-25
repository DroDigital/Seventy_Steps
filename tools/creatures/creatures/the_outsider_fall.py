"""
The Outsider's stagger and its fall (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, it is knocked back a step on
its heels, the paws flung up and the head thrown back, and staggers forward again into its stoop ("I had to stagger forward several
steps to avoid falling", "The Outsider"). Its death is the tale's end of it: "I stretched out my fingers to the abomination ... I
touched the rotting outstretched paw of the monster beneath the golden arch" and knew "a cold and unyielding surface of polished
glass": struck, it straightens and puts out its right paw before it, the fingers stretched, and holds there, touching what is not
there; the picture breaks in shards about it as that mirror did (the death's own treatment, data/bossDeathsWaking.ts), and the night-wind
takes them. It does not fall: the glass goes, not the body.
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

from the_outsider_clips import GAME

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = b['hangL'], b['hangR']
    c = Clip('stagger', f, base=b)
    rest = dict(ZERO, hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(5, ease='out', hips=(0.0, 0.02, -0.08), hips_rot=(-8, 4, 3), spine=(-6, 0, 0), chest=(-13, 5, -4), neck=(-6, 0, 0), head=(-22, 6, -6), jaw=(18, 0, 0),
          hangL=hl + [0.12, 0.34, 0.18], hangR=hr + [-0.14, 0.38, 0.16], curlL=(20,), curlR=(20,), wristL=(-30, 0, 0), wristR=(-30, 0, 0))
    c.key(12, ease='smooth', hips=(0.0, 0.0, -0.1), hips_rot=(-6, 5, 3), spine=(-4, 0, 0), chest=(-9, 6, -4), neck=(-4, 2, 0), head=(-14, 8, -6), jaw=(12, 0, 0),
          hangL=hl + [0.08, 0.26, 0.14], hangR=hr + [-0.12, 0.3, 0.14], curlL=(28,), curlR=(28,), wristL=(-24, 0, 0), wristR=(-24, 0, 0))
    c.key(21, ease='smooth', hips=(0.0, -0.03, 0.03), hips_rot=(5, -2, 0), spine=(3, 0, 0), chest=(8, -4, 0), neck=(3, -3, 0), head=(6, -6, 2), jaw=(8, 0, 0),
          hangL=hl + [0.02, 0.06, 0.08], hangR=hr + [-0.02, 0.06, 0.08], curlL=(44,), curlR=(46,), wristL=(0, 0, 0), wristR=(0, 0, 0))  # staggered forward again
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    struck = dict(rest, hips=(0.0, 0.0, -0.04), chest=(-6, 0, 0), head=(-12, 4, 0), jaw=(14, 0, 0), handL=b['handL'] + [0.04, 0.1, 0.0], handR=b['handR'] + [-0.04, 0.1, 0.0])
    c.key(6, ease='out', **struck)
    reach = dict(rest, hips=(0.0, 0.0, 0.03), hips_rot=(-2, 0, 0), spine=(-3, 0, 0), chest=(-6, 4, 0), neck=(-2, 0, 0), head=(-4, -4, 0), jaw=(6, 0, 0),
                 curlR=(4,), thumbR=(6,), wristR=(-10, 0, 0), elbowR=(-0.8, -0.4, -0.2), handL=b['handL'] + [0.02, 0.04, 0.04], curlL=(40,))
    touch = place(mod, sk, reach, 'R', 'palmR', [-0.1, 1.42, 0.62])
    c.key(26, ease='smooth', **place(mod, sk, dict(reach, curlR=(20,)), 'R', 'palmR', [-0.16, 1.3, 0.4]))  # it straightens and puts out its paw
    c.key(40, ease='smooth', **touch)  # the fingers stretched, touching
    c.key(56, ease='smooth', **dict(touch, head=(-8, -4, 0), jaw=(10, 0, 0)))  # and holds there: it knows itself
    c.key(f, ease='hold', **dict(touch, head=(-9, -4, 0), jaw=(11, 0, 0)))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death)
