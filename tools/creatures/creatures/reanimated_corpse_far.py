"""
What the reanimated corpse does from afar (docs/CREATURE_MODELS.md §10; its moveset's sheet docs/creature_models/movesets_phase3.md),
both from its tale. The stone: stooped, it wrenches a stone loose from the ground at its feet with both hands ("removing the stones
quietly, one by one, from the centuried wall", VI) and heaves it from its chest, the right hand at the point the simulation looses
the bolt from, on that frame (check.py, LOOSES). The scream: it fills its dead lungs and throws its head back, its hands thrown out
("threw out its frantic hands", IV), and screams ("the scream of a dead man", IV); the hearing takes the mind.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip

from reanimated_corpse_blows import held
from reanimated_corpse_clips import GAME


def corpse_stone(sk, mod):
    m = GAME['moves']['corpse_stone']
    f, loose = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    out = np.array([0.0, GAME.get('aim') or GAME['height'] * 0.6, GAME['radius'] + 0.3])  # where the bolt leaves (systems/projectiles.ts launch)
    k = loose / 54.0  # (keyed for a heave on frame 54: its beats keep their shares if the move's frame moves)
    c = Clip('corpse_stone', f, base=b)
    rest = held(b)
    grip = dict(curlL=(64,), curlR=(66,), thumbL=(44,), thumbR=(44,))
    c.key(0, **rest)
    stoop = dict(rest, **grip, hips=(0.0, -0.3, -0.12), hips_rot=(30, -6, 0), spine=(18, -4, 0), chest=(16, -6, 0), neck=(-8, 0, 0), head=(-6, 4, 0), jaw=(14, 0, 0),
                 handL=np.array([0.05, 0.12, 0.5]), handR=np.array([-0.2, 0.11, 0.5]), wristL=(30, 0, 0), wristR=(30, 0, 0), elbowL=(0.6, 0.0, -0.8), elbowR=(-0.6, 0.0, -0.8))
    c.key(12 * k, ease='smooth', **dict(stoop, curlL=(20,), curlR=(20,)))
    c.key(18 * k, ease='smooth', **stoop)
    for i, fr in enumerate(np.arange(21, 33, 3) * k):  # it wrenches the stone loose, back and forth
        s = 1 if i % 2 else -1
        c.key(fr, ease='smooth', **dict(stoop, hips_rot=(30, -6 + 5 * s, 2 * s), chest=(16, -6 + 7 * s, 3 * s), handL=stoop['handL'] + [0.03 * s, 0.03, 0.0],
                                        handR=stoop['handR'] + [0.03 * s, 0.03, 0.0]))
    chest = dict(rest, **grip, hips=(0.0, -0.02, -0.03), hips_rot=(-2, 0, 0), spine=(-4, 0, 0), chest=(-9, 0, 0), neck=(-2, 0, 0), head=(-6, 0, 0), jaw=(16, 0, 0),
                 handL=np.array([0.11, 1.18, 0.3]), handR=np.array([-0.11, 1.17, 0.3]), wristL=(-20, 0, 0), wristR=(-20, 0, 0), elbowL=(0.9, -0.4, -0.3), elbowR=(-0.9, -0.4, -0.3))
    c.key(40 * k, ease='smooth', **chest)  # heaved up to its chest
    c.key(loose - 6, ease='smooth', **dict(chest, hips=(0.0, -0.06, -0.06), spine=(-6, 0, 0), chest=(-12, 0, 0), head=(-8, 0, 0), handL=np.array([0.11, 1.02, 0.28]),
                                           handR=np.array([-0.11, 1.01, 0.28]), jaw=(22, 0, 0)))  # gathered low for the heave
    c.key(loose, ease='in', **dict(chest, hips=(0.0, -0.02, 0.04), spine=(2, 0, 0), chest=(6, 0, 0), head=(-2, 0, 0), handL=out + [0.07, 0.03, -0.04],
                                   handR=out + [-0.07, 0.03, -0.04], curlL=(10,), curlR=(10,), thumbL=(10,), thumbR=(10,), wristL=(-30, 0, 0), wristR=(-30, 0, 0), jaw=(26, 0, 0)))
    c.key(loose + 6, ease='out', **dict(chest, hips=(0.0, -0.02, 0.06), spine=(4, 0, 0), chest=(8, 0, 0), handL=out + [0.1, 0.24, 0.02], handR=out + [-0.1, 0.24, 0.02],
                                        curlL=(6,), curlR=(6,), thumbL=(6,), thumbR=(6,), wristL=(-36, 0, 0), wristR=(-36, 0, 0), jaw=(16, 0, 0)))
    c.key(loose + 20, ease='smooth', **dict(rest, hips=(0.0, -0.01, 0.03), chest=(4, 0, 0), handL=b['handL'] + [0.0, 0.1, 0.14], handR=b['handR'] + [0.0, 0.1, 0.14], jaw=(10, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=loose, cry=[int(14 * k), loose - 6])
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c


def corpse_scream(sk, mod):
    m = GAME['moves']['corpse_scream']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('corpse_scream', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    full = dict(rest, hips=(0.0, 0.01, -0.02), spine=(-4, 0, 0), chest=(-10, 0, 0), neck=(-4, 0, 0), head=(-8, 0, 0), jaw=(8, 0, 0),
                handL=b['handL'] + [0.04, 0.04, -0.02], handR=b['handR'] + [-0.04, 0.04, -0.02], curlL=(40,), curlR=(44,))
    c.key(s0 * 0.75, ease='smooth', **full)  # it fills its dead lungs
    thrown = dict(full, spine=(-6, 0, 0), chest=(-12, 0, 0), neck=(-12, 0, 0), head=(-26, 4, 6), jaw=(38, 0, 0),
                  handL=np.array([0.62, 1.22, 0.18]), handR=np.array([-0.6, 1.16, 0.22]), curlL=(-6,), curlR=(-4,), thumbL=(-10,), thumbR=(-10,),
                  wristL=(-24, 0, 0), wristR=(-24, 0, 0), elbowL=(0.6, -0.8, -0.2), elbowR=(-0.6, -0.8, -0.2))
    c.key(s0 - 2, ease='in', **thrown)
    c.key((s0 + s1) / 2, ease='smooth', **dict(thrown, head=(-30, -4, 2), handL=thrown['handL'] + [0.02, 0.05, 0.02], handR=thrown['handR'] + [-0.02, 0.06, 0.02]))
    c.key(s1, ease='smooth', **dict(thrown, head=(-22, 2, 4), jaw=(32, 0, 0)))
    c.key(s1 + 10, ease='out', **dict(rest, hips=(0.0, -0.02, 0.0), spine=(4, 0, 0), chest=(8, 0, 0), neck=(6, 0, 0), head=(10, -2, 6), jaw=(18, 0, 0),
                                      handL=b['handL'] + [0.02, 0.06, 0.06], handR=b['handR'] + [-0.02, 0.06, 0.06]))  # spent, sagging
    c.key(f, ease='smooth', **rest)

    def scream(fr, ch):  # while it screams: the jaw shakes, the head trembles, the thrown hands claw at nothing
        if s0 - 2 < fr < s1 + 2:
            on = sin(pi * (fr - s0 + 2) / (s1 - s0 + 4)) ** 0.5
            ch.add('jaw', (4 * on * sin(tau * fr * 9 / 60), 0, 0))
            ch.add('head', (2 * on * sin(tau * fr * 6 / 60), 4 * on * sin(tau * fr * 2.3 / 60), 3 * on * sin(tau * fr * 3.1 / 60 + 1.0)))
            ch.add('chest', (1.5 * on * sin(tau * fr * 9 / 60), 0, 0))
            ch.add('curlL', (24 * on * (0.5 + 0.5 * sin(tau * fr * 2.6 / 60)),))
            ch.add('curlR', (24 * on * (0.5 + 0.5 * sin(tau * fr * 2.1 / 60 + 2.0)),))
    c.layer(scream)
    c.mark(cry=s0 - 2)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c
