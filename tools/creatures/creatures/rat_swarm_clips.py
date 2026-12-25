"""
A rat's clips (docs/CREATURE_MODELS.md §8; the swarm's sheet, docs/creature_models/rat_swarm.md): one rat's own, keyed for a lean, quick
thing that never keeps still (it sniffs, whisks, washes its face, lashes its tail) and runs in a half-bound, the forefeet down together,
the back folding as the hind feet come up past them. Every member of the swarm plays them, each at its own phase and pace
(render/models/modelSwarm.ts). Made for the game's frame data (build/game.json): the swarm's one blow, `rats_devour`, its stagger and its
death are its moves' own frames.

Channels are jointed.py's; the carried pose is the rest pose, four feet on the ground.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['rat_swarm']

PAW = np.array([0.034, 0.0, 0.112])  # where each foot meets the ground at rest, and its driven joint above that
WRIST_UP = np.array([0.0, 0.012, -0.012])
FOOT = np.array([0.044, 0.0, -0.062])
ANKLE_UP = np.array([0.0, 0.016, -0.032])
SIDE = {'L': np.array([1.0, 1, 1]), 'R': np.array([-1.0, 1, 1])}
TAILS = ('tail1', 'tail2', 'tail3', 'tail4', 'tail5')


def smooth(lo, hi, x):
    t = min(1.0, max(0.0, (x - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A foot through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward: (along, up, how far through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)  # (a short stance carries its speed into the swing no faster than this: else the foot loops back before it comes forward)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.2, s


HIPS = np.array([0.0, 0.085, -0.075])


def lifted(p, hips=(0.0, 0.0, 0.0), pitch=0.0):
    """Where a point carried by the trunk goes when the hips rise or sink by `pitch` degrees (negative: the fore end up) and shift by `hips`."""
    a = np.radians(pitch)
    r = np.asarray(p, float) - HIPS
    return HIPS + np.asarray(hips) + [r[0], r[1] * cos(a) - r[2] * sin(a), r[1] * sin(a) + r[2] * cos(a)]


def base(sk, mod):
    return mod.limbs(sk).rest()


def tail_wave(ch, phase, amount, lift=0.0):
    """The tail's own life: a wave down it from the root, each bone a little later and further than the last."""
    for i, name in enumerate(TAILS):
        ch.add(name, (lift * (1 if i < 2 else 0.4), amount * (0.4 + 0.3 * i) * sin(phase - 0.9 * i), 0))


def idle(sk, mod):
    """It sniffs low and high, whisking; sits back on its haunches and washes its face with both forepaws; drops and sniffs again."""
    b = base(sk, mod)
    n = 180
    c = Clip('idle', n, loop=True, base=b)
    hl, hr = b['handL'], b['handR']
    rest = dict(tail1=(0, 0, 0), tail2=(0, 0, 0), hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), handL=hl, handR=hr, handL_rot=(0, 0, 0), handR_rot=(0, 0, 0))
    c.key(0, **rest)
    c.key(30, **rest, ease='smooth')
    sit = dict(tail1=(42, 0, 0), tail2=(4, 0, 0), hips=(0, -0.024, -0.03), hips_rot=(-38, 0, 0), spine=(-6, 0, 0), chest=(-4, 0, 0), neck=(18, 0, 0), head=(30, 0, 0))
    up = lifted(hl, sit['hips'], -48) - hl + [0.0, 0.02, -0.004]  # the forepaws carried up with the trunk and drawn in before its chest
    c.key(62, **sit, handL=hl + up + [-0.012, 0, 0], handR=hr + up + [0.012, 0, 0], handL_rot=(-40, -20, 0), handR_rot=(-40, 20, 0), ease='smooth')
    for k, f in enumerate(range(72, 122, 10)):  # the washing: the paws rubbed down over the snout's sides, one and then the other
        a, bb = (0.009, -0.002) if k % 2 == 0 else (-0.002, 0.009)
        c.key(f, **{**sit, 'head': (34 + 4 * (k % 2), 6 * (1 if k % 2 else -1), 0)}, handL=hl + up + [-0.012, a, 0.004], handR=hr + up + [0.012, bb, 0.004],
              handL_rot=(-44, -20, 0), handR_rot=(-44, 20, 0), ease='smooth')
    c.key(128, **sit, handL=hl + up + [-0.012, 0, 0], handR=hr + up + [0.012, 0, 0], handL_rot=(-40, -20, 0), handR_rot=(-40, 20, 0), ease='smooth')
    c.key(154, **rest, ease='smooth')
    c.key(n, **rest, ease='smooth')

    def life(f, ch):
        u = f / n
        whisk = sin(tau * f / 7.5)  # the nose never still
        low = 1 - smooth(0.12, 0.2, u) + smooth(0.8, 0.88, u)  # down on all fours: it sniffs about
        ch.add('head', (2.5 * whisk + 7 * sin(tau * u * 3) * low, 9 * sin(tau * u * 2 + 0.5) * low, 0))
        ch.add('neck', (5 * sin(tau * u * 3 + 1.0) * low, 0, 0))
        ch.add('jaw', (1.5 + 1.5 * whisk, 0, 0))
        breath = sin(tau * f / 22.5)
        ch.add('chest', (-1.2 * breath, 0, 0))
        ch.add('spine', (0.8 * breath, 0, 0))
        tail_wave(ch, tau * u * 2, 7)
    c.layer(life)
    for a in ('footL', 'footR'):
        c.plant(a, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, wide, life, fold=(50, 45)):
    """Four feet through a cycle: `phases` when each lands, `lifts` how high the fore and hind swing, `wide` how far out the hind feet run."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=base(sk, mod))
        half = stride * duty / 2

        def limbs(f, ch):
            u = f / frames
            for side in 'LR':
                dz, dy, s = step(u - phases['hand' + side], duty, half, lifts[0])
                ch['hand' + side] = PAW * SIDE[side] + WRIST_UP + [0.0, dy * 1.5, dz]
                ch['hand' + side + '_rot'] = (fold[0] * sin(pi * s), 0, 0)  # the paw folds under as it is carried
                dz, dy, s = step(u - phases['foot' + side], duty, half, lifts[1])
                foot = FOOT * SIDE[side] * [wide, 1, 1]
                ch['foot' + side] = foot + ANKLE_UP + [0.0, dy * 1.5, dz]
                ch['foot' + side + '_rot'] = (fold[1] * sin(pi * s), 0, 0)
            life(u, ch)
        c.layer(limbs)
        marks = {}
        for limb in ('handL', 'handR', 'footL', 'footR'):
            start = phases[limb] * frames
            a, b = int(np.ceil(start)) + 1, int(np.floor(start + duty * frames)) - 1
            if b > a:  # (a run's feet are down two or three frames: too few to hold to a plant)
                c.plant(limb, a, b)
            marks[limb] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def _walk_life(u, ch):
    a = tau * u
    ch.add('hips', (0.003 * sin(a), 0.003 * cos(2 * a), 0.0))
    ch.add('hips_rot', (0, 4 * sin(a), 2 * sin(a + 0.5)))
    ch.add('chest', (0, -4 * sin(a), -2 * sin(a + 0.5)))
    ch.add('head', (4 + 3 * cos(2 * a), 6 * sin(a + 0.6), 0))  # the nose low, searching
    ch.add('jaw', (2, 0, 0))
    tail_wave(ch, a, 10)


def _run_life(u, ch):
    a = tau * u
    fold = sin(a - 0.6)  # the forefeet land (u 0) and the back folds as the hind feet come up past them (u 0.4), then it throws itself out
    ch.add('hips', (0.0, -0.012 + 0.008 * sin(a + 1.9), 0.0))  # low and flat to the ground
    ch.add('hips_rot', (-7 * fold, 0, 0))
    ch.add('spine', (5 * fold, 0, 0))
    ch.add('chest', (4 * fold, 0, 0))
    ch.add('neck', (-6 * fold - 4, 0, 0))
    ch.add('head', (-4 * fold + 4, 0, 0))
    ch.add('jaw', (6, 0, 0))
    ch.add('earL', (26, 0, 0))
    ch.add('earR', (24, 0, 0))  # ears laid back
    tail_wave(ch, a, 5, lift=12)


walk = gait('walk', 18, 0.13, 0.6, {'handL': 0.0, 'footR': 0.03, 'handR': 0.5, 'footL': 0.53}, (0.016, 0.018), 1.0, _walk_life)
run = gait('run', 20, 0.3, 0.2, {'handL': 0.0, 'handR': 0.08, 'footL': 0.46, 'footR': 0.54}, (0.008, 0.01), 1.0, _run_life, fold=(24, 20))


def turn(sk, mod):
    """A patter round on the spot, to its left: a cycle turns it 1.1 rad; the game runs it backward for a turn to the right."""
    frames, stride, duty = 20, 1.1, 0.6
    c = Clip('turn', frames, loop=True, stride=stride, base=base(sk, mod))
    half = stride * duty / 2
    phases = {'handL': 0.0, 'footR': 0.06, 'handR': 0.5, 'footL': 0.56}

    def limbs(f, ch):
        u = f / frames
        for side in 'LR':
            for limb, rest, upv, lift in (('hand', PAW, WRIST_UP, 0.022), ('foot', FOOT, ANKLE_UP, 0.018)):
                ang, dy, s = step(u - phases[limb + side], duty, half, lift)
                p = rest * SIDE[side]
                q = np.array([p[0] * cos(ang) + p[2] * sin(ang), dy, -p[0] * sin(ang) + p[2] * cos(ang)])  # the ground turns under it as it turns
                key = limb + side
                ch[key] = q + upv + [0, 0.01 * sin(pi * s), 0]
                ch[key + '_rot'] = (30 * sin(pi * s), np.degrees(ang), 0)
        a = tau * u
        ch.add('chest', (0, 0, 2 * sin(a)))
        ch.add('neck', (0, 10, 0))
        ch.add('head', (0, 14, 3))  # it looks where it turns
        tail_wave(ch, a, 14)
        ch.add('tail1', (0, -10, 0))  # the tail swept wide outside the turn
    c.layer(limbs)
    for limb in ('handL', 'handR', 'footL', 'footR'):
        c.mark(**{limb: int(round(phases[limb] * frames)) % frames})
    return c


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back, the feet kept where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=base(sk, mod))
        zero = {k: tuple(0.0 for _ in v) for k, v in at_peak.items()}
        c.key(0, **zero)
        c.key(peak, ease='out', **at_peak)
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: tuple(-0.22 * x for x in v) for k, v in at_peak.items()})
        c.key(frames, ease='smooth', **zero)
        return c
    return make


hurt_front = _flinch('hurt_front', 18, 3, hips=(0.0, 0.004, -0.012), chest=(-10, 0, 0), neck=(-12, 0, 0), head=(-18, 0, 4), jaw=(22, 0, 0), earL=(30, 0, 0), earR=(28, 0, 0), tail2=(14, 0, 0))
hurt_back = _flinch('hurt_back', 18, 3, hips=(0.0, 0.004, 0.007), hips_rot=(-8, 0, 0), spine=(6, 0, 0), chest=(5, 0, 0), head=(10, 0, 0), jaw=(10, 0, 0), tail1=(24, 0, 0), tail2=(16, 0, 0))
hurt_left = _flinch('hurt_left', 18, 3, hips=(-0.003, 0.0, 0.0), hips_rot=(0, -8, -4), chest=(0, -10, -6), neck=(0, -12, 0), head=(-6, -18, -8), jaw=(16, 0, 0), earL=(24, 0, 0), tail2=(0, 24, 0))
hurt_right = _flinch('hurt_right', 18, 3, hips=(0.003, 0.0, 0.0), hips_rot=(0, 8, 4), chest=(0, 10, 6), neck=(0, 12, 0), head=(-6, 18, 8), jaw=(16, 0, 0), earR=(24, 0, 0), tail2=(0, -24, 0))


def stagger(sk, mod):
    """Thrown: it skitters back on its haunches, the forefeet off the ground and the jaw wide, and drops again."""
    f = GAME['moves']['stagger']['frames']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    c = Clip('stagger', f, base=b)
    zero = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=hl, handR=hr,
                handL_rot=(0, 0, 0), handR_rot=(0, 0, 0), earL=(0, 0, 0), earR=(0, 0, 0), tail1=(0, 0, 0), tail2=(0, 0, 0))
    c.key(0, **zero)
    rear = dict(hips=(0.004, 0.0, -0.026), hips_rot=(-24, 8, -6), spine=(-8, 0, 0), chest=(-6, 6, 0), neck=(-8, 0, 0), head=(-14, 10, 8), jaw=(30, 0, 0),
                handL=lifted(hl, (0.004, 0.0, -0.026), -38) + [0.006, 0.004, 0.006], handR=lifted(hr, (0.004, 0.0, -0.026), -38) + [-0.006, 0.01, 0.004], handL_rot=(-30, 0, 0), handR_rot=(-36, 0, 0), earL=(30, 0, 0), earR=(26, 0, 0), tail1=(22, 12, 0), tail2=(8, 20, 0))
    c.key(5, ease='out', **rear)
    c.key(13, ease='smooth', **{**rear, 'hips_rot': (-26, 14, -4), 'head': (-10, 20, 6), 'jaw': (20, 0, 0)})
    c.key(24, ease='in', **{**zero, 'hips': (0.0, -0.004, -0.012), 'head': (6, 4, 0), 'jaw': (6, 0, 0)})
    c.key(f, ease='smooth', **zero)
    for a in ('footL', 'footR'):
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    """It squeals and rears, twists, and comes down on its left side; the legs draw up and kick, twice, and are still."""
    f = GAME['moves']['death']['frames']
    b = base(sk, mod)
    hl, hr, fl, fr = b['handL'], b['handR'], b['footL'], b['footR']
    c = Clip('death', f, base=b)
    zero = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=hl, handR=hr, footL=fl, footR=fr,
                handL_rot=(0, 0, 0), handR_rot=(0, 0, 0), footL_rot=(0, 0, 0), footR_rot=(0, 0, 0), tail1=(0, 0, 0), tail2=(0, 0, 0))
    c.key(0, **zero)
    c.key(7, ease='out', **{**zero, 'hips': (0.0, 0.0, -0.016), 'hips_rot': (-20, 0, 0), 'chest': (-6, 0, 0), 'head': (-18, 0, 0), 'jaw': (34, 0, 0),
                            'handL': lifted(hl, (0, 0, -0.016), -26) + [0, 0.006, -0.006], 'handR': lifted(hr, (0, 0, -0.016), -26) + [0, 0.006, -0.006], 'handL_rot': (-30, 0, 0), 'handR_rot': (-30, 0, 0), 'tail1': (26, 0, 0)})
    # over onto its left side (+x down, the belly turned to -x): the legs flung out along the ground toward its belly, the upper pair over the lower
    side = dict(hips=(-0.03, -0.045, 0.0), hips_rot=(0, 0, -82), spine=(4, 0, 0), chest=(6, 0, 0), neck=(4, 0, 0), head=(-6, 0, -6), jaw=(26, 0, 0),
                handL=np.array([-0.10, 0.012, 0.09]), handR=np.array([-0.112, 0.045, 0.085]), footL=np.array([-0.12, 0.014, -0.08]), footR=np.array([-0.125, 0.05, -0.075]),
                handL_rot=(0, 0, -80), handR_rot=(0, 0, -80), footL_rot=(0, 0, -80), footR_rot=(0, 0, -80), tail1=(0, 4, 0), tail2=(0, 0, 0))
    c.key(20, ease='in', **side)
    curl = dict(handL=np.array([-0.085, 0.016, 0.07]), handR=np.array([-0.095, 0.05, 0.065]), footL=np.array([-0.095, 0.018, -0.05]), footR=np.array([-0.1, 0.055, -0.045]))
    c.key(30, ease='smooth', **{**side, **curl, 'jaw': (14, 0, 0)})
    c.key(36, ease='out', **side)  # a kick
    c.key(44, ease='smooth', **{**side, **curl, 'jaw': (8, 0, 0)})
    c.key(50, ease='out', **{**side, 'jaw': (18, 0, 0)})  # and another, weaker
    still = {**side, **curl, 'jaw': (12, 0, 0), 'head': (-10, -4, -6)}
    c.key(62, ease='smooth', **still)
    c.key(f, ease='hold', **still)
    return c


def rats_devour(sk, mod):
    """It gathers low, darts in with the swarm's surge, and bites, worrying from its right to its left as the game's sphere sweeps; it lets go and drops back."""
    mv = GAME['moves']['rats_devour']
    f = mv['frames']
    w0, w1 = mv['hit']['window']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    c = Clip('rats_devour', f, base=b)
    zero = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), handL=hl, handR=hr,
                handL_rot=(0, 0, 0), handR_rot=(0, 0, 0), earL=(0, 0, 0), earR=(0, 0, 0), tail1=(0, 0, 0))
    c.key(0, **zero)
    gather = dict(zero, hips=(0.0, -0.012, -0.02), hips_rot=(4, 0, 0), chest=(6, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0), earL=(20, 0, 0), earR=(20, 0, 0), tail1=(8, 0, 0))
    c.key(10, ease='smooth', **gather)
    dart = dict(zero, hips=(0.0, 0.008, 0.07), hips_rot=(-4, 0, 0), spine=(-4, 0, 0), chest=(-6, 0, 0), neck=(-10, 26, 0), head=(-14, 22, 6), jaw=(40, 0, 0),
                handL=hl + [0, 0.03, 0.06], handR=hr + [0, 0.02, 0.07], handL_rot=(-20, 0, 0), handR_rot=(-20, 0, 0), earL=(26, 0, 0), earR=(26, 0, 0), tail1=(14, -10, 0))
    fl, fr = b['footL'], b['footR']
    c.key(12, footL=fl, footR=fr)
    c.key(w0 - 2, ease='in', **dart, footL=fl + [0, 0.012, 0.012], footR=fr + [0, 0.012, 0.014])  # the hind feet thrust it off the ground
    c.key(w0 + 1, footL=fl + [0, 0.0, 0.03], footR=fr + [0, 0.0, 0.032])  # and land under it as it bites
    c.key(w1 + 6, footL=fl + [0, 0.0, 0.01], footR=fr + [0, 0.0, 0.012])
    c.key(f, footL=fl, footR=fr)
    for k, at in enumerate(range(w0, w1 + 1, 3)):  # the bites, the head thrown from its right to its left
        t = (at - w0) / max(1, w1 - w0)
        yaw = 26 - 52 * t
        c.key(at, ease='snap' if k % 2 == 0 else 'smooth', **{**dart, 'neck': (-8, yaw, 0), 'head': (-10 + 6 * (k % 2), yaw * 0.9, -yaw * 0.25), 'jaw': (6 if k % 2 == 0 else 34, 0, 0),
                                                              'hips': (0.0, 0.006, 0.07 + 0.01 * (k % 2))})
    c.key(w1 + 6, ease='smooth', **{**gather, 'jaw': (16, 0, 0)})
    c.key(f, ease='smooth', **zero)
    c.mark(hit0=w0, hit1=w1)
    for a in ('footL', 'footR'):
        c.plant(a, 0, 12)
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, stagger, death, rats_devour)]
