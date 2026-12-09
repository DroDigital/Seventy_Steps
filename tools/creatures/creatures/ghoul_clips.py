"""
The ghoul's clips (docs/CREATURE_MODELS.md §8): its own, keyed for its weight (a heavy thing, quick in the head and jaw) and its
temperament (a pack hunter: it listens, scents and never quite keeps still). It goes on its two half-hooved feet, slumped forward, its
long arms hanging, the claws just off the ground: "roughly bipedal, ... a forward slumping" ("Pickman's Model"; 2026-12-04, the
author: "don't invent anything": its frames had it on its knuckles, and the tale wins where they part). Made for the game's frame
data (tools/creatures/export_data.mjs -> build/game.json): a blow is its move's frames with its hit window on the frames the
simulation opens it (ghoul_blows.py).

Channels are jointed.py's; the carried pose is the rest pose with its hooves on the ground and its hands hanging (`base`).
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['ghoul']

# where each hand hangs (its wrist: the long arm a little bent, the hand hanging from it, the claws just off the ground), how it hangs
# (its turn from the hand laid flat, ghoul.FLAT), and how its claws are drawn in; where each foot meets the ground as it stands, and its
# fetlock above that (the Tripo body, 2026-12-09: its feet under its hips and hump, side by side, where Tripo stood it mid-stride)
HANG = np.array([0.74, 0.58, 0.14])
HANG_ROT = (45.0, 0.0, 0.0)
HANG_CURL = (22.0,)
HOOF = np.array([0.24, 0.0, 0.02])
FETLOCK_UP = np.array([0.0, 0.08, -0.1])
GROUND = np.array([0.7, 0.3, 0.34])  # a wrist where the hand lies flat on the ground before it (a fall, a pounce)
SIDE = {'L': np.array([1.0, 1, 1]), 'R': np.array([-1.0, 1, 1])}


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A limb through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward: (along, up, how far through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = -2 * half / duty * (1 - duty)  # the ground's own pace, kept at lift and at touch: a foot does not skate
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.3, s


def base(sk, mod):
    b = mod.limbs(sk).rest()
    for side in 'LR':
        b['hand' + side], b['hand' + side + '_rot'], b['curl' + side] = HANG * SIDE[side], HANG_ROT, HANG_CURL
        b['foot' + side], b['meta' + side] = (HOOF + FETLOCK_UP) * SIDE[side], b['metaL']  # (both feet stand alike: Tripo made it mid-stride)
    return b


def ground(sk, mod):
    """Where its hands lie flat on the ground before it: where a fall or a claw at the earth puts them."""
    return {'hand' + side: GROUND * SIDE[side] for side in 'LR'}


def hang(x=0.0, y=0.0, z=0.0):
    """A hand's turn at the wrist, from its hanging."""
    return (HANG_ROT[0] + x, y, z)


def idle(sk, mod):
    c = Clip('idle', 150, loop=True, base=base(sk, mod))
    # it listens to its left, lifts its muzzle to scent, looks the other way, settles
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0))
    c.key(38, head=(3, 15, 7), neck=(0, 6, 2), jaw=(3, 0, 0), ease='smooth')
    c.key(56, head=(4, 13, 9), neck=(0, 6, 2), jaw=(0, 0, 0), ease='smooth')
    c.key(84, head=(-13, 3, -2), neck=(-5, 0, 0), jaw=(9, 0, 0), ease='smooth')
    c.key(100, head=(-11, -2, -3), neck=(-4, -2, 0), jaw=(6, 0, 0), ease='smooth')
    c.key(128, head=(1, -11, -4), neck=(-2, -4, -1), jaw=(0, 0, 0), ease='smooth')  # (the neck lifted as it looks aside: the jaw rides over the shoulder)
    c.key(150, head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0), ease='smooth')
    # the hanging claws work, one hand and then the other
    for start, side in ((16, 'L'), (92, 'R')):
        c.key(0, **{'curl' + side: HANG_CURL})
        c.key(start, **{'curl' + side: HANG_CURL}, ease='smooth')
        c.key(start + 9, **{'curl' + side: (HANG_CURL[0] + 18,)}, ease='smooth')
        c.key(start + 24, **{'curl' + side: HANG_CURL}, ease='smooth')
        c.key(150, **{'curl' + side: HANG_CURL}, ease='smooth')

    def life(f, ch):
        breath = wander(f / 150, 2, seed=1.7)  # two breaths a loop: it pants
        sway = wander(f / 150 + 0.1, 1, seed=0.6)  # its weight from one hoof to the other
        ch.add('chest', (-1.8 * breath, 0, -2.2 * sway))
        ch.add('spine', (0.9 * breath, 0, 1.0 * sway))
        ch.add('hips', (0.024 * sway, 0.006 * breath - 0.004, 0.0))
        ch.add('hips_rot', (0, 0, 1.6 * sway))
        ch.add('clavL', (0, 0, 2.0 * breath))
        ch.add('clavR', (0, 0, -1.6 * breath))
        ch.add('handL', (0, 0, 0.02 * sway))  # the hanging arms sway a little with it
        ch.add('handR', (0, 0, -0.02 * sway))
    c.layer(life)
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, 150)
    return c


def gait(name, frames, stride, duty, lift, swing, life, loop=True, hoof_z=0.0, held=(0.0, 0.0, 0.0)):
    """A cycle of its two hooves, each landing half a cycle after the other, and of its hanging arms swung against them (each forward as the
    other side's leg is): `swing` metres either way, carried `held` (higher, further forward, further out) as it goes faster."""
    def make(sk, mod):
        c = Clip(name, frames, loop=loop, stride=stride, base=base(sk, mod))
        half = stride * duty / 2
        phases = {'L': 0.0, 'R': 0.5}

        def limbs(f, ch):
            u = f / frames
            for side in 'LR':
                dz, dy, s = step(u - phases[side], duty, half, lift)
                hoof = HOOF * SIDE[side] + [0.0, dy, dz + hoof_z]
                ch['foot' + side] = hoof + FETLOCK_UP + [0, 0.03 * sin(pi * s), 0]
                ch['foot' + side + '_rot'] = (34 * sin(pi * s) - 10 * sin(tau * min(s * 1.4, 1.0)) * (s > 0), 0, 0)
                ch['meta' + side] = (44 + 22 * sin(pi * s),)
                fore = -cos(tau * (u - phases[side]))  # its arm: back as its own leg lands before it, forward as the other's does
                ch['hand' + side] = (HANG + [held[2], held[0] + 0.05 * fore * fore, held[1] + swing * fore]) * SIDE[side]
                ch['hand' + side + '_rot'] = hang(-18 * fore)  # the hand trails the arm's swing
                ch['curl' + side] = (HANG_CURL[0] + 6 * fore,)
            life(u, ch)
        c.layer(limbs)
        marks = {}
        for side in 'LR':
            start = phases[side] * frames
            c.plant('hoof' + side, int(np.ceil(start)) + 1, int(np.floor(start + duty * frames)) - 1)
            marks['hoof' + side] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def _walk_life(u, ch):
    a = tau * u
    ch.add('hips', (0.022 * sin(a), -0.05 + 0.014 * cos(2 * a), 0.0))  # it rides up over each hoof in turn, swaying onto it
    ch.add('hips_rot', (4.0, 5.0 * sin(a), 3.0 * sin(a + 0.5)))
    ch.add('spine', (5.0, -3.0 * sin(a), -1.5 * sin(a + 0.5)))
    ch.add('chest', (6.0 + 1.5 * cos(2 * a + 0.5), -6.0 * sin(a), -3.0 * sin(a + 1.9)))  # the slumped shoulders turned against the hips
    ch.add('neck', (-6.0, 3.0 * sin(a), 2.0 * sin(a + 1.9)))
    ch.add('head', (-3.0 + 2.5 * cos(2 * a), 3.0 * sin(a), 2.5 * sin(a + 1.9)))  # the head kept level, nodding a little, the muzzle searching
    ch.add('jaw', (4 + 2 * cos(2 * a + 1.0), 0, 0))


def _run_life(u, ch):
    a = tau * u
    # it lopes, slumped lower, bounding from one hoof to the other: down as each lands, thrown up off it
    bob = cos(2 * a)
    ch.add('hips', (0.03 * sin(a), -0.08 + 0.05 * bob, 0.04))
    ch.add('hips_rot', (8.0 + 3.0 * bob, 6.0 * sin(a), 3.0 * sin(a)))
    ch.add('spine', (8.0 + 2.0 * bob, -4.0 * sin(a), 0))
    ch.add('chest', (10.0 + 3.0 * bob, -8.0 * sin(a), 2.0 * sin(a + 0.8)))
    ch.add('neck', (-14.0 - 3.0 * bob, 3.0 * sin(a), 0))
    ch.add('head', (-10.0 - 2.0 * bob, 3.0 * sin(a), -2.0 * sin(a + 0.8)))
    ch.add('jaw', (10 + 7 * sin(2 * a + 1.2), 0, 0))  # it runs open-mouthed
    ch.add('earL', (24 + 6 * bob, 0, 0))
    ch.add('earR', (20 + 8 * bob, 0, 0))  # ears laid back
    ch['elbowL'] = (0.9, 0.1, -0.4)  # the elbows carried out, so the arms swing outside the thighs (selfhit.py)
    ch['elbowR'] = (-0.9, 0.1, -0.4)


walk = gait('walk', 54, 0.9, 0.64, 0.1, 0.15, _walk_life)
run = gait('run', 32, 2.1, 0.36, 0.16, 0.26, _run_life, hoof_z=0.06, held=(0.12, 0.08, 0.07))


def turn(sk, mod):
    """A shuffle round on the spot, to its left: a cycle turns it 0.7 rad; the game runs it backward for a turn to the right."""
    frames, stride, duty = 44, 0.7, 0.66
    c = Clip('turn', frames, loop=True, stride=stride, base=base(sk, mod))
    half = stride * duty / 2
    phases = {'L': 0.0, 'R': 0.5}

    def limbs(f, ch):
        u = f / frames
        for side in 'LR':
            ang, dy, s = step(u - phases[side], duty, half, 0.06)
            p = HOOF * SIDE[side]
            q = np.array([p[0] * cos(ang) + p[2] * sin(ang), dy, -p[0] * sin(ang) + p[2] * cos(ang)])  # the ground turns under it as it turns
            ch['foot' + side] = q + FETLOCK_UP * SIDE[side] + [0, 0.03 * sin(pi * s), 0]
            ch['foot' + side + '_rot'] = (26 * sin(pi * s), np.degrees(ang), 0)
            ch['hand' + side] = HANG * SIDE[side] + [0.0, 0.0, 0.04 * sin(tau * (u - phases[side]))]  # the hanging arms carried round with it
        a = tau * u
        ch.add('hips', (0.015 * sin(a), -0.02 + 0.008 * cos(2 * a), 0.0))
        ch.add('chest', (2.0, 0, 2.5 * sin(a + 1.2)))
        ch.add('neck', (0, 9.0, 0))
        ch.add('head', (0, 12.0, 3.0))  # it looks where it turns
    c.layer(limbs)
    for side in 'LR':
        c.mark(**{'hoof' + side: int(round(phases[side] * frames)) % frames})
    return c


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back, the limbs kept where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=base(sk, mod))
        zero = {k: tuple(0.0 for _ in v) for k, v in at_peak.items()}
        c.key(0, **zero)
        c.key(peak, ease='out', **at_peak)
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: tuple(-0.22 * x for x in v) for k, v in at_peak.items()})
        c.key(frames, ease='smooth', **zero)
        return c
    return make


hurt_front = _flinch('hurt_front', 24, 4, hips=(0.0, 0.01, -0.05), chest=(-9, 0, 2), neck=(-8, 0, 0), head=(-17, 5, 4), jaw=(15, 0, 0), earL=(22, 0, 0), earR=(18, 0, 0))
hurt_back = _flinch('hurt_back', 26, 5, hips=(0.0, -0.03, 0.06), spine=(6, 0, 0), chest=(10, 0, -2), neck=(-3, 0, 0), head=(9, -4, 0), jaw=(4, 0, 0), earL=(-8, 0, 0), earR=(-10, 0, 0))
hurt_left = _flinch('hurt_left', 24, 4, hips=(-0.035, -0.03, 0.0), hips_rot=(0, -4, -5), chest=(3, -9, -8), neck=(-8, -8, -4), head=(-1, -13, -8), jaw=(5, 0, 0), earL=(16, 0, 0))
hurt_right = _flinch('hurt_right', 22, 5, hips=(0.03, -0.035, 0.0), hips_rot=(0, 5, 6), chest=(4, 11, 7), neck=(0, 6, 5), head=(-3, 16, 6), jaw=(14, 0, 0), earR=(20, 0, 0))


def stagger(sk, mod):
    """Reeling: it rears back, the right arm flung up, the jaw thrown open, and slumps again."""
    f = GAME['moves']['stagger']['frames']
    b = base(sk, mod)
    c = Clip('stagger', f, base=b)
    hand = b['handR']
    c.key(0, hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handR=hand, handR_rot=HANG_ROT, curlR=HANG_CURL, earL=(0, 0, 0), earR=(0, 0, 0))
    c.key(6, ease='out', hips=(0.03, 0.02, -0.13), hips_rot=(-6, 4, -4), spine=(-9, 0, 0), chest=(-16, 8, -5), neck=(-10, 0, 0), head=(-22, 9, 6), jaw=(26, 0, 0),
          handR=hand + [0.02, 0.34, -0.12], handR_rot=hang(-15, 0, -20), curlR=(34,), earL=(26, 0, 0), earR=(22, 0, 0))
    c.key(13, ease='smooth', hips=(0.04, 0.0, -0.15), hips_rot=(-7, 6, -6), spine=(-10, 0, 0), chest=(-17, 11, -7), neck=(-8, 4, 0), head=(-14, 16, 9), jaw=(20, 0, 0),
          handR=hand + [0.06, 0.4, -0.2], handR_rot=hang(-5, 0, -28), curlR=(40,), earL=(20, 0, 0), earR=(24, 0, 0))
    c.key(24, ease='smooth', hips=(0.01, -0.03, -0.03), hips_rot=(2, 1, -1), spine=(3, 0, 0), chest=(5, 2, -1), neck=(2, 0, 0), head=(6, 3, 2), jaw=(8, 0, 0),
          handR=hand + [0.0, 0.02, 0.0], handR_rot=hang(4), curlR=(24,), earL=(4, 0, 0), earR=(6, 0, 0))
    c.key(f, ease='smooth', hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handR=hand, handR_rot=HANG_ROT, curlR=HANG_CURL, earL=(0, 0, 0), earR=(0, 0, 0))
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    """It is struck up and back, its arms flung up; it pitches forward onto its hands, they go from under it, right then left, and it comes
    down on its chest and lies, the head turned, the jaw open."""
    f = GAME['moves']['death']['frames']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    gl, gr = ground(sk, mod)['handL'], ground(sk, mod)['handR']  # (from its fall on: where it puts its hands down)
    c = Clip('death', f, base=b)
    zero = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=hl, handR=hr, handL_rot=HANG_ROT, handR_rot=HANG_ROT,
                curlL=HANG_CURL, curlR=HANG_CURL, elbowL=(0.6, 0.1, -0.8), elbowR=(-0.6, 0.1, -0.8), kneeL=(0.35, 0.1, 1.0), kneeR=(-0.35, 0.1, 1.0), earL=(0, 0, 0), earR=(0, 0, 0))
    c.key(0, **zero)
    c.key(6, ease='out', hips=(0.0, 0.03, -0.07), hips_rot=(-5, 0, 0), spine=(-6, 0, 0), chest=(-13, -3, 3), neck=(-8, 0, 0), head=(-24, -6, 5), jaw=(24, 0, 0),
          handL=hl + [0.04, 0.2, 0.02], handR=hr + [-0.04, 0.3, -0.04], handL_rot=hang(-20), handR_rot=hang(-10), curlL=(18,), curlR=(30,), earL=(24, 0, 0), earR=(20, 0, 0))
    c.key(20, ease='in', hips=(-0.05, -0.18, 0.12), hips_rot=(6, -3, -7), spine=(14, 0, -4), chest=(15, -6, -9), neck=(-12, 0, 0), head=(0, -12, -6), jaw=(12, 0, 0),
          handL=gl + [0.1, 0.0, 0.07], handR=gr + [-0.22, 0.0, -0.05], handL_rot=(0, 0, 0), handR_rot=(0, 25, 0), curlL=(6,), curlR=(22,),
          elbowL=(0.7, 0.4, -0.6), elbowR=(-0.8, 0.5, -0.3), kneeL=(0.6, 0.1, 0.8), kneeR=(-0.6, 0.1, 0.8), earL=(6, 0, 0), earR=(10, 0, 0))
    c.key(32, ease='in', hips=(-0.04, -0.48, 0.32), hips_rot=(4, -4, -9), spine=(26, 0, -6), chest=(22, -8, -12), neck=(-30, -6, 0), head=(4, -16, -14), jaw=(24, 0, 0),
          handL=gl + [0.22, -0.17, 0.17], handR=gr + [-0.3, -0.17, -0.05], handL_rot=(0, -20, 0), handR_rot=(0, 40, 0), curlL=(10,), curlR=(14,),
          elbowL=(0.8, 0.7, -0.4), elbowR=(-0.9, 0.7, -0.1), kneeL=(1.0, 0.25, 0.3), kneeR=(-1.0, 0.25, 0.3), earL=(0, 0, 0), earR=(0, 0, 0))
    c.key(38, ease='out', hips=(-0.04, -0.445, 0.32), hips_rot=(3, -4, -11), spine=(24, 0, -7), chest=(20, -8, -13), neck=(-30, -8, 0), head=(2, -20, -16), jaw=(18, 0, 0),
          handL=gl + [0.24, -0.17, 0.17], handR=gr + [-0.32, -0.17, -0.07], handL_rot=(0, -22, 0), handR_rot=(0, 42, 0), curlL=(12,), curlR=(10,),
          elbowL=(0.8, 0.7, -0.4), elbowR=(-0.9, 0.7, -0.1), kneeL=(1.0, 0.25, 0.3), kneeR=(-1.0, 0.25, 0.3))
    lying = dict(hips=(-0.05, -0.485, 0.32), hips_rot=(3, -5, -17), spine=(27, 0, -8), chest=(22, -9, -15), neck=(-35, -10, 0), head=(2, -23, -18), jaw=(24, 0, 0),
                 handL=gl + [0.25, -0.17, 0.17], handR=gr + [-0.33, -0.17, -0.08], handL_rot=(0, -22, 0), handR_rot=(0, 42, 0), curlL=(8,), curlR=(8,),
                 elbowL=(0.8, 0.7, -0.4), elbowR=(-0.9, 0.7, -0.1), kneeL=(1.0, 0.25, 0.3), kneeR=(-1.0, 0.25, 0.3), earL=(-6, 0, 0), earR=(-10, 0, 0))
    c.key(48, ease='smooth', **lying)
    c.key(56, ease='smooth', **{**lying, 'curlL': (30,), 'jaw': (20, 0, 0), 'handL_rot': (0, -22, 6)})  # a last clench of the left hand
    c.key(66, ease='smooth', **lying)
    c.key(f, ease='hold', **lying)
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, f)
    return c


def clips(sk, mod):
    import ghoul_blows  # (its blows are keyed there: they read this file's base and frame data)
    import ghoul_chain
    import ghoul_far
    blows = (ghoul_blows.ghoul_snap, ghoul_blows.ghoul_rake, ghoul_chain.ghoul_worry, ghoul_chain.ghoul_worry_2, ghoul_chain.ghoul_worry_3, ghoul_chain.ghoul_bound,
             ghoul_far.ghoul_bone, ghoul_far.ghoul_glibber)
    return [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, stagger, death, *blows)]
