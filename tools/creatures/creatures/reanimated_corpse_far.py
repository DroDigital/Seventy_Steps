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

from reanimated_corpse_blows import armed, held
from reanimated_corpse_clips import GAME


def corpse_stone(sk, mod):
    m = GAME['moves']['corpse_stone']
    f, loose = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    out = np.array([0.0, GAME.get('aim') or GAME['height'] * 0.6, GAME['radius'] + 0.3])  # where the bolt leaves (systems/projectiles.ts launch)
    k = loose / 54.0  # (keyed for a heave on frame 54: its beats keep their shares if the move's frame moves)
    c = Clip('corpse_stone', f, base=b)
    rest = dict(held(b), tailF=(0, 0, 0), tailB=(0, 0, 0), kneeL=b['kneeL'], kneeR=b['kneeR'])  # (the smock's front tail is pushed further out as it stoops: its thighs come up into it)
    grip = dict(curlL=(64,), curlR=(66,), thumbL=(44,), thumbR=(44,))
    c.key(0, **rest)
    c.key(10 * k, ease='smooth', **armed(mod, sk, dict(rest, hips=(0.0, -0.14, -0.06), hips_rot=(16, -4, 0), spine=(10, -2, 0), chest=(8, -3, 0), neck=(-4, 0, 0),
                                                       head=(-4, 2, 0), jaw=(10, 0, 0), curlL=(20,), curlR=(20,)), L=[0.14, 0.62, 0.36], R=[-0.2, 0.6, 0.36]))
    stoop = dict(rest, **grip, hips=(0.0, -0.32, -0.14), hips_rot=(40, -4, 0), spine=(22, -3, 0), chest=(20, -4, 0), neck=(-14, 0, 0), head=(-10, 4, 0), jaw=(14, 0, 0),
                 tailF=(-30, 0, 0), tailB=(-22, 0, 0), kneeL=(1.0, 0.1, 0.8), kneeR=(-1.05, 0.1, 0.75),
                 wristL=(30, 0, 0), wristR=(30, 0, 0), elbowL=(0.6, 0.0, -0.8), elbowR=(-0.6, 0.0, -0.8))
    stoop = armed(mod, sk, stoop, L=[0.12, 0.2, 0.7], R=[-0.14, 0.2, 0.7])  # (before its knees, the arms over them; 5 cm apart more for the Tripo body's long fingers)
    c.key(18 * k, ease='smooth', **stoop)
    for i, fr in enumerate(np.arange(21, 33, 3) * k):  # it wrenches the stone loose, back and forth
        s = 1 if i % 2 else -1
        c.key(fr, ease='smooth', **dict(stoop, hips_rot=stoop['hips_rot'] + [0, 5 * s, 2 * s], chest=stoop['chest'] + [0, 7 * s, 3 * s], handL=stoop['handL'] + [0.03 * s, 0.02, -0.01],
                                        handR=stoop['handR'] + [0.03 * s, 0.02, -0.01]))
    chest = dict(rest, **grip, hips=(0.0, -0.02, -0.03), hips_rot=(-2, 0, 0), spine=(-4, 0, 0), chest=(-9, 0, 0), neck=(-2, 0, 0), head=(-6, 0, 0), jaw=(16, 0, 0),
                 wristL=(-20, 0, 0), wristR=(-20, 0, 0), elbowL=(0.9, -0.4, -0.3), elbowR=(-0.9, -0.4, -0.3))
    c.key(40 * k, ease='smooth', **armed(mod, sk, chest, L=[0.18, 1.2, 0.3], R=[-0.18, 1.19, 0.3]))  # heaved up to its chest
    low = dict(chest, hips=(0.0, -0.07, -0.06), spine=(-6, 0, 0), chest=(-12, 0, 0), head=(-8, 0, 0), jaw=(22, 0, 0))
    c.key(loose - 6, ease='smooth', **armed(mod, sk, low, L=[0.22, 1.04, 0.28], R=[-0.22, 1.03, 0.28]))  # gathered low for the heave
    thrown = dict(chest, hips=(0.0, -0.02, 0.1), spine=(4, 0, 0), chest=(10, 0, 0), head=(-4, 0, 0), curlL=(10,), curlR=(10,), thumbL=(10,), thumbR=(10,),
                  wristL=(-30, 25, 0), wristR=(-30, -25, 0), jaw=(26, 0, 0))  # (the long hands turned out, 2026-12-09: their tips met)
    c.key(loose, ease='in', **armed(mod, sk, thrown, L=out + [0.22, 0.03, -0.02], R=out + [-0.155, 0.03, -0.02]))  # (the right 1.5 cm wider: the heels of the hands touched, 2026-12-05;
    # both 7 cm wider for the Tripo body's long fingers, the left 11, 2026-12-09)
    c.key(loose + 6, ease='out', **armed(mod, sk, dict(thrown, hips=(0.0, -0.02, 0.1), spine=(2, 0, 0), chest=(4, 0, 0), curlL=(6,), curlR=(6,), thumbL=(6,), thumbR=(6,),
                                                        wristL=(-36, 0, 0), wristR=(-36, 0, 0), jaw=(16, 0, 0)), L=out + [0.23, 0.26, 0.0], R=out + [-0.23, 0.26, 0.0]))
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
                handL=b['handL'] + [0.04, 0.06, -0.06], handR=b['handR'] + [-0.04, 0.06, -0.06], curlL=(40,), curlR=(44,))  # (drawn in: the Tripo body's arms are 4 cm shorter)
    c.key(s0 * 0.75, ease='smooth', **full)  # it fills its dead lungs
    thrown = armed(mod, sk, dict(full, spine=(-6, 0, 0), chest=(-12, 0, 0), neck=(-12, 0, 0), head=(-26, 4, 6), jaw=(38, 0, 0), curlL=(-6,), curlR=(-4,),
                                 thumbL=(-10,), thumbR=(-10,), wristL=(-24, 0, 0), wristR=(-24, 0, 0), elbowL=(0.6, -0.8, -0.2), elbowR=(-0.6, -0.8, -0.2)),
                   L=[0.62, 1.22, 0.18], R=[-0.6, 1.16, 0.22])
    c.key(s0 - 2, ease='in', **thrown)
    c.key((s0 + s1) / 2, ease='smooth', **dict(thrown, head=thrown['head'] + [-4, -8, -4], handL=thrown['handL'] + [0.02, 0.05, 0.02], handR=thrown['handR'] + [-0.02, 0.06, 0.02]))
    c.key(s1, ease='smooth', **dict(thrown, head=thrown['head'] + [4, -2, -2], jaw=(32, 0, 0)))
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
