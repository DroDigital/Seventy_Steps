"""
Brown Jenkin's carried clips (docs/CREATURE_MODELS.md §8; its sheet docs/creature_models/brown_jenkin.md). It has "the shape of a rat"
("The Dreams in the Witch House"): its idle and its gaits are the swarm's rat's (rat_swarm_clips.py) at its size, for a thing that
"scuttled", "darting", and would "pop out of the rat-hole in the corner and patter toward him": it sniffs low and high, sits up on its
haunches and rubs its bearded face with its tiny hands, drops and sniffs again, its mouth working on its "loathsome titter"; it runs in a
half-bound. Its stagger is the rat's; its death is the tale's kick ("With one savage kick he sent the morbidity over the edge of the
gulf"): flung back over and over, it lands on its back, scrabbles, and is still (the fall over the brink is the death's move,
data/bossDeathsWaking.ts). Its blows are in brown_jenkin_blows.py. Channels are jointed.py's; the carried pose is the rest pose.
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

import numpy as np

from keykit import Clip
from rat_swarm_clips import step

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['brown_jenkin']

S = 1.1  # (brown_jenkin.S: the swarm's rat at Jenkin's size)
SIDE = {'L': np.array([1.0, 1, 1]), 'R': np.array([-1.0, 1, 1])}
WRIST = np.array([0.034, 0.012, 0.100]) * S  # each wrist and ankle at rest: where its channel holds it
ANKLE = np.array([0.044, 0.016, -0.094]) * S
HIPS = np.array([0.0, 0.085, -0.075]) * S
TAILS = ('tail1', 'tail2', 'tail3', 'tail4', 'tail5')


def lifted(p, hips=(0.0, 0.0, 0.0), pitch=0.0):
    """Where a point carried by the trunk goes when the hips rise or sink by `pitch` degrees (negative: the fore end up) and shift by `hips`."""
    a = np.radians(pitch)
    r = np.asarray(p, float) - HIPS
    return HIPS + np.asarray(hips) + [r[0], r[1] * np.cos(a) - r[2] * np.sin(a), r[1] * np.sin(a) + r[2] * np.cos(a)]


def base(sk, mod):
    return mod.limbs(sk).rest()


def zero(b):
    """Every channel a clip keys, at rest."""
    return dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=b['handL'], handR=b['handR'],
                footL=b['footL'], footR=b['footR'], handL_rot=(0, 0, 0), handR_rot=(0, 0, 0), footL_rot=(0, 0, 0), footR_rot=(0, 0, 0), earL=(0, 0, 0), earR=(0, 0, 0),
                tail1=(0, 0, 0), tail2=(0, 0, 0))


def tail_wave(ch, phase, amount, lift=0.0):
    for i, name in enumerate(TAILS):
        ch.add(name, (lift * (1 if i < 2 else 0.4), amount * (0.4 + 0.3 * i) * sin(phase - 0.9 * i), 0))


def idle(sk, mod):
    """It sniffs low and high; sits up on its haunches and rubs its face with both tiny hands; throws the face up and titters, the
    shoulders shaking; drops and sniffs again."""
    b = base(sk, mod)
    n = 180
    c = Clip('idle', n, loop=True, base=b)
    hl, hr = b['handL'], b['handR']
    rest = dict(tail1=(0, 0, 0), tail2=(0, 0, 0), hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), handL=hl, handR=hr,
                handL_rot=(0, 0, 0), handR_rot=(0, 0, 0))
    c.key(0, **rest)
    c.key(24, **rest, ease='smooth')
    sit = dict(tail1=(50, 0, 0), tail2=(6, 0, 0), hips=(0, -0.03, -0.04), hips_rot=(-50, 0, 0), spine=(-8, 0, 0), chest=(-6, 0, 0), neck=(10, 0, 0), head=(14, 0, 0))
    up = lifted(hl, sit['hips'], -60) - hl + [0.0, 0.02, -0.006]  # sat up straighter than a rat sits, the hands drawn in before its chest
    c.key(46, **sit, handL=hl + up + [-0.013, 0, 0], handR=hr + up + [0.013, 0, 0], handL_rot=(-40, -20, 0), handR_rot=(-40, 20, 0), ease='smooth')
    for k, f in enumerate(range(54, 94, 10)):  # the hands rubbed down the beard, one and then the other
        a, bb = (0.01, -0.002) if k % 2 == 0 else (-0.002, 0.01)
        c.key(f, **{**sit, 'head': (20 + 4 * (k % 2), 6 * (1 if k % 2 else -1), 0)}, handL=hl + up + [-0.013, a, 0.004], handR=hr + up + [0.013, bb, 0.004],
              handL_rot=(-44, -20, 0), handR_rot=(-44, 20, 0), ease='smooth')
    titter = dict(sit, neck=(-6, 0, 0), head=(-16, -10, 0), chest=(-10, 0, 0))  # the bearded face thrown up and turned, tittering ("a kind of loathsome titter")
    held = dict(handL=hl + up + [-0.016, -0.006, 0.0], handR=hr + up + [0.016, -0.006, 0.0], handL_rot=(-30, -20, 0), handR_rot=(-30, 20, 0))
    c.key(104, **titter, **held, ease='smooth')
    c.key(134, **dict(titter, head=(-14, 12, 0)), **held, ease='smooth')
    c.key(158, **rest, ease='smooth')
    c.key(n, **rest, ease='smooth')

    def life(f, ch):
        u = f / n
        low = 1 - min(1.0, max(0.0, (u - 0.12) / 0.08)) + min(1.0, max(0.0, (u - 0.8) / 0.08))
        ch.add('head', (7 * sin(tau * u * 3) * low, 9 * sin(tau * u * 2 + 0.5) * low, 0))
        ch.add('neck', (5 * sin(tau * u * 3 + 1.0) * low, 0, 0))
        tit = min(1.0, max(0.0, (f - 98) / 6), max(0.0, (140 - f) / 6))
        ch.add('jaw', (3 + 3 * max(0.0, sin(tau * f / 9.0)) * (1 - low) + 9 * max(0.0, sin(tau * f / 5.0)) * tit, 0, 0))  # tittering, sat up
        ch.add('chest', (2.5 * sin(tau * f / 5.0) * tit, 0, 0))  # its shoulders shaking with it
        breath = sin(tau * f / 22.5)
        ch.add('chest', (-1.2 * breath, 0, 0))
        tail_wave(ch, tau * u * 2, 7)
    c.layer(life)
    for a in ('footL', 'footR'):
        c.plant(a, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, life, fold=(50, 45)):
    """Four feet through a cycle (the rat's): `phases` when each lands, `lifts` how high the fore and hind swing."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=base(sk, mod))
        half = stride * duty / 2

        def limbs(f, ch):
            u = f / frames
            legs(ch, u, phases, duty, half, lifts, fold)
            life(u, ch)
        c.layer(limbs)
        marks = {}
        for limb in ('handL', 'handR', 'footL', 'footR'):
            start = phases[limb] * frames
            a, b = int(np.ceil(start)) + 1, int(np.floor(start + duty * frames)) - 1
            if b > a:
                c.plant(limb, a, b)
            marks[limb] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def legs(ch, u, phases, duty, half, lifts, fold=(50, 45)):
    """Each foot at phase `u` of a cycle, planted for `duty` of it and swung forward the rest."""
    for side in 'LR':
        dz, dy, s = step(u - phases['hand' + side], duty, half, lifts[0])
        ch['hand' + side] = WRIST * SIDE[side] + [0.0, dy * 1.5, dz]
        ch['hand' + side + '_rot'] = (fold[0] * sin(pi * s), 0, 0)
        dz, dy, s = step(u - phases['foot' + side], duty, half, lifts[1])
        ch['foot' + side] = ANKLE * SIDE[side] + [0.0, dy * 1.5, dz]
        ch['foot' + side + '_rot'] = (fold[1] * sin(pi * s), 0, 0)


def _walk_life(u, ch):
    a = tau * u
    ch.add('hips', (0.003 * sin(a), 0.003 * cos2(a), 0.0))
    ch.add('hips_rot', (0, 4 * sin(a), 2 * sin(a + 0.5)))
    ch.add('chest', (0, -4 * sin(a), -2 * sin(a + 0.5)))
    ch.add('head', (4, 6 * sin(a + 0.6), 0))
    ch.add('jaw', (2, 0, 0))
    tail_wave(ch, a, 10)


def cos2(a):
    return sin(2 * a + pi / 2)


def run_life(u, ch):
    a = tau * u
    fold = sin(a - 0.6)  # the forefeet land and the back folds as the hind feet come up past them, then it throws itself out
    ch.add('hips', (0.0, -0.013 + 0.009 * sin(a + 1.9), 0.0))
    ch.add('hips_rot', (-7 * fold, 0, 0))
    ch.add('spine', (5 * fold, 0, 0))
    ch.add('chest', (4 * fold, 0, 0))
    ch.add('neck', (-6 * fold - 4, 0, 0))
    ch.add('head', (-4 * fold + 4, 0, 0))
    ch.add('jaw', (6, 0, 0))
    ch.add('earL', (26, 0, 0))
    ch.add('earR', (24, 0, 0))
    tail_wave(ch, a, 5, lift=12)


RUN = {'handL': 0.0, 'handR': 0.08, 'footL': 0.46, 'footR': 0.54}
walk = gait('walk', 18, 0.14, 0.6, {'handL': 0.0, 'footR': 0.03, 'handR': 0.5, 'footL': 0.53}, (0.018, 0.02), _walk_life)
run = gait('run', 20, 0.33, 0.2, RUN, (0.009, 0.011), run_life, fold=(24, 20))


def turn(sk, mod):
    """A patter round on the spot, to its left: a cycle turns it 1.1 rad; the game runs it backward for a turn to the right."""
    frames, stride, duty = 20, 1.1, 0.6
    c = Clip('turn', frames, loop=True, stride=stride, base=base(sk, mod))
    half = stride * duty / 2
    phases = {'handL': 0.0, 'footR': 0.06, 'handR': 0.5, 'footL': 0.56}

    def limbs(f, ch):
        u = f / frames
        for side in 'LR':
            for limb, rest, lift in (('hand', WRIST, 0.024), ('foot', ANKLE, 0.02)):
                ang, dy, s = step(u - phases[limb + side], duty, half, lift)
                p = rest * SIDE[side]
                q = np.array([p[0] * np.cos(ang) + p[2] * np.sin(ang), p[1] + dy, -p[0] * np.sin(ang) + p[2] * np.cos(ang)])
                ch[limb + side] = q + [0, 0.011 * sin(pi * s), 0]
                ch[limb + side + '_rot'] = (30 * sin(pi * s), np.degrees(ang), 0)
        a = tau * u
        ch.add('chest', (0, 0, 2 * sin(a)))
        ch.add('neck', (0, 10, 0))
        ch.add('head', (0, 14, 3))
        tail_wave(ch, a, 14)
        ch.add('tail1', (0, -10, 0))
    c.layer(limbs)
    for limb in ('handL', 'handR', 'footL', 'footR'):
        c.mark(**{limb: int(round(phases[limb] * frames)) % frames})
    return c


def _flinch(name, frames, peak, **at_peak):
    def make(sk, mod):
        c = Clip(name, frames, base=base(sk, mod))
        nil = {k: tuple(0.0 for _ in v) for k, v in at_peak.items()}
        c.key(0, **nil)
        c.key(peak, ease='out', **at_peak)
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: tuple(-0.22 * x for x in v) for k, v in at_peak.items()})
        c.key(frames, ease='smooth', **nil)
        return c
    return make


hurt_front = _flinch('hurt_front', 18, 3, hips=(0.0, 0.004, -0.013), chest=(-10, 0, 0), neck=(-12, 0, 0), head=(-18, 0, 4), jaw=(22, 0, 0), tail2=(14, 0, 0))
hurt_back = _flinch('hurt_back', 18, 3, hips=(0.0, 0.004, 0.008), hips_rot=(-8, 0, 0), spine=(6, 0, 0), chest=(5, 0, 0), head=(10, 0, 0), jaw=(10, 0, 0), tail1=(24, 0, 0), tail2=(16, 0, 0))
hurt_left = _flinch('hurt_left', 18, 3, hips=(-0.003, 0.0, 0.0), hips_rot=(0, -8, -4), chest=(0, -10, -6), neck=(0, -12, 0), head=(-6, -18, -8), jaw=(16, 0, 0), tail2=(0, 24, 0))
hurt_right = _flinch('hurt_right', 18, 3, hips=(0.003, 0.0, 0.0), hips_rot=(0, 8, 4), chest=(0, 10, 6), neck=(0, 12, 0), head=(-6, 18, 8), jaw=(16, 0, 0), tail2=(0, -24, 0))


def stagger(sk, mod):
    """Thrown: it skitters back on its haunches, the hands off the ground and the jaw wide, and drops again."""
    f = GAME['moves']['stagger']['frames']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    c = Clip('stagger', f, base=b)
    z = zero(b)
    c.key(0, **z)
    h = (0.004, 0.0, -0.028)
    rear = dict(z, hips=h, hips_rot=(-24, 8, -6), spine=(-8, 0, 0), chest=(-6, 6, 0), neck=(-8, 0, 0), head=(-14, 10, 8), jaw=(30, 0, 0),
                handL=lifted(hl, h, -38) + [0.006, 0.004, 0.006], handR=lifted(hr, h, -38) + [-0.006, 0.01, 0.004], handL_rot=(-30, 0, 0), handR_rot=(-36, 0, 0),
                tail1=(22, 12, 0), tail2=(8, 20, 0))
    c.key(5, ease='out', **rear)
    c.key(13, ease='smooth', **{**rear, 'hips_rot': (-26, 14, -4), 'head': (-10, 20, 6), 'jaw': (20, 0, 0)})
    c.key(24, ease='in', **{**z, 'hips': (0.0, -0.004, -0.013), 'head': (6, 4, 0), 'jaw': (6, 0, 0)})
    c.key(f, ease='smooth', **z)
    for a in ('footL', 'footR'):
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    """The kick: flung back and over, end over end, it comes down on its back, the four hands scrabbling at the air, whimpering; still."""
    f = GAME['moves']['death']['frames']
    b = base(sk, mod)
    c = Clip('death', f, base=b)
    z = zero(b)
    c.key(0, **z)
    kicked = dict(z, hips=(0.0, 0.03, -0.04), hips_rot=(-20, 0, 0), chest=(-10, 0, 0), head=(-20, 0, 0), jaw=(30, 0, 0))
    kicked.update({'hand' + s: lifted(WRIST * SIDE[s], kicked['hips'], -20) for s in 'LR'})  # (the fore hands thrown up off the floor with it)
    c.key(4, ease='out', **kicked)

    def rolled(roll, hips, legs_up=0.0):  # the trunk rolled over onto its side and its back, the four hands carried with it
        a = np.radians(roll)
        out = dict(z, hips=hips, hips_rot=(0, 0, roll), jaw=(30, 0, 0), tail1=(10, 0, 0))
        for s in 'LR':
            for k, p in (('hand', WRIST * SIDE[s]), ('foot', ANKLE * SIDE[s])):
                r = p - HIPS
                q = HIPS + np.asarray(hips) + [r[0] * np.cos(a) - r[1] * np.sin(a), r[0] * np.sin(a) + r[1] * np.cos(a), r[2]]
                out[k + s] = q + [0.0, legs_up, 0.0]
                out[k + s + '_rot'] = (0, 0, roll)
        return out
    c.key(10, ease='linear', **rolled(90, (0.0, 0.06, -0.12), 0.01))  # over sideways, flung back
    back = rolled(176, (0.0, -0.01, -0.24), 0.016)
    back.update(spine=(4, 0, 0), chest=(6, 0, 0), neck=(6, 0, 0), head=(10, 0, 0), jaw=(26, 0, 0))
    c.key(18, ease='in', **dict(back, hips=(0.0, 0.03, -0.22)))
    c.key(24, ease='out', **back)  # down on its back
    for i, at in enumerate((32, 38, 44, 52)):  # the hands scrabbling, weaker each time; the whimper
        k = 1 if i % 2 else -1
        d = 0.008 * (1 - i / 5)
        c.key(at, ease='smooth', **dict(back, handL=back['handL'] + [0.0, d, 0.008 * k], handR=back['handR'] + [0.0, d, -0.008 * k],
                                        footL=back['footL'] + [0.0, d, -0.008 * k], footR=back['footR'] + [0.0, d, 0.008 * k], jaw=(18 + 8 * k, 0, 0), head=(10, 6 * k, 0)))
    still = dict(back, jaw=(12, 0, 0), head=(14, -8, 0))
    c.key(62, ease='smooth', **still)
    c.key(f, ease='hold', **still)
    return c


def phase(sk, mod):
    """Its second phase's change, laid over whatever plays: it sits up on its haunches, the tiny hands drawn up before it, and titters,
    the bearded face thrown up ("a kind of loathsome titter"); and drops again."""
    b = base(sk, mod)
    c = Clip('phase', 72, base=b)
    hl, hr = b['handL'], b['handR']
    rest = dict(tail1=(0, 0, 0), hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0),
                handL=hl, handR=hr, handL_rot=(0, 0, 0), handR_rot=(0, 0, 0))
    sit = dict(tail1=(42, 0, 0), hips=(0, -0.026, -0.033), hips_rot=(-40, 0, 0), spine=(-8, 0, 0), chest=(-6, 0, 0), neck=(10, 0, 0), head=(4, 0, 0))
    up = lifted(hl, sit['hips'], -50) - hl + [0.0, 0.02, -0.004]
    held = dict(sit, handL=hl + up + [-0.014, 0, 0], handR=hr + up + [0.014, 0, 0], handL_rot=(-50, -20, 0), handR_rot=(-50, 20, 0))
    c.key(0, **rest)
    c.key(12, ease='smooth', **held, jaw=(6, 0, 0))
    c.key(52, ease='smooth', **held, jaw=(6, 0, 0))
    c.key(72, ease='smooth', **rest)

    def titter(f, ch):
        if 14 <= f <= 50:
            env = min(1.0, (f - 14) / 4, (50 - f) / 4)
            ch.add('jaw', (env * 14 * max(0.0, sin(tau * f / 7.0)), 0, 0))
            ch.add('head', (-env * (8 + 3 * sin(tau * f / 7.0)), 0, 0))
    c.layer(titter)
    return c


def clips(sk, mod):
    import brown_jenkin_blows as blows
    return [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, stagger, death, *blows.blows(), phase)]
