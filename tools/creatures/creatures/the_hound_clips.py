"""
The Hound's carried clips (docs/CREATURE_MODELS.md §8; docs/creature_models/the_hound.md). Fleshless, it has no breath to show: its life
at rest is the wings, the tail, the slack jaw and the light in the sockets. It stands with the wings raised as the painting holds them,
the head low and turning to the scent, the jaw hanging a little and working; now and then the wings rustle, half closing and spreading
again, and the tail sweeps. It walks as a dog walks (each hind foot, then the fore on its side), the wings lifting a little with each
stride; it runs in a gallop, the back folding and throwing, the wings swept back and half shut. Two clips the game lays over whatever
plays (render/models/modelPlayer.ts): `phase`, the first bay of its second phase, and `howl`, the bay its arrival shows.
Its blows are the_hound_blows.py (the jaws and the bay) and the_hound_rear.py (the rakes reared, the pounce and the stoop), its stagger
and fall the_hound_fall.py; the shared helpers the_hound_kit.py.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip
from motion import wander

from the_hound_kit import base, reachable, wings, zero

SIDE = {'L': np.array([1.0, 1.0, 1.0]), 'R': np.array([-1.0, 1.0, 1.0])}


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A foot through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.2, s


def tail_wave(ch, phase, amount, lift=0.0):
    """The tail's own life: a wave down it from the root, each bone later and further than the last."""
    for i in range(6):
        ch.add(f'tail{i + 1}', (lift * (1.0 if i < 2 else 0.3), amount * (0.35 + 0.25 * i) * sin(phase - 0.8 * i), 0.0))


def idle(sk, mod):
    n = 240
    b = base(sk, mod)
    c = Clip('idle', n, loop=True, base=b)
    rest = dict(zero('neck', 'head', 'jaw', 'earL', 'earR'), **wings())
    c.key(0, **rest)
    c.key(40, ease='smooth', **dict(rest, neck=(10, 14, 0), head=(6, 10, 4), jaw=(6, 0, 0)))  # the head low, to the scent on its left
    c.key(80, ease='smooth', **dict(rest, neck=(4, -4, 0), head=(-4, -6, 0), jaw=(10, 0, 0), earL=(-8, 0, 0), earR=(-10, 0, 0)))
    c.key(104, ease='smooth', **dict(rest, neck=(2, -6, 0), head=(-6, -8, 0), jaw=(4, 0, 0), **wings(lift=18, sweep=22, fan=30)))  # the wings rustle: half closed
    c.key(122, ease='smooth', **dict(rest, neck=(2, -6, 0), head=(-6, -8, 0), jaw=(6, 0, 0), **wings(lift=-6, sweep=-4, fan=-8)))  # and spread again
    c.key(142, ease='smooth', **dict(rest, neck=(6, -16, 0), head=(4, -12, -4), jaw=(8, 0, 0)))
    c.key(190, ease='smooth', **dict(rest, neck=(8, -10, 0), head=(4, -8, -2), jaw=(12, 0, 0), earR=(14, 0, 0)))
    c.key(n, ease='smooth', **rest)

    def life(f, ch):
        u = f / n
        ch.add('jaw', (3.0 * max(0.0, wander(u, 6, seed=0.3)), 0.0, 0.0))  # the slack jaw working, unevenly
        tail_wave(ch, tau * u * 2.0, 9.0, lift=-4.0)
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add(f'wing{s}5', (0.0, m * 3.0 * wander(u, 4, seed=1.0 if s == 'L' else 2.3), 0.0))
    c.layer(life)
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, life, fold=(60, 50), wide=0.0):
    """Four feet through a cycle: `phases` when each lands, `lifts` how high the fore and hind swing."""
    def make(sk, mod):
        b = base(sk, mod)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        half = stride * duty / 2

        def limbs(f, ch):
            u = f / frames
            for side in 'LR':
                dz, dy, s = step(u - phases['hand' + side], duty, half, lifts[0])
                ch['hand' + side] = np.asarray(b['hand' + side], float) + [0.0, dy, dz]
                ch['hand' + side + '_rot'] = (fold[0] * sin(pi * s), 0.0, 0.0)  # the paw folds under as it is carried
                ch['clav' + side] = (-22.0 * dz / max(half, 1e-6), 0.0, 0.0)  # the shoulder blade swings with its paw: a dog's reach is its scapula's
                dz, dy, s = step(u - phases['foot' + side], duty, half, lifts[1])
                ch['foot' + side] = np.asarray(b['foot' + side], float) + [wide * (1.0 if side == 'L' else -1.0), dy, dz]
                ch['foot' + side + '_rot'] = (fold[1] * sin(pi * s), 0.0, 0.0)
            life(u, ch)
        c.layer(limbs)
        c.layer(reachable(mod, sk))
        marks = {}
        for limb in ('handL', 'handR', 'footL', 'footR'):
            start = phases[limb] * frames
            a, e = int(np.ceil(start)) + 1, int(np.floor(start + duty * frames)) - 1
            if e > a:
                c.plant(limb, a, e)
            marks[limb] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def _walk_life(u, ch):
    a = tau * u
    ch.add('hips', (0.008 * sin(a), -0.03 + 0.01 * sin(2 * a + 0.6), 0.0))
    ch.add('hips_rot', (0.0, 4.0 * sin(a), 2.0 * sin(a + 0.5)))
    ch.add('chest', (0.0, -4.0 * sin(a), -2.0 * sin(a + 0.5)))
    ch.add('neck', (6.0 + 3.0 * sin(2 * a), 4.0 * sin(a + 0.6), 0.0))  # the head low and nodding, searching
    ch.add('jaw', (5.0, 0.0, 0.0))
    for k, v in wings(lift=4.0 * sin(2 * a), sweep=3.0 * sin(2 * a + 1.0)).items():
        ch.add(k, v)
    tail_wave(ch, a, 8.0, lift=-6.0)


def _run_life(u, ch):
    a = tau * u
    fold = sin(a - 0.5)  # the forefeet land and the back folds as the hind feet come up past them, then it throws itself out
    ch.add('hips', (0.0, -0.08 + 0.04 * sin(a + 1.9), 0.0))
    ch.add('hips_rot', (-6.0 * fold, 0.0, 0.0))
    ch.add('spine', (6.0 * fold, 0.0, 0.0))
    ch.add('chest', (4.0 * fold, 0.0, 0.0))
    ch.add('neck', (-4.0 * fold + 2.0, 0.0, 0.0))
    ch.add('head', (4.0 * fold, 0.0, 0.0))
    ch.add('jaw', (12.0, 0.0, 0.0))
    ch.add('earL', (24.0, 0.0, 0.0))
    ch.add('earR', (22.0, 0.0, 0.0))  # the ears laid back
    for k, v in wings(lift=18.0 + 6.0 * sin(a), sweep=30.0, fan=40.0, reach=-6.0).items():  # swept back and half shut, beating a little (lift 18, not 10: the rear finger's tip clears the thigh)
        ch.add(k, v)
    tail_wave(ch, a, 5.0, lift=10.0)


# (2026-12-10, the Tripo body on a shorter base: in the walk the forepaws lift a little sooner, 0.18 after the hind where they were 0.24, so a
# hind paw coming up does not meet the one still down; in the gallop the hind feet come up 8 cm wider, beside the fore)
walk = gait('walk', 48, 0.95, 0.64, {'footL': 0.0, 'handL': 0.18, 'footR': 0.5, 'handR': 0.68}, (0.11, 0.1), _walk_life)
run = gait('run', 18, 1.7, 0.32, {'footL': 0.0, 'footR': 0.1, 'handL': 0.42, 'handR': 0.52}, (0.16, 0.18), _run_life, fold=(70, 60), wide=0.08)


def turn(sk, mod):
    """A trot round on the spot, to its left: a cycle turns it 0.9 rad; the game runs it backward for a turn to the right."""
    frames, stride, duty = 36, 0.9, 0.62
    b = base(sk, mod)
    c = Clip('turn', frames, loop=True, stride=stride, base=b)
    half = stride * duty / 2
    phases = {'handL': 0.0, 'footR': 0.06, 'handR': 0.5, 'footL': 0.56}

    def limbs(f, ch):
        u = f / frames
        for side in 'LR':
            for limb, lift in (('hand', 0.09), ('foot', 0.08)):
                ang, dy, s = step(u - phases[limb + side], duty, half, lift)
                p = np.asarray(b[limb + side], float) * [1.4, 1.0, 1.0]  # (planted wider as it turns: swung about its middle, a paw crossed toward the other's ground)
                ch[limb + side] = np.array([p[0] * np.cos(ang) + p[2] * np.sin(ang), p[1] + dy, -p[0] * np.sin(ang) + p[2] * np.cos(ang)])
                ch[limb + side + '_rot'] = (40.0 * sin(pi * s), np.degrees(ang), 0.0)
        a = tau * u
        ch.add('chest', (0.0, 0.0, 2.0 * sin(a)))
        ch.add('neck', (4.0, 12.0, 0.0))
        ch.add('head', (0.0, 10.0, 3.0))  # it looks where it turns
        tail_wave(ch, a, 10.0)
        ch.add('tail1', (0.0, -12.0, 0.0))
    c.layer(limbs)
    c.layer(reachable(mod, sk))
    for limb in ('handL', 'handR', 'footL', 'footR'):
        c.mark(**{limb: int(round(phases[limb] * frames)) % frames})
    return c


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back, the feet where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=base(sk, mod))
        nil = {k: tuple(0.0 for _ in v) for k, v in at_peak.items()}
        c.key(0, **nil)
        c.key(peak, ease='out', **at_peak)
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: tuple(-0.2 * x for x in v) for k, v in at_peak.items()})
        c.key(frames, ease='smooth', **nil)
        return c.layer(reachable(mod, sk))
    return make


hurt_front = _flinch('hurt_front', 20, 4, hips=(0.0, 0.01, -0.04), hips_rot=(-6, 0, 0), chest=(-6, 0, 0), neck=(-14, 0, 0), head=(-10, 0, 4), jaw=(24, 0, 0),
                     **wings(lift=-14, sweep=-8, fan=-10), tail2=(12, 0, 0))
hurt_back = _flinch('hurt_back', 20, 4, hips=(0.0, 0.01, 0.03), hips_rot=(-5, 0, 0), spine=(6, 0, 0), neck=(8, 0, 0), head=(8, 0, 0), jaw=(10, 0, 0),
                    **wings(lift=12, sweep=10), tail1=(20, 0, 0), tail2=(12, 0, 0))
hurt_left = _flinch('hurt_left', 20, 4, hips=(-0.02, 0.0, 0.0), hips_rot=(0, -6, -4), chest=(0, -8, -6), neck=(0, -14, 0), head=(-6, -16, -8), jaw=(18, 0, 0),
                    **wings(lift=-10, sweep=-6, right=(8, 6, 0, 10, 0)), earL=(24, 0, 0), tail2=(0, 20, 0))
hurt_right = _flinch('hurt_right', 20, 4, hips=(0.02, 0.0, 0.0), hips_rot=(0, 6, 4), chest=(0, 8, 6), neck=(0, 14, 0), head=(-6, 16, 8), jaw=(18, 0, 0),
                     **wings(lift=8, sweep=6, fan=10, right=(-10, -6, 0, 0, 0)), earR=(24, 0, 0), tail2=(0, -20, 0))


def _bay(name, frames, top):
    """The bay, laid over whatever plays: the head thrown back and up, the jaw wide, the wings dropping; held, and let go."""
    def make(sk, mod):
        c = Clip(name, frames, base=base(sk, mod))
        nil = dict(zero('neck', 'head', 'jaw'), **wings())
        back = dict(neck=(-34, 0, 0), head=(-26, 0, 0), jaw=(4, 0, 0), **wings(lift=-12, sweep=-4))
        cry = dict(neck=(-46, 0, 0), head=(-30, 0, 0), jaw=(46, 0, 0), **wings(lift=-26, sweep=6, fan=-10))
        c.key(0, **nil)
        c.key(top - 10, ease='smooth', **back)
        c.key(top, ease='out', **cry)
        c.key(frames - 26, ease='smooth', **dict(cry, jaw=(40, 0, 0), head=(-26, 0, 0)))
        c.key(frames, ease='smooth', **nil)
        return c
    return make


phase = _bay('phase', 96, 24)  # its second phase begins with its first bay (data/cutscenes: the phase's beat)
howl = _bay('howl', 120, 30)  # its arrival's howl: the jaw wide at 3.0 s of the arrival (data/cutscenesMore.ts), laid there by the cutscene


def clips(sk, mod):
    import the_hound_air as air
    import the_hound_blows as blows
    import the_hound_fall as fall
    import the_hound_rear as rear
    carried_ = [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    moves = [make(sk, mod) for make in (fall.stagger, fall.death, *blows.blows(), *rear.blows(), *air.blows())]
    return carried_ + moves + [phase(sk, mod), howl(sk, mod)]
