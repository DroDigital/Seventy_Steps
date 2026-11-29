"""
The ghoul's clips (docs/CREATURE_MODELS.md §8): its own, keyed for its weight (a heavy thing on its knuckles, quick in the
head and jaw) and its temperament (a pack hunter: it listens, scents and never quite keeps still). Made for the game's frame
data (tools/creatures/export_data.mjs -> build/game.json): the bite is the move's 43 frames with its hit window on the frames
the simulation opens it.

Channels are jointed.py's; the carried pose is the rest pose with every hand and hoof on the ground.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['ghoul']

# where each limb meets the ground at rest, and where its driven joint is above that (the wrist over the palm, the fetlock over the hoof)
PALM = np.array([0.695, 0.0, 0.36])
WRIST_UP = np.array([-0.01, 0.27, -0.09])
HOOF = np.array([0.28, 0.0, -0.01])
FETLOCK_UP = np.array([0.0, 0.09, -0.12])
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
    return mod.limbs(sk).rest()


def idle(sk, mod):
    c = Clip('idle', 150, loop=True, base=base(sk, mod))
    # it listens to its left, lifts its muzzle to scent, looks the other way, settles
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0))
    c.key(38, head=(3, 15, 7), neck=(0, 6, 2), jaw=(3, 0, 0), ease='smooth')
    c.key(56, head=(4, 13, 9), neck=(0, 6, 2), jaw=(0, 0, 0), ease='smooth')
    c.key(84, head=(-13, 3, -2), neck=(-5, 0, 0), jaw=(9, 0, 0), ease='smooth')
    c.key(100, head=(-11, -2, -3), neck=(-4, -2, 0), jaw=(6, 0, 0), ease='smooth')
    c.key(128, head=(5, -11, -4), neck=(1, -4, -1), jaw=(0, 0, 0), ease='smooth')
    c.key(150, head=(0, 0, 0), neck=(0, 0, 0), jaw=(0, 0, 0), ease='smooth')
    # the claws knead the ground, one hand and then the other
    for start, side in ((16, 'L'), (92, 'R')):
        c.key(0, **{'curl' + side: (0,)})
        c.key(start, **{'curl' + side: (0,)}, ease='smooth')
        c.key(start + 9, **{'curl' + side: (16,)}, ease='smooth')
        c.key(start + 24, **{'curl' + side: (0,)}, ease='smooth')
        c.key(150, **{'curl' + side: (0,)}, ease='smooth')

    def life(f, ch):
        breath = sin(tau * 2 * f / 150)  # two breaths a loop: it pants
        sway = sin(tau * f / 150 + 0.6)  # its weight from one set of knuckles to the other
        ch.add('chest', (-1.8 * breath, 0, -2.2 * sway))
        ch.add('spine', (0.9 * breath, 0, 1.0 * sway))
        ch.add('hips', (0.024 * sway, 0.006 * breath - 0.004, 0.0))
        ch.add('hips_rot', (0, 0, 1.6 * sway))
        ch.add('clavL', (0, 0, 2.0 * breath))
        ch.add('clavR', (0, 0, -1.6 * breath))
    c.layer(life)
    for a in ('palmL', 'palmR', 'hoofL', 'hoofR'):
        c.plant(a, 0, 150)
    return c


def gait(name, frames, stride, duty, phases, lifts, drop, life, loop=True):
    """A cycle of four limbs: `phases` when each lands, `lifts` how high each swings; `drop` lowers the shoulders so the arms can reach their stride."""
    def make(sk, mod):
        c = Clip(name, frames, loop=loop, stride=stride, base=base(sk, mod))
        half = stride * duty / 2

        def limbs(f, ch):
            u = f / frames
            for side in 'LR':
                dz, dy, s = step(u - phases['hand' + side], duty, half, lifts[0])
                palm = PALM * SIDE[side] + [0.0, dy, dz + drop.get('hand_z', 0.0)]
                palm[0] *= drop.get('hand_in', 1.0)
                ch['hand' + side] = palm + WRIST_UP * SIDE[side] + [0, 0.05 * sin(pi * s), 0]
                ch['hand' + side + '_rot'] = (38 * sin(pi * s) ** 0.8, 0, 0)  # the hand hangs from the wrist as it is carried
                ch['curl' + side] = (26 * sin(pi * s),)
                dz, dy, s = step(u - phases['hoof' + side], duty, half, lifts[1])
                hoof = HOOF * SIDE[side] + [0.0, dy, dz + drop.get('hoof_z', 0.0)]
                ch['foot' + side] = hoof + FETLOCK_UP + [0, 0.03 * sin(pi * s), 0]
                ch['foot' + side + '_rot'] = (34 * sin(pi * s) - 10 * sin(tau * min(s * 1.4, 1.0)) * (s > 0), 0, 0)
                ch['meta' + side] = (44 + 22 * sin(pi * s),)
            life(u, ch)
        c.layer(limbs)
        marks = {}
        for limb, anchor in (('handL', 'palmL'), ('handR', 'palmR'), ('hoofL', 'hoofL'), ('hoofR', 'hoofR')):
            start = phases[limb] * frames
            c.plant(anchor, int(np.ceil(start)) + 1, int(np.floor(start + duty * frames)) - 1)
            marks[anchor] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def _walk_life(u, ch):
    a = tau * u
    ch.add('hips', (0.02 * sin(a + 0.4), -0.05 + 0.012 * cos(2 * a), 0.0))
    ch.add('hips_rot', (4.0, 4.5 * sin(a), 3.0 * sin(a + 0.5)))
    ch.add('spine', (5.0, -3.0 * sin(a), -1.5 * sin(a + 0.5)))
    ch.add('chest', (6.0 + 1.5 * cos(2 * a + 0.5), -4.0 * sin(a + pi / 2), -4.0 * sin(a + 1.9)))  # the shoulders roll onto the arm that bears
    ch.add('neck', (-6.0, 2.0 * sin(a + pi / 2), 2.0 * sin(a + 1.9)))
    ch.add('head', (-3.0 + 2.5 * cos(2 * a), 3.0 * sin(a + pi / 2), 2.5 * sin(a + 1.9)))  # the head kept level, nodding a little, the muzzle searching
    ch.add('jaw', (4 + 2 * cos(2 * a + 1.0), 0, 0))


def _run_life(u, ch):
    a = tau * u
    # hands land (u about 0.05), the back folds as the hind legs come under (0.5), then it throws itself out again
    fold = sin(a + 0.35)
    ch.add('hips', (0.0, -0.07 + 0.055 * sin(a + 2.3), 0.03 * cos(a)))
    ch.add('hips_rot', (-7.0 * fold, 0, 2.0 * sin(a)))
    ch.add('spine', (7.0 + 8.0 * fold, 0, 0))
    ch.add('chest', (8.0 + 9.0 * fold, 0, 3.0 * sin(a + 0.8)))
    ch.add('neck', (-10.0 - 9.0 * fold, 0, 0))
    ch.add('head', (-8.0 - 7.0 * fold, 0, -3.0 * sin(a + 0.8)))
    ch.add('jaw', (10 + 7 * sin(a + 1.2), 0, 0))  # it runs open-mouthed
    ch.add('earL', (24 + 6 * fold, 0, 0))
    ch.add('earR', (20 + 8 * fold, 0, 0))  # ears laid back
    ch['kneeL'] = (0.85, 0.1, 1.0)  # the knees come up outside the ribs as it gathers, not through them
    ch['kneeR'] = (-0.85, 0.1, 1.0)


walk = gait('walk', 54, 0.9, 0.68, {'hoofL': 0.0, 'handL': 0.25, 'hoofR': 0.5, 'handR': 0.75}, (0.1, 0.075), {'hand_in': 0.9}, _walk_life)
run = gait('run', 32, 2.1, 0.34, {'handL': 0.0, 'handR': 0.09, 'hoofR': 0.48, 'hoofL': 0.6}, (0.16, 0.14), {'hand_in': 0.86, 'hoof_z': 0.1, 'hand_z': 0.05}, _run_life)


def turn(sk, mod):
    """A shuffle round on the spot, to its left: a cycle turns it 0.7 rad; the game runs it backward for a turn to the right."""
    frames, stride, duty = 44, 0.7, 0.66
    c = Clip('turn', frames, loop=True, stride=stride, base=base(sk, mod))
    half = stride * duty / 2
    phases = {'handL': 0.0, 'hoofR': 0.08, 'handR': 0.5, 'hoofL': 0.58}

    def limbs(f, ch):
        u = f / frames
        for side in 'LR':
            for limb, rest, up, lift in (('hand', PALM, WRIST_UP, 0.07), ('hoof', HOOF, FETLOCK_UP, 0.05)):
                ang, dy, s = step(u - phases[limb + side], duty, half, lift)
                p = rest * SIDE[side]
                q = np.array([p[0] * cos(ang) + p[2] * sin(ang), dy, -p[0] * sin(ang) + p[2] * cos(ang)])  # the ground turns under it as it turns
                key = 'hand' + side if limb == 'hand' else 'foot' + side
                ch[key] = q + up * SIDE[side] + [0, 0.03 * sin(pi * s), 0]
                ch[key + '_rot'] = (26 * sin(pi * s), np.degrees(ang), 0)
            ch['curl' + side] = (0,)
        a = tau * u
        ch.add('hips', (0.015 * sin(a), -0.02 + 0.008 * cos(2 * a), 0.0))
        ch.add('chest', (2.0, 0, 2.5 * sin(a + 1.2)))
        ch.add('neck', (0, 9.0, 0))
        ch.add('head', (0, 12.0, 3.0))  # it looks where it turns
    c.layer(limbs)
    for limb, anchor in (('handL', 'palmL'), ('handR', 'palmR'), ('hoofL', 'hoofL'), ('hoofR', 'hoofR')):
        c.mark(**{anchor: int(round(phases[limb] * frames)) % frames})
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
hurt_back = _flinch('hurt_back', 26, 5, hips=(0.0, -0.03, 0.06), spine=(6, 0, 0), chest=(10, 0, -2), neck=(4, 0, 0), head=(13, -4, 0), jaw=(9, 0, 0), earL=(-8, 0, 0), earR=(-10, 0, 0))
hurt_left = _flinch('hurt_left', 24, 4, hips=(-0.035, -0.03, 0.0), hips_rot=(0, -4, -5), chest=(3, -9, -8), neck=(0, -8, -4), head=(4, -14, -8), jaw=(12, 0, 0), earL=(16, 0, 0))
hurt_right = _flinch('hurt_right', 22, 5, hips=(0.03, -0.035, 0.0), hips_rot=(0, 5, 6), chest=(4, 11, 7), neck=(0, 6, 5), head=(-3, 16, 6), jaw=(14, 0, 0), earR=(20, 0, 0))


def stagger(sk, mod):
    """Reeling: it rears back off its right hand, the jaw thrown open, and comes down again."""
    f = GAME['moves']['stagger']['frames']
    b = base(sk, mod)
    c = Clip('stagger', f, base=b)
    hand = b['handR']
    c.key(0, hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handR=hand, handR_rot=(0, 0, 0), curlR=(0,), earL=(0, 0, 0), earR=(0, 0, 0))
    c.key(6, ease='out', hips=(0.03, 0.02, -0.13), hips_rot=(-6, 4, -4), spine=(-9, 0, 0), chest=(-16, 8, -5), neck=(-10, 0, 0), head=(-22, 9, 6), jaw=(26, 0, 0),
          handR=hand + [0.02, 0.34, -0.12], handR_rot=(30, 0, -20), curlR=(34,), earL=(26, 0, 0), earR=(22, 0, 0))
    c.key(13, ease='smooth', hips=(0.04, 0.0, -0.15), hips_rot=(-7, 6, -6), spine=(-10, 0, 0), chest=(-17, 11, -7), neck=(-8, 4, 0), head=(-14, 16, 9), jaw=(20, 0, 0),
          handR=hand + [0.06, 0.4, -0.2], handR_rot=(44, 0, -28), curlR=(40,), earL=(20, 0, 0), earR=(24, 0, 0))
    c.key(24, ease='smooth', hips=(0.01, -0.03, -0.03), hips_rot=(2, 1, -1), spine=(3, 0, 0), chest=(5, 2, -1), neck=(2, 0, 0), head=(6, 3, 2), jaw=(8, 0, 0),
          handR=hand + [0.0, 0.02, 0.0], handR_rot=(6, 0, 0), curlR=(8,), earL=(4, 0, 0), earR=(6, 0, 0))
    c.key(f, ease='smooth', hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handR=hand, handR_rot=(0, 0, 0), curlR=(0,), earL=(0, 0, 0), earR=(0, 0, 0))
    for a in ('palmL', 'hoofL', 'hoofR'):
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    """It is struck up and back, its arms go from under it, right then left, and it comes down on its chest and lies, the head turned, the jaw open."""
    f = GAME['moves']['death']['frames']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    c = Clip('death', f, base=b)
    zero = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=hl, handR=hr, handL_rot=(0, 0, 0), handR_rot=(0, 0, 0),
                curlL=(0,), curlR=(0,), elbowL=(0.6, 0.1, -0.8), elbowR=(-0.6, 0.1, -0.8), kneeL=(0.35, 0.1, 1.0), kneeR=(-0.35, 0.1, 1.0), earL=(0, 0, 0), earR=(0, 0, 0))
    c.key(0, **zero)
    c.key(6, ease='out', hips=(0.0, 0.03, -0.07), hips_rot=(-5, 0, 0), spine=(-6, 0, 0), chest=(-13, -3, 3), neck=(-8, 0, 0), head=(-24, -6, 5), jaw=(24, 0, 0),
          handL=hl + [0, 0.05, 0], handR=hr + [0, 0.12, -0.04], handL_rot=(8, 0, 0), handR_rot=(20, 0, 0), curlL=(18,), curlR=(30,), earL=(24, 0, 0), earR=(20, 0, 0))
    c.key(20, ease='in', hips=(-0.05, -0.2, 0.05), hips_rot=(6, -3, -7), spine=(14, 0, -4), chest=(15, -6, -9), neck=(4, 0, 0), head=(2, -12, -6), jaw=(18, 0, 0),
          handL=hl + [0.1, 0.0, 0.02], handR=hr + [-0.22, 0.0, -0.1], handL_rot=(0, 0, 0), handR_rot=(0, 25, 0), curlL=(6,), curlR=(22,),
          elbowL=(0.7, 0.4, -0.6), elbowR=(-0.8, 0.5, -0.3), kneeL=(0.6, 0.1, 0.8), kneeR=(-0.6, 0.1, 0.8), earL=(6, 0, 0), earR=(10, 0, 0))
    c.key(32, ease='in', hips=(-0.04, -0.56, 0.12), hips_rot=(4, -4, -9), spine=(26, 0, -6), chest=(22, -8, -12), neck=(10, -6, 0), head=(26, -24, -14), jaw=(27, 0, 0),
          handL=hl + [0.22, -0.17, 0.02], handR=hr + [-0.3, -0.17, -0.2], handL_rot=(0, -20, 0), handR_rot=(0, 40, 0), curlL=(10,), curlR=(14,),
          elbowL=(0.8, 0.7, -0.4), elbowR=(-0.9, 0.7, -0.1), kneeL=(1.0, 0.25, 0.3), kneeR=(-1.0, 0.25, 0.3), earL=(0, 0, 0), earR=(0, 0, 0))
    c.key(38, ease='out', hips=(-0.04, -0.525, 0.12), hips_rot=(3, -4, -11), spine=(24, 0, -7), chest=(20, -8, -13), neck=(8, -8, 0), head=(20, -28, -16), jaw=(22, 0, 0),
          handL=hl + [0.24, -0.17, 0.02], handR=hr + [-0.32, -0.17, -0.22], handL_rot=(0, -22, 0), handR_rot=(0, 42, 0), curlL=(12,), curlR=(10,),
          elbowL=(0.8, 0.7, -0.4), elbowR=(-0.9, 0.7, -0.1), kneeL=(1.0, 0.25, 0.3), kneeR=(-1.0, 0.25, 0.3))
    lying = dict(hips=(-0.05, -0.565, 0.12), hips_rot=(3, -5, -17), spine=(27, 0, -8), chest=(22, -9, -15), neck=(10, -10, 0), head=(27, -33, -18), jaw=(28, 0, 0),
                 handL=hl + [0.25, -0.17, 0.02], handR=hr + [-0.33, -0.17, -0.23], handL_rot=(0, -22, 0), handR_rot=(0, 42, 0), curlL=(8,), curlR=(8,),
                 elbowL=(0.8, 0.7, -0.4), elbowR=(-0.9, 0.7, -0.1), kneeL=(1.0, 0.25, 0.3), kneeR=(-1.0, 0.25, 0.3), earL=(-6, 0, 0), earR=(-10, 0, 0))
    c.key(48, ease='smooth', **lying)
    c.key(56, ease='smooth', **{**lying, 'curlL': (30,), 'jaw': (24, 0, 0), 'handL_rot': (0, -22, 6)})  # a last clench of the left hand
    c.key(66, ease='smooth', **lying)
    c.key(f, ease='hold', **lying)
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, f)
    return c


def bite(sk, mod):
    """The bite as the game has it today (43 frames, the jaws on its hit sphere through frames 18 to 23, the body carried 0.6 m forward over 12 to 23):
    it rears and gapes, hops in off its hands, snaps and worries, and settles back."""
    m = GAME['moves']['bite']
    f, (h0, h1) = m['frames'], m['hit']['window']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    c = Clip('bite', f, base=b)
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=hl, handR=hr, handL_rot=(0, 0, 0), handR_rot=(0, 0, 0),
                curlL=(0,), curlR=(0,), earL=(0, 0, 0), earR=(0, 0, 0))
    c.key(0, **rest)
    # anticipation: back onto its haunches, the head up and aside, the jaws opening: the side it shows is the side it will snap from
    c.key(7, ease='out', hips=(0.02, -0.05, -0.09), hips_rot=(-7, 0, 0), spine=(-6, 0, 0), chest=(-8, 6, 3), neck=(-10, 5, 0), head=(-16, 12, 8), jaw=(22, 0, 0),
          handL=hl + [0, 0.02, 0.0], handR=hr, curlL=(14,), curlR=(14,), earL=(20, 0, 0), earR=(16, 0, 0))
    c.key(12, ease='smooth', hips=(0.02, -0.07, -0.11), hips_rot=(-9, 0, 0), spine=(-7, 0, 0), chest=(-9, 7, 3), neck=(-11, 6, 0), head=(-20, 13, 9), jaw=(33, 0, 0),
          handL=hl + [0, 0.03, 0.0], handR=hr, curlL=(20,), curlR=(20,), earL=(26, 0, 0), earR=(22, 0, 0))
    # the strike: thrown forward off the hands (they leave the ground while the body is carried), the neck out, the jaws level with their mark
    c.key(h0 - 2, ease='in', hips=(0.0, -0.05, 0.12), hips_rot=(2, 0, 0), spine=(3, 0, 0), chest=(2, -2, 0), neck=(-6, -2, 0), head=(-12, -3, 0), jaw=(36, 0, 0),
          handL=hl + [0, 0.1, 0.1], handR=hr + [0, 0.12, 0.12], handL_rot=(28, 0, 0), handR_rot=(32, 0, 0), curlL=(24,), curlR=(24,), earL=(30, 0, 0), earR=(28, 0, 0))
    c.key(h0, ease='linear', hips=(0.0, -0.08, 0.25), hips_rot=(3, 0, 0), spine=(4, 0, 0), chest=(3, -5, -2), neck=(-5, -5, 0), head=(-9, -8, -4), jaw=(30, 0, 0),
          handL=hl + [0, 0.07, 0.18], handR=hr + [0, 0.08, 0.2], handL_rot=(20, 0, 0), handR_rot=(22, 0, 0), curlL=(16,), curlR=(16,), earL=(30, 0, 0), earR=(28, 0, 0))
    c.key(h0 + 2, ease='linear', hips=(0.0, -0.09, 0.29), hips_rot=(4, 0, 0), spine=(4, 0, 0), chest=(4, -6, -2), neck=(-4, -6, 0), head=(-7, -10, -5), jaw=(-1, 0, 0),
          handL=hl + [0, 0.03, 0.21], handR=hr + [0, 0.04, 0.23], handL_rot=(8, 0, 0), handR_rot=(10, 0, 0), curlL=(6,), curlR=(6,), earL=(28, 0, 0), earR=(26, 0, 0))
    # the jaws shut: it worries what it has, a shake of the head
    c.key(h1, ease='linear', hips=(0.0, -0.09, 0.28), hips_rot=(4, 0, 0), spine=(4, 0, 0), chest=(4, 3, 2), neck=(-4, 5, 0), head=(-6, 10, 6), jaw=(-1, 0, 0),
          handL=hl + [0, 0.0, 0.22], handR=hr + [0, 0.0, 0.24], handL_rot=(0, 0, 0), handR_rot=(0, 0, 0), curlL=(0,), curlR=(0,), earL=(22, 0, 0), earR=(22, 0, 0))
    c.key(h1 + 5, ease='smooth', hips=(0.0, -0.06, 0.2), hips_rot=(3, 0, 0), spine=(3, 0, 0), chest=(3, -4, -2), neck=(-2, -4, 0), head=(-2, -8, -5), jaw=(5, 0, 0),
          handL=hl + [0, 0.0, 0.22], handR=hr + [0, 0.0, 0.24], handL_rot=(0, 0, 0), handR_rot=(0, 0, 0), earL=(12, 0, 0), earR=(10, 0, 0))
    # recovery: it draws back, one hand and then the other set back under it, licking its jaws
    c.key(h1 + 9, ease='smooth', hips=(0.0, -0.04, 0.12), hips_rot=(2, 0, 0), spine=(2, 0, 0), chest=(2, 0, 0), neck=(-1, 0, 0), head=(-3, 0, 0), jaw=(8, 0, 0),
          handL=hl + [0, 0.07, 0.1], handR=hr + [0, 0.0, 0.24], handL_rot=(16, 0, 0), handR_rot=(0, 0, 0), earL=(8, 0, 0), earR=(6, 0, 0))
    c.key(h1 + 13, ease='smooth', hips=(0.0, -0.02, 0.06), hips_rot=(1, 0, 0), spine=(1, 0, 0), chest=(1, 1, 0), neck=(0, 2, 0), head=(-3, 4, 2), jaw=(10, 0, 0),
          handL=hl, handR=hr + [0, 0.07, 0.12], handL_rot=(0, 0, 0), handR_rot=(16, 0, 0), earL=(4, 0, 0), earR=(3, 0, 0))
    c.key(h1 + 17, ease='smooth', hips=(0.0, -0.01, 0.02), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 1, 0), neck=(0, 1, 0), head=(-1, 2, 1), jaw=(6, 0, 0),
          handL=hl, handR=hr, handL_rot=(0, 0, 0), handR_rot=(0, 0, 0), earL=(2, 0, 0), earR=(1, 0, 0))
    c.key(f, ease='smooth', **rest)

    def hop(fr, ch):  # the hooves leave the ground too while the body is carried: nothing slides
        lo, hi = m['motion']['window']
        if lo < fr < hi:
            up = sin(pi * (fr - lo) / (hi - lo))
            for side in 'LR':
                ch.add('foot' + side, (0, 0.07 * up, 0.05 * up))
                ch.add('foot' + side + '_rot', (22 * up, 0, 0))
                ch.add('meta' + side, (12 * up,))
    c.layer(hop)
    c.mark(hit0=h0, hit1=h1, cry=3)
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, 11)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, stagger, death, bite)]
