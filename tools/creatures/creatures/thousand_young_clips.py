"""
The Thousand Young's carried clips (docs/CREATURE_MODELS.md §8; docs/creature_models/thousand_young.md). Its life at rest is its
tentacles, never still, each writhing to its own slow wave, and the wet heave of its bulk; the blunt front lowers and lifts as if it
scents, and the maw under it works. It walks heavily, each hind hoof and then the fore on its side, the bulk rolling over the trunk-legs
and the tentacles swaying late behind; it runs in a lumbering gallop, the back folding and throwing, the tentacles laid back.
Its blows are thousand_young_blows.py (the maw, the lash, the ichor, the bray) and thousand_young_hooves.py (the trample and the charge),
its stagger and fall thousand_young_fall.py; the shared helpers thousand_young_kit.py.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip
from motion import wander

from thousand_young_kit import all_tents, base, reachable, step, tents, writhe, zero


def idle(sk, mod):
    n = 270
    b = base(sk, mod)
    c = Clip('idle', n, loop=True, base=b)
    rest = dict(zero('chest', 'head', 'jaw'), **all_tents())
    c.key(0, **rest)
    c.key(60, ease='smooth', **dict(rest, chest=(6, 6, 0), head=(8, 8, 2), jaw=(4, 0, 0)))  # the front low, to a scent on its left
    c.key(110, ease='smooth', **dict(rest, chest=(2, -2, 0), head=(-2, -4, 0), jaw=(8, 0, 0),
                                       **tents(curlL=(12, 0, -10), curlR=(10, 0, -8), tentL=(10, 6), tentR=(8, 4))))  # the tentacles lift, tasting
    c.key(150, ease='smooth', **dict(rest, chest=(2, -4, 0), head=(0, -6, 0), jaw=(2, 0, 0)))
    c.key(200, ease='smooth', **dict(rest, chest=(5, -8, 0), head=(6, -10, -3), jaw=(6, 0, 0), **tents(tentR=(-6, 8, 10))))
    c.key(n, ease='smooth', **rest)

    def life(f, ch):
        u = f / n
        heave = sin(tau * 3 * u)  # the wet heave of its bulk
        ch.add('hips', (0.0, 0.008 * heave, 0.0))
        ch.add('spine', (-1.2 * heave, 0.0, 0.0))
        ch.add('jaw', (2.5 * max(0.0, wander(u, 5, seed=0.7)), 0.0, 0.0))
        writhe(ch, u, 7.0, seed=0.4, cycles=3)
    c.layer(life)
    c.layer(reachable(mod, sk))
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, life, fold=(40, 34), wide=0.0):
    """Four hooves through a cycle: `phases` when each lands, `lifts` how high the fore and hind swing."""
    def make(sk, mod):
        b = base(sk, mod)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        half = stride * duty / 2

        def limbs(f, ch):
            u = f / frames
            for side in 'LR':
                dz, dy, s = step(u - phases['hand' + side], duty, half, lifts[0])
                ch['hand' + side] = np.asarray(b['hand' + side], float) + [0.0, dy, dz]
                ch['hand' + side + '_rot'] = (fold[0] * sin(pi * s), 0.0, 0.0)  # the hoof tips under as it is carried
                ch['clav' + side] = (-10.0 * dz / max(half, 1e-6), 0.0, 0.0)
                dz, dy, s = step(u - phases['foot' + side], duty, half, lifts[1])
                ch['foot' + side] = np.asarray(b['foot' + side], float) + [wide if side == 'L' else -wide, dy, dz]  # (wide: the hind track outside the fore)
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
    ch.add('hips', (0.012 * sin(a), -0.07 + 0.012 * sin(2 * a + 0.6), 0.0))  # the bulk rolling over the trunk-legs
    ch.add('hips_rot', (0.0, 3.0 * sin(a), 3.5 * sin(a + 0.5)))
    ch.add('chest', (1.5 * sin(2 * a), -3.0 * sin(a), -3.0 * sin(a + 0.5)))
    ch.add('head', (3.0 + 2.0 * sin(2 * a + 0.8), 2.0 * sin(a + 0.6), 0.0))
    ch.add('jaw', (3.0, 0.0, 0.0))
    for k, v in tents(tentL=(4 * sin(2 * a + 1.2), -4.0), tentR=(-4 * sin(2 * a + 1.2), -4.0), curlL=(3 * sin(2 * a + 1.6),), curlR=(3 * sin(2 * a + 2.0),)).items():
        ch.add(k, v)
    writhe(ch, u, 4.0, seed=1.1, cycles=1)


def _run_life(u, ch):
    a = tau * u
    fold = sin(a - 0.5)  # the forehooves land and the back folds as the hind come up behind them, then it throws itself on
    ch.add('hips', (0.0, -0.05 + 0.03 * sin(a + 1.9), 0.0))  # (and sunk further where a hoof asks it: reachable)
    ch.add('hips_rot', (-5.0 * fold, 0.0, 0.0))
    ch.add('spine', (4.0 * fold, 0.0, 0.0))
    ch.add('chest', (3.0 * fold, 0.0, 0.0))
    ch.add('head', (6.0 + 3.0 * fold, 0.0, 0.0))  # the brow low
    ch.add('jaw', (6.0, 0.0, 0.0))
    for k, v in all_tents(lift=-6.0 + 5.0 * sin(a + 1.5), swing=-24.0, curl=-8.0).items():  # laid back, streaming
        ch.add(k, v)
    writhe(ch, u, 3.0, seed=2.0, cycles=1)


walk = gait('walk', 56, 0.62, 0.68, {'footL': 0.0, 'handL': 0.2, 'footR': 0.5, 'handR': 0.7}, (0.09, 0.06), _walk_life, fold=(36, 16))
run = gait('run', 22, 1.25, 0.36, {'footL': 0.0, 'footR': 0.1, 'handL': 0.46, 'handR': 0.56}, (0.11, 0.11), _run_life, fold=(28, 10), wide=0.1)


def turn(sk, mod):
    """A heavy shuffle round on the spot, to its left: a cycle turns it 0.8 rad; the game runs it backward for a turn to the right."""
    frames, stride, duty = 40, 0.8, 0.64
    b = base(sk, mod)
    c = Clip('turn', frames, loop=True, stride=stride, base=b)
    half = stride * duty / 2
    phases = {'handL': 0.0, 'footR': 0.08, 'handR': 0.5, 'footL': 0.58}

    def limbs(f, ch):
        u = f / frames
        for side in 'LR':
            for limb, lift in (('hand', 0.08), ('foot', 0.07)):
                ang, dy, s = step(u - phases[limb + side], duty, half, lift)
                p = np.asarray(b[limb + side], float)
                ch[limb + side] = np.array([p[0] * np.cos(ang) + p[2] * np.sin(ang), p[1] + dy, -p[0] * np.sin(ang) + p[2] * np.cos(ang)])
                ch[limb + side + '_rot'] = (30.0 * sin(pi * s), np.degrees(ang), 0.0)
        a = tau * u
        ch.add('hips', (0.0, -0.05, 0.0))
        ch.add('hips_rot', (0.0, 4.0, 1.5 * sin(a)))
        ch.add('chest', (0.0, 6.0, 1.5 * sin(a)))
        ch.add('head', (2.0, 8.0, 0.0))  # its front leads where it turns
        for k, v in tents(tentL=(0.0, -10.0), tentR=(0.0, 10.0)).items():  # the tentacles late behind the turn
            ch.add(k, v)
        writhe(ch, u, 4.0, seed=0.2, cycles=1)
    c.layer(limbs)
    c.layer(reachable(mod, sk))
    for limb in ('handL', 'handR', 'footL', 'footR'):
        c.mark(**{limb: int(round(phases[limb] * frames)) % frames})
    return c


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back, the hooves where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=base(sk, mod))
        nil = {k: tuple(0.0 for _ in v) for k, v in at_peak.items()}
        c.key(0, **nil)
        c.key(peak, ease='out', **at_peak)
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: tuple(-0.2 * x for x in v) for k, v in at_peak.items()})
        c.key(frames, ease='smooth', **nil)
        return c.layer(reachable(mod, sk))
    return make


hurt_front = _flinch('hurt_front', 20, 4, hips=(0.0, 0.0, -0.05), hips_rot=(-5, 0, 0), chest=(-6, 0, 0), head=(-12, 0, 3), jaw=(22, 0, 0),
                     **all_tents(lift=14, swing=-10, curl=-12))
hurt_back = _flinch('hurt_back', 20, 4, hips=(0.0, 0.01, 0.04), hips_rot=(-4, 0, 0), spine=(5, 0, 0), chest=(4, 0, 0), head=(8, 0, 0), jaw=(10, 0, 0),
                    **all_tents(lift=10, swing=14, curl=10))
hurt_left = _flinch('hurt_left', 20, 4, hips=(-0.03, 0.0, 0.0), hips_rot=(0, -5, -4), chest=(0, -7, -5), head=(-5, -14, -6), jaw=(16, 0, 0),
                    **tents(tentL=(-12, 0, 14), tentR=(16, 0, -8), curlL=(-8, 10, 10), curlR=(10, -6, -6)))
hurt_right = _flinch('hurt_right', 20, 4, hips=(0.03, 0.0, 0.0), hips_rot=(0, 5, 4), chest=(0, 7, 5), head=(-5, 14, 6), jaw=(16, 0, 0),
                     **tents(tentL=(16, 0, -8), tentR=(-12, 0, 14), curlL=(10, -6, -6), curlR=(-8, 10, 10)))


def clips(sk, mod):
    import thousand_young_blows as blows
    import thousand_young_fall as fall
    import thousand_young_hooves as hooves
    carried_ = [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried_ + [make(sk, mod) for make in (fall.stagger, fall.death, *blows.blows(), *hooves.blows())]
