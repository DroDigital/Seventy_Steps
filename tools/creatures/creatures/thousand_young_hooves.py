"""
The Thousand Young's blows of the hooves (docs/creature_models/thousand_young.md; their numbers data/foeMovesGreater.ts), each on its
move's frames, the hoof or the brow inside the game's hit sphere on every frame the simulation opens it (check.py). The trample: the
right forehoof lifts high, held a breath (its tell), and slams down ahead of it as the bulk lunges after; then, without a seam, it rears
on its hind legs, both forehooves drawn up before its chest, and crashes down on both a breath late. The charge: the brow drops, the
tentacles lie back along it, a forehoof scrapes the ground twice; then it gallops in with its brow low, and pulls up heavily after.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

from keykit import Channels, Clip

from thousand_young_kit import GAME, _joints, all_tents, base, carried, reachable, step, tents, writhe

HOOF = {'L': np.array([0.02, -0.13, 0.18]), 'R': np.array([-0.02, -0.13, 0.18])}  # each hoof's striking edge from its wrist, at rest


def before(mod, sk, keys, s, drop, ahead, out=0.0):
    """Where the `s` forehoof's wrist is held, `drop` under its own shoulder and `ahead` of it, wherever the trunk has carried it."""
    ch = Channels({**base(sk, mod), **{k: np.asarray(v, float) for k, v in keys.items()}})
    wq, wp = _joints(mod, sk, ch)
    return np.asarray(wp[sk.index('arm' + s)], float) + [out if s == 'L' else -out, -drop, ahead]


def _slammed(b):
    """The trample's end and its second blow's start: the right hoof planted ahead, the bulk lunged after it."""
    rest = carried(b)
    out = dict(rest, hips=(0.0, -0.08, 0.18), hips_rot=(5, 0, 0), chest=(4, 0, 0), head=(6, 0, 0), jaw=(10, 0, 0), **all_tents(lift=-4, swing=10, curl=4))
    out['handR'] = np.array([-0.38, 0.15, 0.68])
    out['handR_rot'] = (0.0, 0.0, 0.0)
    for k in ('handL', 'footL', 'footR'):  # the other three hooves stepped on after it
        out[k] = out[k] + [0.0, 0.0, 0.12]
    return out


def young_trample(sk, mod):
    m = GAME['moves']['young_trample']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('young_trample', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    up = dict(rest, hips=(0.0, 0.0, -0.04), hips_rot=(-3, 2, 3), chest=(-6, 0, 2), head=(-4, 0, 0), jaw=(6, 0, 0), **all_tents(lift=10, swing=-8, curl=8))
    up['handR'] = before(mod, sk, up, 'R', 0.38, 0.3, out=-0.06)
    up['handR_rot'] = (45.0, 0.0, 0.0)
    c.key(12, ease='smooth', **up)
    c.key(h0 - 4, ease='smooth', **dict(up, handR=up['handR'] + [0.0, 0.05, 0.02]))  # the hoof held high: its tell
    slam = _slammed(b)
    c.key(h0, ease='in', **slam)  # it slams down ahead
    c.key(h1, ease='smooth', **dict(slam, hips=(0.0, -0.09, 0.19), head=(8, 0, 0)))
    c.key(f, ease='smooth', **slam)
    for a in ('handL', 'footL', 'footR'):
        c.plant(a, 0, 12)
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, h0, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 2)
    return c.layer(reachable(mod, sk))


def young_trample_2(sk, mod):
    m = GAME['moves']['young_trample_2']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('young_trample_2', f, base=b)
    rest = carried(b)
    slam = _slammed(b)
    c.key(0, **slam)
    rear = dict(rest, hips=(0.0, 0.08, 0.02), hips_rot=(-24, 0, 0), spine=(-4, 0, 0), chest=(-2, 0, 0), head=(14, 0, 0), jaw=(20, 0, 0),
                **all_tents(lift=24, swing=-14, curl=-10))
    rear['footL'], rear['footR'] = slam['footL'], slam['footR']
    for s in 'LR':
        rear['hand' + s] = before(mod, sk, rear, s, 0.36, 0.2)
        rear['hand' + s + '_rot'] = (70.0, 0.0, 0.0)
    c.key(14, ease='smooth', **rear)  # up on its hind legs, the forehooves drawn up before its chest
    c.key(h0 - 5, ease='smooth', **dict(rear, hips=(0.0, 0.1, 0.0), hips_rot=(-27, 0, 0)))  # held at the top: its tell
    down = dict(rest, hips=(0.0, -0.1, 0.24), hips_rot=(7, 0, 0), chest=(5, 0, 0), head=(8, 0, 0), jaw=(14, 0, 0),
                **tents(tentL=(-12, 16, 10), tentR=(-12, 16, 10), curlL=(6,), curlR=(6,)))
    down['handL'], down['handR'] = np.array([0.36, 0.15, 0.72]), np.array([-0.36, 0.15, 0.72])
    for k in ('footL', 'footR'):  # the hind hooves come on under it as it lands
        down[k] = slam[k] + [0.0, 0.0, 0.1]
    c.key(h0, ease='in', **down)  # it crashes down on both
    c.key(h1, ease='smooth', **dict(down, hips=(0.0, -0.11, 0.24)))
    c.key(h1 + 16, ease='smooth', **dict(down, hips=(0.0, -0.06, 0.18), **all_tents(lift=-4, swing=8)))
    c.key(f, ease='smooth', **rest)
    for a in ('footL', 'footR'):
        c.plant(a, 0, h0 - 6)
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, h0, h1 + 16)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 3)
    return c.layer(reachable(mod, sk))


def young_charge(sk, mod):
    m = GAME['moves']['young_charge']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = base(sk, mod)
    c = Clip('young_charge', f, base=b)
    rest = carried(b)
    low = dict(rest, hips=(0.0, -0.04, -0.04), hips_rot=(3, 0, 0), chest=(3, 0, 0), head=(7, 0, 0), jaw=(4, 0, 0), **all_tents(lift=-16, swing=-34, curl=-10))
    c.key(0, **rest)
    c.key(12, ease='smooth', **low)  # the brow drops, the tentacles lie back
    hr = np.asarray(b['handR'], float)
    for k, fr in enumerate((14, 22)):  # a forehoof scrapes the ground twice
        c.key(fr, ease='smooth', **dict(low, handR=hr + [0.0, 0.06, 0.12]))
        c.key(fr + 5, ease='in', **dict(low, handR=hr + [0.0, 0.0, -0.1]))
    c.key(w0, ease='smooth', **low)
    c.key(w1, ease='linear', **low)
    c.key(w1 + 16, ease='smooth', **dict(rest, hips=(0.0, -0.05, -0.06), hips_rot=(-4, 0, 0), chest=(-3, 0, 0), head=(4, 0, 0), jaw=(16, 0, 0)))  # pulled up heavily
    c.key(f, ease='smooth', **rest)
    cycle, duty, half = 16, 0.42, 0.21
    phases = {'footL': 0.0, 'footR': 0.1, 'handL': 0.46, 'handR': 0.56}

    def gallop(fr, ch):
        if not w0 <= fr <= w1:
            return
        k = min(1.0, (fr - w0) / 4.0, (w1 - fr) / 4.0)
        u = (fr - w0) / cycle
        for limb, lift in (('handL', 0.14), ('handR', 0.14), ('footL', 0.15), ('footR', 0.15)):
            dz, dy, s = step(u - phases[limb], duty, half, lift)
            wide = 0.0 if limb.startswith('hand') else (0.06 if limb.endswith('L') else -0.06)  # the hind track outside the fore: they pass, never meet
            ch[limb] = np.asarray(ch.v(limb), float) + k * np.array([wide, dy, dz])
            ch[limb + '_rot'] = (k * (26.0 if limb.startswith('hand') else 16.0) * sin(pi * s), 0.0, 0.0)
        fold = sin(2 * pi * u - 0.5)
        ch.add('hips', (0.0, k * 0.03 * sin(2 * pi * u + 1.9), 0.0))
        ch.add('hips_rot', (-4.0 * k * fold, 0.0, 0.0))
        ch.add('spine', (4.0 * k * fold, 0.0, 0.0))
        writhe(ch, u, 3.0 * k, seed=0.9, cycles=1)
    c.layer(gallop)
    for a in ('footL', 'footR', 'handL'):
        c.plant(a, 0, w0 - 1)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 4)
    return c.layer(reachable(mod, sk))


def blows():
    return (young_trample, young_trample_2, young_charge)
