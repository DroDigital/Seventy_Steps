"""
The night-gaunt's stagger and its death (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, it is knocked back and
over in the air, the wings thrown up and out of their beat, the paws snatched shut and the tail curled under, and it beats itself
level again. Dying, it makes no sound: the wings seize up over it and fail, it folds at the middle, the paws closing on nothing,
and drops out of the air, turning over to its left as it falls, and lies on the ground where it came down, the left wing crumpled
under it and the right laid over, the tail's last lash dying away ("On death it folds and drops without a sound": the sheet). The
game draws it 2.5 m up still, so its fall is all the clip's: the ground is `HOVER` under its frame. Every pose and timing invented,
fitting: the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Clip

import night_gaunt_kit as kit
from night_gaunt_blows import GAME, alive
from night_gaunt_kit import wings


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    rest = kit.rest_of(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    c.key(5, ease='out', **dict(rest, hips=(0.0, 0.06, -0.16), hips_rot=(-22.0, 6.0, 8.0), chest=(-10.0, 0.0, 0.0), neck=(-14.0, 0.0, 0.0), head=(-16.0, 8.0, 0.0),
                                curlL=(60.0,), curlR=(60.0,), handL=b['handL'] + [0.06, 0.12, -0.04], handR=b['handR'] + [-0.06, 0.16, -0.06],
                                **wings(flap=36.0, sweep=14.0, bend=-8.0, fold=-16.0, right=(28.0, 20.0, -4.0, -10.0, 0.0))))
    c.key(14, ease='smooth', **dict(rest, hips=(0.0, -0.08, -0.12), hips_rot=(-10.0, -4.0, -6.0), chest=(-4.0, 0.0, 0.0), head=(-6.0, -6.0, 0.0),
                                    curlL=(30.0,), curlR=(30.0,), **wings(flap=-30.0, sweep=-6.0, fold=-10.0)))
    c.key(24, ease='smooth', **dict(rest, hips=(0.0, 0.02, -0.04), hips_rot=(-2.0, 0.0, 2.0), head=(2.0, 0.0, 0.0), **wings(flap=18.0, fold=8.0)))
    c.key(f, ease='smooth', **rest)

    def tail(fr, ch):  # the tail curled under at the blow, lashing as it rights itself
        k = sin(np.pi * fr / f)
        for j, (name, v) in enumerate(kit.lash(fr / f, 2, size=1.4, seed=0.7).items()):
            ch.add(name, np.asarray(v) * k + np.array([-10.0 * k, 0.0, 0.0]))
    c.layer(tail)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    rest = kit.rest_of(b, *[f'tail{k}' for k in range(1, 7)])
    for k in range(1, 7):
        rest[f'tail{k}'] = np.zeros(3)
    ground = -mod.HOVER - mod.HANG[1]  # the ground in the frame its keys are made in (its rest's)
    c = Clip('death', f, base=b)
    c.key(0, **rest)
    seize = dict(rest, hips=(0.0, 0.1, -0.06), hips_rot=(-16.0, 0.0, 0.0), chest=(-10.0, 0.0, 0.0), neck=(-16.0, 0.0, 0.0), head=(-20.0, 0.0, 0.0),
                 curlL=(-30.0,), curlR=(-30.0,), handL=b['handL'] + [0.14, 0.22, 0.02], handR=b['handR'] + [-0.14, 0.22, 0.02],
                 **{f'tail{k}': (-8.0, 4.0 * k, 0.0) for k in range(1, 7)}, **wings(flap=40.0, sweep=8.0, bend=-10.0, fold=-20.0))
    c.key(8, ease='out', **seize)
    fold = dict(rest, hips=(0.0, -0.3, 0.0), hips_rot=(30.0, 8.0, 14.0), spine=(14.0, 0.0, 0.0), chest=(16.0, 0.0, 4.0), neck=(18.0, 0.0, 0.0), head=(14.0, 0.0, 6.0),
                curlL=(70.0,), curlR=(70.0,), handL=b['handL'] + [-0.06, 0.18, 0.22], handR=b['handR'] + [0.06, 0.12, 0.24],
                footL=b['footL'] + [0.0, 0.26, 0.24], footR=b['footR'] + [0.0, 0.3, 0.2], kneeL=(0.3, 0.2, 1.0), kneeR=(-0.3, 0.2, 1.0),
                **{f'tail{k}': (10.0, -6.0, 0.0) for k in range(1, 7)}, **wings(flap=10.0, sweep=30.0, bend=30.0, fold=40.0, cup=10.0))
    c.key(22, ease='smooth', **fold)  # it folds at the middle, the wings failing over it
    falling = dict(fold, hips=(0.1, (ground + 0.6) - 0.98, 0.0), hips_rot=(40.0, 14.0, 60.0), **wings(flap=30.0, sweep=20.0, bend=20.0, fold=30.0,
                                                                                                         right=(44.0, 24.0, 16.0, 20.0, 0.0)))
    c.key(40, ease='in', **falling)  # out of the air, turning over to its left as it drops
    down = dict(fold, hips=(0.14, (ground + DOWN) - 0.98, 0.04), hips_rot=(48.0, 16.0, 82.0), spine=(10.0, 0.0, 6.0), chest=(12.0, 0.0, 6.0),
                neck=(26.0, 10.0, 0.0), head=(16.0, 14.0, 10.0), footL=b['footL'] + [0.04, 0.34, 0.26], footR=b['footR'] + [0.0, 0.42, 0.2],
                **{f'tail{k}': (6.0, -10.0 - 2.0 * k, 0.0) for k in range(1, 7)}, **wings(flap=-30.0, sweep=26.0, bend=26.0, fold=40.0, cup=0.0,
                                                                                         right=(40.0, 10.0, 10.0, 30.0, 8.0)))
    c.key(48, ease='in', **down)  # down on its left side
    c.key(54, ease='out', **dict(down, hips=(0.14, (ground + DOWN + 0.05) - 0.98, 0.04)))  # (a little give as it lands)
    c.key(f, ease='smooth', **dict(down, curlL=(50.0,), curlR=(45.0,), head=(18.0, 16.0, 12.0)))

    def last(fr, ch):  # the tail's last lashes, dying away on the ground
        k = max(0.0, 1.0 - fr / 70.0) * min(1.0, fr / 8.0)
        for name, v in kit.lash(fr / f, 3, size=1.2, seed=1.9).items():
            ch.add(name, np.asarray(v) * k)
    c.layer(last)
    return c


DOWN = 0.32  # how far above the ground its hips lie, fallen on its side (its rest's frame: the game's ground is HOVER under its frame)


def made():
    return (stagger, death)
