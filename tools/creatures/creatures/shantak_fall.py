"""
The shantak's stagger and its fall (docs/creature_models/shantak.md, "Death, wounds, severance": "it tumbles from the air and lies with one
wing open"). Staggered it is still in the air: knocked back off its beat, its head thrown up and its wings flung anyhow, it drops, and
catches itself on one hard stroke. Killed, its wings are flung up by the air as it stops beating them; it rolls and comes down all the
way from where it hung to the ground, breast first, the neck and the head after it, and lies on its breast and its left shoulder with that
wing open wide on the ground, the other crumpled up beside it, its long neck stretched out and its head on its cheek, the jaw fallen. Every pose and timing
invented, fitting: the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import shantak_kit as kit
from keykit import Clip
from shantak_blows import lay
from shantak_kit import both, more, pose, wings
from shantak_rig import NECK, TAIL


def stagger(sk, mod):
    n = 34
    c = Clip('stagger', n, base=kit.aloft())
    struck = pose(root=(0.05, -0.02, -0.26), hips_rot=(4.0, -7.0, 11.0), spine=(-4.0, -3.0, 0.0), chest=(-11.0, -5.0, 0.0), neck1=(2.0, 3.0, 0.0), neck2=(-4.0, 5.0, 0.0),
                  neck3=(-14.0, 5.0, 0.0), neck4=(-18.0, 4.0, 0.0), head=(-22.0, 6.0, -12.0), gape=(42.0,), **both('leer', 18.0), **both('ear', 44.0, -8.0, 0.0),
                  legL=(-60.0, 6.0, 14.0), legR=(-48.0, -8.0, 16.0), **both('toes', -10.0, 10.0),
                  **wings(arm=38.0, fore=10.0, hand=14.0, sweep=-14.0, twist=-8.0, fold=0.06, cup=-8.0, curl=-14.0, sides='L'),
                  **wings(arm=2.0, fore=-16.0, hand=-20.0, sweep=8.0, twist=8.0, fold=0.55, cup=12.0, curl=16.0, sides='R'))
    drop = pose(root=(0.02, -0.34, -0.20), hips_rot=(30.0, 5.0, -8.0), spine=(4.0, 2.0, 0.0), chest=(3.0, 3.0, 0.0), neck1=(-4.0, -4.0, 0.0), neck2=(2.0, -5.0, 0.0),
                neck3=(6.0, -4.0, 0.0), neck4=(10.0, -2.0, 0.0), head=(20.0, -3.0, 13.0), gape=(20.0,), **both('ear', 26.0, 6.0, 0.0), legL=(-26.0, 22.0, 4.0), legR=(-34.0, 26.0, 2.0),
                **both('toes', 16.0, 4.0), **wings(arm=36.0, fore=14.0, hand=20.0, sweep=-4.0, twist=-10.0, fold=0.34, cup=-14.0, curl=-22.0, sides='L'),
                **wings(arm=30.0, fore=10.0, hand=16.0, sweep=-2.0, twist=-8.0, fold=0.44, cup=-10.0, curl=-18.0, sides='R'))
    caught = pose(root=(0.0, -0.12, -0.10), hips_rot=(29.0, 1.0, 2.0), neck1=(-20.0, 0.0, 0.0), neck2=(-14.0, 0.0, 0.0), head=(6.0, 0.0, -4.0), gape=(13.0,), legL=(-24.0, 0.0, 12.0),
                  legR=(-14.0, -4.0, 14.0), **wings(arm=-32.0, fore=-4.0, hand=4.0, sweep=8.0, twist=8.0, fold=0.02, cup=-10.0, curl=-14.0))
    lay(c, [(0, 'cr', kit.rest_of()), (5, 'out', struck), (14, 'smooth', drop), (23, 'smooth', caught), (n, 'smooth', kit.rest_of())])

    def rattle(f, ch):
        k = max(0.0, 1.0 - f / 22.0) * min(1.0, f / 3.0)
        for i, name in enumerate(NECK):
            ch.add(name, np.array([0.0, 2.6 * sin(tau * f / 11.0 - 0.7 * i), 0.0]) * k)
        for i, name in enumerate(TAIL):
            ch.add(name, np.array([-(2.0 + 0.8 * i) * sin(tau * f / 26.0 - 0.45 * i), (1.5 + 0.9 * i) * sin(tau * f / 19.0 - 0.5 * i), 0.0]) * k)
    c.layer(rattle)
    return c


DOWN = -1.20  # how far below where it hangs its root lies when it is down


def fallen():
    """How it lies: on its breast and its left shoulder, the neck along the ground, the head on its cheek; the left wing open flat, the
    right crumpled; one leg out behind it and one drawn up."""
    return pose(root=(0.10, DOWN, 0.05), hips_rot=(58.0, 6.0, -12.0), spine=(3.0, 2.0, 0.0), chest=(2.0, 5.0, 0.0), neck1=(25.0, -4.0, 0.0), neck2=(16.0, -6.0, 0.0),
                neck3=(-10.0, 10.0, 0.0), neck4=(-34.0, 18.0, 20.0), head=(-50.0, 12.0, 68.0), gape=(30.0,), **both('leer', 4.0), **both('ear', 14.0, 10.0, 0.0),
                legL=(18.0, -6.0, 24.0), legR=(-30.0, 30.0, 14.0), hipL=(16.0, 30.0), hipR=(12.0, 22.0), footL_rot=(50.0, 0.0, 0.0), footR_rot=(40.0, 0.0, 0.0),
                toesL=(40.0, -6.0), toesR=(56.0, -10.0), tail1=(-42.0, 5.0, 0.0), tail2=(-20.0, 7.0, 0.0), tail3=(-4.0, 8.0, 0.0), tail4=(6.0, 9.0, 0.0), tail5=(8.0, 9.0, 0.0),
                tail6=(6.0, 8.0, 0.0),
                **wings(arm=-18.0, fore=-12.0, hand=-2.0, sweep=-6.0, twist=0.0, fold=0.08, cup=0.0, curl=0.0, sides='L'),
                **wings(arm=-14.0, fore=-38.0, hand=-36.0, sweep=-8.0, twist=6.0, fold=0.80, cup=8.0, curl=16.0, sides='R'))


def death(sk, mod):
    n = 80
    b = kit.rest_of()
    c = Clip('death', n, base=kit.aloft())
    end = fallen()
    struck = pose(hips_rot=(6.0, -4.0, 6.0), spine=(-5.0, 0.0, 0.0), chest=(-12.0, -4.0, 0.0), neck1=(0.0, 3.0, 0.0), neck2=(-8.0, 5.0, 0.0), neck3=(-16.0, 5.0, 0.0),
                  neck4=(-20.0, 4.0, 0.0), head=(-24.0, 6.0, -10.0), gape=(46.0,), **both('leer', 18.0), **both('ear', 46.0, -8.0, 0.0), legL=(-62.0, 4.0, 14.0), legR=(-50.0, -10.0, 16.0),
                  **both('toes', -14.0, 12.0), **wings(arm=30.0, fore=12.0, hand=18.0, sweep=-10.0, twist=-8.0, fold=0.0, cup=-10.0, curl=-20.0, fan=7.0))
    fails = pose(hips_rot=(16.0, 2.0, -16.0), spine=(0.0, 0.0, 0.0), chest=(-4.0, 2.0, 0.0), neck1=(6.0, -3.0, 0.0), neck2=(4.0, -5.0, 0.0), neck3=(-2.0, -5.0, 0.0), neck4=(-4.0, -3.0, 0.0),
                 head=(0.0, -5.0, 12.0), gape=(30.0,), legL=(-36.0, 20.0, 6.0), legR=(-24.0, 14.0, 10.0), **both('toes', 24.0, 0.0),
                 **wings(arm=50.0, fore=8.0, hand=14.0, sweep=-6.0, twist=-6.0, fold=0.34, cup=-12.0, curl=-26.0, sides='L'),
                 **wings(arm=40.0, fore=12.0, hand=22.0, sweep=-2.0, twist=-10.0, fold=0.22, cup=-14.0, curl=-28.0, sides='R'))
    falls = pose(hips_rot=(40.0, 8.0, -46.0), spine=(4.0, 0.0, 0.0), chest=(4.0, 3.0, 0.0), neck1=(-10.0, 6.0, 0.0), neck2=(-16.0, 7.0, 0.0), neck3=(-16.0, 6.0, 0.0), neck4=(-10.0, 4.0, 0.0),
                 head=(-14.0, 6.0, -14.0), gape=(26.0,), legL=(4.0, 16.0, 16.0), legR=(-10.0, 24.0, 12.0), hipL=(8.0, 10.0), hipR=(8.0, 6.0), **both('toes', 30.0, -2.0),
                 tail1=(8.0, 4.0, 0.0), tail2=(10.0, 5.0, 0.0), tail3=(9.0, 5.0, 0.0), tail4=(8.0, 5.0, 0.0),
                 **wings(arm=54.0, fore=16.0, hand=18.0, sweep=-8.0, twist=-8.0, fold=0.22, cup=-14.0, curl=-30.0, sides='L'),
                 **wings(arm=58.0, fore=4.0, hand=2.0, sweep=-10.0, twist=-4.0, fold=0.5, cup=-8.0, curl=-18.0, sides='R'))
    strikes = more(end, hips_rot=(-3.0, 0.0, -12.0), chest=(5.0, 0.0, 0.0), neck1=(-28.0, -2.0, 0.0), neck2=(-26.0, 0.0, 0.0), neck3=(-14.0, -4.0, 0.0), neck4=(6.0, -8.0, -12.0),
                   head=(16.0, -4.0, -50.0), gape=(8.0,), legL=(-10.0, 6.0, -8.0), legR=(-6.0, 4.0, -8.0), tail1=(24.0, 0.0, 0.0), tail2=(18.0, 0.0, 0.0), tail3=(8.0, 0.0, 0.0),
                   flapL=(36.0, 14.0, 16.0), webL=(-10.0, -24.0, 0.0), foldL=(0.06,), flapR=(30.0, 24.0, 36.0), webR=(-18.0, -30.0, 0.0), foldR=(-0.30,))
    slap = more(end, hips_rot=(2.0, 0.0, 5.0), neck1=(-4.0, 0.0, 0.0), neck2=(-3.0, 0.0, 0.0), neck3=(2.0, 0.0, 0.0), neck4=(5.0, 0.0, -4.0), head=(6.0, 0.0, -16.0), gape=(-10.0,),
                tail1=(-2.0, 0.0, 0.0), flapL=(2.0, 3.0, 9.0), webL=(-5.0, -10.0, 0.0), flapR=(12.0, 16.0, 24.0), webR=(-10.0, -16.0, 0.0), foldR=(-0.16,), legL=(3.0, 2.0, 2.0))
    rebound = more(end, hips_rot=(-1.0, 0.0, 1.0), neck1=(-2.0, 1.0, 0.0), neck3=(-3.0, 0.0, 0.0), neck4=(-3.0, 0.0, 2.0), head=(-3.0, 0.0, 6.0), gape=(5.0,), tail2=(3.0, 0.0, 0.0),
                   flapL=(3.0, -1.0, -2.0), webL=(2.0, 5.0, 0.0), flapR=(3.0, 5.0, 8.0), webR=(-4.0, -5.0, 0.0), foldR=(-0.05,))
    keys = [(0, 'cr', b), (6, 'out', struck), (15, 'smooth', fails), (30, 'smooth', falls), (41, 'in', strikes), (48, 'out', slap), (56, 'smooth', rebound), (68, 'smooth', end)]
    names = sorted(set().union(*(p.keys() for _, _, p in keys)) - {'root'})
    for f, ease, p in keys:
        c.key(f, ease=ease, **{k: p.get(k, b.get(k, np.zeros(3))) for k in names})
    c.key(0, root=b['root']).key(6, ease='out', root=(0.03, 0.03, -0.12)).key(12, ease='smooth', root=(0.05, 0.02, -0.14))
    c.key(41, ease='in', root=(0.12, DOWN - 0.03, 0.0)).key(47, ease='out', root=(0.11, DOWN + 0.07, 0.03)).key(54, ease='in', root=end['root']).key(n, root=end['root'])

    def last(f, ch):  # the last of it: the breath let go, the open wing's fingers and the tail's end drawn in a little
        t = kit.eased((f - 58) / 20.0)
        ch.add('chest', np.array([1.2, 0.0, 0.0]) * t)
        ch.add('webL', np.array([1.0, 4.0, -2.0]) * t)
        ch.add('toesR', np.array([-14.0, 3.0]) * t)
        ch.add('gape', (3.0 * t,))
        for i, name in enumerate(TAIL):
            ch.add(name, np.array([0.0, 1.0 + 0.6 * i, 0.0]) * t)
        k = kit.window(f, 14, 38, 6, 4)  # the webs flogged as it comes down
        for s, late in (('L', 0.0), ('R', 1.4)):
            ch.add('web' + s, np.array([3.0 * sin(tau * f / 5.5 + late), 8.0 * sin(tau * f / 5.5 + late - 1.0), 0.0]) * k)
    c.layer(last)
    return c
