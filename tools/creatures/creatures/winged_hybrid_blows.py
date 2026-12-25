"""
The winged hybrid's seven blows (their numbers data/foeMovesLesser.ts; its sheet docs/creature_models/winged_hybrid.md): each on its
move's frames, and where one wounds, what strikes inside the game's hit sphere on every frame the simulation opens it (check.py). The
tale gives it no harm at all ("tame, trained"); every blow is the sheet's, invented, fitting: the buzzard's beak darted on the long bare
neck; the flop ("flopped limply along"): reared up on both wings and its whole weight thrown down; the webbed feet raked forward in a
hop, then a wing brought round, the claw at its wrist; the swoop: a heavy climb and down feet first; the retch, the buzzard's own
defence: the neck pumping and the mess thrown up out of the bill; the shriek, the wings spread wide and the bill open.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre
from keykit import Clip

from winged_hybrid_clips import FEET, GAME, carried, reach, wings

NECK = {'neck1': 1.0, 'neck2': 1.0, 'head': 0.6, 'chest': 0.4, 'spine': 0.4}


def planted(c, f, *spans):
    for a in FEET:
        for s0, s1 in (spans or ((0, f),)):
            c.plant(a, s0, s1)


def pose(rest, **k):
    out = dict(rest)
    out.update({n: np.asarray(v, float) for n, v in k.items()})
    return out


def festival_beak(sk, mod):
    m = GAME['moves']['festival_beak']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('festival_beak', f, base=b)
    c.key(0, **rest)
    drawn = pose(rest, chest=(-6, 0, 0), neck1=(-22, 0, 0), neck2=(24, 0, 0), head=(-6, 0, 0), jaw=(10, 0, 0), **wings(spread=10, fold=6))
    c.key(h0 - 7, ease='smooth', **drawn)  # the neck drawn back in an S, the bill opening
    for fr in range(h0 - 2, h1 + 1):
        aim = centre(hit, max(fr, h0)) * [1.0, 1.0, 0.85]
        keys = pose(rest, hips=(0.0, -0.07, 0.0), spine=(6, 0, 0), jaw=(24, 0, 0), **wings(spread=14, fold=4))
        c.key(fr, ease='linear', **reach(mod, sk, keys, 'muzzle', aim, NECK, step=10.0))
    c.key(h1 + 5, ease='out', **pose(rest, chest=(2, 0, 0), neck1=(4, 0, 0), neck2=(-4, 0, 0), jaw=(4, 0, 0), **wings(spread=6)))
    c.key(f, ease='smooth', **rest)
    w0, w1 = m['motion']['window']
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'L', after=min(12, f - w1 - 1), leave=0.5)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def festival_flop(sk, mod):
    m = GAME['moves']['festival_flop']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('festival_flop', f, base=b)
    c.key(0, **rest)
    up = pose(rest, hips=(0.0, 0.04, -0.06), hips_rot=(-14, 0, 0), spine=(-8, 0, 0), chest=(-8, 0, 0), neck1=(-14, 0, 0), neck2=(10, 0, 0), head=(6, 0, 0),
              jaw=(16, 0, 0), **wings(spread=40, back=10, fan=18, fold=-10))
    c.key(h0 - 12, ease='smooth', **up)  # heaved up on both wings, high
    c.key(h0 - 6, ease='smooth', **pose(up, **wings(spread=46, back=14, fan=22, fold=-12)))
    down = pose(rest, hips=(0.0, -0.2, 0.1), hips_rot=(30, 0, 0), spine=(14, 0, 0), chest=(14, 0, 0), neck1=(-12, 0, 0), neck2=(-10, 0, 0), head=(-8, 0, 0),
                jaw=(20, 0, 0), **wings(spread=20, back=-40, fan=8, fold=-6, fore=10))
    c.key(h0, ease='in', **down)  # and the whole weight flopped down, the wings over
    c.key(h1, ease='smooth', **pose(down, hips=(0.0, -0.24, 0.12), hips_rot=(34, 0, 0), **wings(spread=16, back=-36, fan=6, fold=-4, fore=14)))
    c.key(h1 + 16, ease='smooth', **pose(rest, hips=(0.0, -0.08, 0.1), hips_rot=(12, 0, 0), **wings(spread=14, back=-10)))
    c.key(f, ease='smooth', **rest)
    w0, w1 = m['motion']['window']
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', after=min(14, f - w1 - 1), roll=12, leave=0.3)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return c


def _hop(c, mod, sk, rest, b, w, h, pre, land, f):
    """Both feet off the ground over (pre, land): the body hopped up, the feet thrown forward at the sphere through the window `h`."""
    hit = w
    h0, h1 = h
    for fr in range(pre, land + 1, 2):
        t = (fr - pre) / (land - pre)
        up = sin(np.pi * t)
        k = pose(rest, hips=(0.0, 0.16 * up, -0.05 * up), hips_rot=(-20 * up, 0, 0), spine=(-6 * up, 0, 0), chest=(6 * up, 0, 0), neck1=(8 * up, 0, 0),
                 jaw=(10 * up, 0, 0), **wings(spread=10 + 24 * up, back=6 * up, fan=10 * up))
        throw = min(1.0, max(0.0, (fr - pre) / max(1, h0 - pre)))
        for s, x in (('L', 0.17), ('R', -0.17)):
            home = np.asarray(b['foot' + s], float)
            at = centre(hit, min(max(fr, h0), h1)) * [0.5, 1.0, 0.5] + [x, -0.12, -0.08]
            out = home + (at - home) * throw if fr <= h1 else at + (home - at) * min(1.0, (fr - h1) / max(1, land - h1))
            k['foot' + s] = out
            k['meta' + s] = (float(np.asarray(b['meta' + s])[0]) + 26 * up,)
            k['foot' + s + '_rot'] = (-30 * up, 0.0, 0.0)
        c.key(fr, ease='linear', **k)


def festival_claw(sk, mod):
    m = GAME['moves']['festival_claw']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('festival_claw', f, base=b)
    c.key(0, **rest)
    c.key(8, ease='smooth', **pose(rest, hips=(0.0, -0.06, 0.0), spine=(8, 0, 0), **wings(spread=8)))  # crouched for the hop
    _hop(c, mod, sk, rest, b, hit, (h0, h1), 12, h1 + 4, f)
    c.key(f, ease='smooth', **claw_end(sk, mod))
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    planted(c, f, (0, 10), (h1 + 5, f))
    return c


def claw_end(sk, mod):
    """Where the feet's rake ends and the wing's begins: landed, the right wing drawn back to come round."""
    rest = carried(mod.base(sk))
    return pose(rest, hips_rot=(0, -10, 0), chest=(0, -10, 0), neck2=(0, 10, 0), **wings(spread=24, back=14, fan=10, right=(30, 22, 14, 0, 0)))


def festival_claw_2(sk, mod):
    m = GAME['moves']['festival_claw_2']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('festival_claw_2', f, base=b)
    start = claw_end(sk, mod)
    c.key(0, **start)
    cock = pose(start, hips_rot=(0, -18, 0), chest=(0, -14, 0), **wings(spread=24, back=10, right=(38, 30, 16, 0, 0)))
    c.key(h0 - 8, ease='smooth', **cock)  # the right wing drawn back and up
    chans = {'wingR1': 1.0, 'wingR2': 0.6}
    prev = cock
    for fr in range(h0 - 3, h1 + 1):
        go = min(1.0, max(0.0, (fr - h0) / max(1, h1 - h0)))
        keys = pose(prev, hips_rot=(0, -18 + 42 * go, 0), chest=(0, -14 + 34 * go, 0))
        prev = reach(mod, sk, keys, 'edgeR', centre(hit, max(fr, h0)), chans, step=12.0)
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 6, ease='out', **pose(rest, hips_rot=(0, 12, 0), chest=(0, 10, 0), **wings(spread=20, right=(40, -30, 10, 0, 0))))
    c.key(f, ease='smooth', **rest)
    w0, w1 = m['motion']['window']
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', after=min(12, f - w1 - 1), leave=0.5)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def festival_swoop(sk, mod):
    m = GAME['moves']['festival_swoop']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    a0, a1 = m['aloft']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('festival_swoop', f, base=b)
    c.key(0, **rest)
    tuck = {f'foot{s}': np.asarray(b['foot' + s], float) + [0.0, 0.3, -0.04] for s in 'LR'}
    tuck.update(metaL=(22,), metaR=(22,), footL_rot=(30, 0, 0), footR_rot=(30, 0, 0))
    c.key(a0 - 2, ease='smooth', **pose(rest, hips=(0.0, -0.08, 0.0), spine=(10, 0, 0), **wings(spread=36, back=6, fan=14)))  # crouched, wings up
    for k, fr in enumerate(range(a0 + 4, a1 - 4, 8)):  # the heavy climb: beaten down, lifted, beaten down
        down = k % 2 == 0
        c.key(fr, ease='smooth', **pose(rest, hips_rot=(18, 0, 0), spine=(6, 0, 0), neck1=(-8, 0, 0), head=(-6, 0, 0), **tuck,
                                        **wings(spread=(-10 if down else 42), back=(-14 if down else 8), fan=(26 if down else 10), fore=(14 if down else -6))))
    feet = {f'foot{s}': centre(hit, h0) * [0.5, 1.0, 0.6] + [0.15 if s == 'L' else -0.15, -0.15, -0.1] for s in 'LR'}
    strike = pose(rest, hips=(0.0, 0.05, -0.05), hips_rot=(-18, 0, 0), spine=(-6, 0, 0), neck1=(6, 0, 0), jaw=(18, 0, 0), **feet,
                  metaL=(30,), metaR=(30,), footL_rot=(-30, 0, 0), footR_rot=(-30, 0, 0), **wings(spread=34, back=20, fan=24))
    c.key(h0 - 2, ease='smooth', **strike)  # feet first, the wings thrown back to brake
    c.key(h1, ease='linear', **pose(strike, hips=(0.0, -0.05, 0.0), **{k: v + [0.0, -0.08, 0.04] for k, v in feet.items()}))
    landed = pose(rest, hips=(0.0, -0.1, 0.04), hips_rot=(10, 0, 0), spine=(6, 0, 0), jaw=(6, 0, 0), **wings(spread=30, back=6, fan=8))
    c.key(h1 + 6, ease='out', **landed)
    c.key(f, ease='smooth', **rest)
    w0, w1 = m['motion']['window']
    c.mark(hit0=h0, hit1=h1, cry=a0)
    planted(c, f, (0, a0 - 3), (h1 + 8, f))
    return c


def festival_retch(sk, mod):
    m = GAME['moves']['festival_retch']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('festival_retch', f, base=b)
    c.key(0, **rest)
    for k, fr in enumerate(range(10, at - 6, 7)):  # the neck pumping
        c.key(fr, ease='smooth', **pose(rest, chest=(4 * (k % 2), 0, 0), neck1=(-14 + 16 * (k % 2), 0, 0), neck2=(16 - 18 * (k % 2), 0, 0),
                                        head=(-4 + 10 * (k % 2), 0, 0), jaw=(4 + 8 * (k % 2), 0, 0), **wings(spread=10 + 6 * (k % 2), fold=4)))
    out = [0.0, GAME.get('aim') or 1.008, GAME['radius'] + 0.3]
    thrown = reach(mod, sk, pose(rest, hips=(0.0, -0.1, 0.16), hips_rot=(10, 0, 0), spine=(14, 0, 0), jaw=(34, 0, 0), **wings(spread=18, fold=6)), 'mouth', out, NECK, step=10.0, rounds=5)
    c.key(at - 4, ease='smooth', **pose(thrown, neck1=np.asarray(thrown['neck1']) - [10, 0, 0], jaw=(20, 0, 0)))
    c.key(at, ease='out', **thrown)  # thrown up out of the open bill
    c.key(at + 4, ease='smooth', **thrown)
    c.key(at + 20, ease='smooth', **pose(rest, neck1=(6, 0, 0), jaw=(8, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 4)
    planted(c, f)
    return c


def festival_shriek(sk, mod):
    m = GAME['moves']['festival_shriek']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('festival_shriek', f, base=b)
    c.key(0, **rest)
    spread = pose(rest, hips=(0.0, 0.03, -0.03), hips_rot=(-8, 0, 0), spine=(-6, 0, 0), chest=(-6, 0, 0), neck1=(-24, 0, 0), neck2=(8, 0, 0), head=(-18, 0, 0),
                  jaw=(6, 0, 0), **wings(spread=40, back=12, fan=30, fold=-14))
    c.key(s0 - 10, ease='smooth', **spread)  # the wings spread wide, the neck up
    for k, fr in enumerate(range(s0, s1 + 1, 6)):  # and the shriek, the bill wide, the wings shaking
        c.key(fr, ease='smooth', **pose(spread, jaw=(36 - 4 * (k % 2), 0, 0), head=(-20 + 3 * (k % 2), 0, 0),
                                        **wings(spread=40 + 3 * (k % 2), back=12, fan=30 + 3 * (k % 2), fold=-14)))
    c.key(s1 + 14, ease='smooth', **pose(rest, jaw=(6, 0, 0), **wings(spread=20)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=s0, cry=s0)
    planted(c, f)
    return c


def blows():
    return (festival_beak, festival_flop, festival_claw, festival_claw_2, festival_swoop, festival_retch, festival_shriek)
