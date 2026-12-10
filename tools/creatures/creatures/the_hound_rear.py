"""
The Hound's blows of the claws and the wings (docs/CREATURE_REVIEWS.md §2, decided 2026-12-02: the rakes reared, by the foreclaws; the
wings inside the painted 1.8 m on the stoop's active frames). The maul: it goes up on its hind legs with the wings thrown wide for its
balance, the right forepaw drawn back high, and rakes across from its right to its left; the second rake, still reared, the left
forepaw back across from its left. The pounce: crouched low with the wings raised, the hind legs spring and the wings thrust down once
at the take-off, a flat bound with the forepaws and the chest leading under 1 m; it lands on its forefeet (the worry takes it up). The
stoop: two beats of the wings on the spot through the wind-up, then a low rush with the wings half shut, the head and the wings' wrists
leading, every point of the wings within 0.9 m of its axis while the blow is open.
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, ease
from keykit import Clip

from the_hound_blows import ELBOWS, reared
from the_hound_kit import FORE, GAME, base, carried, claw, reachable, tucked, wings


def _rake(name, s, start):
    """A rake of the `s` forepaw, reared: from `start` (the reared pose it begins in) the paw drawn back high on its own side, then
    through the sphere a frame at a time, the trunk turning with it."""
    def make(sk, mod):
        m = GAME['moves'][name]
        f, hit = m['frames'], m['hit']
        h0, h1 = hit['window']
        b = base(sk, mod)
        c = Clip(name, f, base=b)
        top = reared(b)
        if start == 'carried':
            c.key(0, **carried(b), **ELBOWS)
            up = reared(b, hips=(0.0, 0.0, 0.1), hips_rot=(-20, 0, 0), neck=(18, 0, 0))
            c.key(14, ease='smooth', **tucked(mod, sk, tucked(mod, sk, up, 'L'), 'R'))  # up it goes, both forepaws held out before the chest
        else:
            c.key(0, **_after(b, 'L' if s == 'R' else 'R', mod, sk))
        m_ = 1.0 if s == 'L' else -1.0
        drawn = dict(top, hips_rot=(-26, 16 * m_, 0), spine=(4, 8 * m_, 0), chest=(4, 14 * m_, 0), neck=(26, -10 * m_, 0), jaw=(24, 0, 0))
        drawn[f'elbow{s}'] = np.array([0.9 * m_, -0.3, -0.3])  # the elbow out to its own side: no flip as the paw goes up past the shoulder
        drawn = claw(mod, sk, tucked(mod, sk, drawn, 'L' if s == 'R' else 'R'), s, np.array([0.55 * m_, 1.22, 0.4]))
        c.key(h0 - 8, ease='smooth', **drawn)  # the paw drawn back high on its own side
        if start == 'after':  # the other paw comes back from across the chest a little before it, not along it (selfhit.py, 2026-12-06)
            o, mid = 'L' if s == 'R' else 'R', (h0 - 8) * 2 // 3
            c.key(mid, ease='smooth', **{f'hand{o}': c.at(mid).v(f'hand{o}') + [0.0, 0.0, 0.05]})
        prev = drawn
        for fr in range(h0 - 4, h1 + 1):
            go = ease((fr - h0 + 4) / (h1 - h0 + 4))
            turn = (30 - 60 * go) * m_  # (+ to its left: the right paw rakes with the trunk turning from its right to its left)
            keys = dict(top, hips=(0.0, -0.02, 0.24), hips_rot=(-22, turn * 0.5, 0), spine=(4, turn * 0.25, 0), chest=(6, turn * 0.5, 0), neck=(28, -turn * 0.4, 0), jaw=(30, 0, 0))
            keys = tucked(mod, sk, keys, 'L' if s == 'R' else 'R', drop=0.22)  # the other paw held before its shoulder as the trunk turns, low: the raking arm passes over it
            k = float(np.clip((fr - h0 + 4) / 4, 0.0, 1.0))  # the elbow's pole carried from out at its side to down and back as the paw comes level
            keys[f'hand{s}'], keys[f'elbow{s}'] = prev[f'hand{s}'], drawn[f'elbow{s}'] * (1 - k) + top[f'elbow{s}'] * k
            keys[f'hand{s}_rot'] = (40.0, 0.0, 0.0)
            target = centre(hit, fr) + [0.0, 0.04, 0.0] if fr >= h0 else np.array([0.55 * m_, 1.22, 0.4]) * (1 - (fr - h0 + 5) / 5) + (centre(hit, h0) * (fr - h0 + 5) / 5)
            prev = claw(mod, sk, keys, s, target)
            c.key(fr, ease='linear', **prev)
        over = dict(prev, **{f'hand{s}': np.array([-0.5 * m_, 1.12, 0.72 + FORE]), f'elbow{s}': np.array([0.6 * m_, -0.5, 0.4])})
        c.key(h1 + 3, ease='smooth', **over)  # carried back up over the other paw, not through it
        c.key(f, ease='smooth', **_after(b, s, mod, sk))
        for a in ('footL', 'footR'):
            c.plant(a, 0, f)
        c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
        return c.layer(reachable(mod, sk))
    return make


def _after(b, s, mod=None, sk=None):
    """Where a rake of the `s` paw ends: still reared, the paw carried through across its body."""
    m_ = 1.0 if s == 'L' else -1.0
    out = reared(b, hips_rot=(-26, -14 * m_, 0), spine=(4, -6 * m_, 0), chest=(4, -12 * m_, 0), neck=(24, 8 * m_, 0), jaw=(18, 0, 0))
    out[f'hand{s}'] = np.array([-0.12 * m_, 0.86, 0.74 + FORE])  # (to the middle and well ahead of the chest: carried further across, the next rake drew it back through the body)
    out[f'elbow{s}'] = np.array([0.6 * m_, -0.5, 0.4])  # (the elbow out to its own side and forward: the forearm runs before the chest, not into it)
    return out if mod is None else tucked(mod, sk, out, 'L' if s == 'R' else 'R')


hound_maul = _rake('hound_maul', 'R', 'carried')
hound_maul_2 = _rake('hound_maul_2', 'L', 'after')


def hound_pounce(sk, mod):
    m = GAME['moves']['hound_pounce']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = base(sk, mod)
    c = Clip('hound_pounce', f, base=b)
    rest = carried(b)
    hl, hr, fl, fr_ = (np.asarray(b[k], float) for k in ('handL', 'handR', 'footL', 'footR'))
    c.key(0, **rest)
    crouch = dict(rest, hips=(0.0, -0.14, -0.08), hips_rot=(4, 0, 0), chest=(4, 0, 0), neck=(-4, 0, 0), head=(4, 0, 0), jaw=(8, 0, 0),
                  earL=(26, 0, 0), earR=(26, 0, 0), **wings(lift=24, sweep=10, fan=6), tail1=(8, 0, 0))
    crouch['footL'], crouch['footR'] = fl + [0.0, 0.0, 0.06], fr_ + [0.0, 0.0, 0.06]
    c.key(26, ease='smooth', **crouch)  # low, gathered, the wings raised
    c.key(w0 - 2, ease='smooth', **dict(crouch, hips=(0.0, -0.16, -0.1), jaw=(26, 0, 0)))
    flight = dict(rest, hips=(0.0, 0.02, 0.06), hips_rot=(-3, 0, 0), chest=(-2, 0, 0), neck=(-2, 0, 0), head=(6, 0, 0), jaw=(42, 0, 0),
                  earL=(30, 0, 0), earR=(30, 0, 0), **wings(lift=-30, sweep=-6, fan=-10), tail1=(-10, 0, 0), tail2=(-6, 0, 0))
    flight['handL'], flight['handR'] = hl + [0.03, 0.4, 0.42], hr + [-0.03, 0.38, 0.44]  # the forepaws and the chest leading
    flight['handL_rot'] = flight['handR_rot'] = (-30.0, 0.0, 0.0)
    flight['footL'], flight['footR'] = fl + [0.0, 0.24, -0.34], fr_ + [0.0, 0.22, -0.36]  # the hind legs thrown out behind
    flight['footL_rot'] = flight['footR_rot'] = (70.0, 0.0, 0.0)
    c.key(w0 + 2, ease='out', **dict(flight, **wings(lift=-38, sweep=-2)))  # the wings thrust down once at the take-off
    c.key(h0, ease='smooth', **flight)
    c.key(h1 - 3, ease='smooth', **dict(flight, hips=(0.0, -0.02, 0.06), **wings(lift=-4, sweep=10, fan=10)))
    land = dict(rest, hips=(0.0, -0.08, -0.02), hips_rot=(8, 0, 0), chest=(4, 0, 0), jaw=(30, 0, 0), **wings(lift=-14, sweep=4))
    land['handL'], land['handR'] = hl + [0.02, 0.0, 0.1], hr + [-0.02, 0.0, 0.1]  # down on its forefeet, as the worry begins
    c.key(w1 + 2, ease='in', **land)
    c.key(f, ease='smooth', **land)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 4)
    return c.layer(reachable(mod, sk))


SHUT = wings(lift=14, sweep=26, reach=26, fan=58, twist=-10)  # half shut, the wrists forward: no point of them past 0.9 m of its axis


def hound_wings(sk, mod):
    m = GAME['moves']['hound_wings']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = base(sk, mod)
    c = Clip('hound_wings', f, base=b)
    rest = carried(b)
    hl, hr, fl, fr_ = (np.asarray(b[k], float) for k in ('handL', 'handR', 'footL', 'footR'))
    c.key(0, **rest)
    low = dict(rest, hips=(0.0, -0.06, 0.0), neck=(-6, 0, 0), jaw=(10, 0, 0))
    for at, top in ((6, 9), (20, 23)):  # two beats on the spot: the wings up and over, then down hard
        c.key(at, ease='smooth', **dict(low, **wings(lift=34, sweep=6, fan=-6)))
        c.key(at + 7, ease='in', **dict(low, hips=(0.0, -0.02, 0.0), **wings(lift=-34, sweep=-8, fan=-14)))
    c.key(34, ease='smooth', **dict(low, hips=(0.0, -0.12, -0.04), hips_rot=(4, 0, 0), **wings(lift=20, sweep=12)))
    stoop = dict(rest, hips=(0.0, 0.04, 0.1), hips_rot=(4, 0, 0), chest=(2, 0, 0), neck=(-6, 0, 0), head=(6, 0, 0), jaw=(36, 0, 0), earL=(34, 0, 0), earR=(34, 0, 0),
                 tail1=(-6, 0, 0), tail2=(-4, 0, 0), **SHUT)
    stoop['handL'], stoop['handR'] = hl + [0.0, 0.42, 0.06], hr + [0.0, 0.42, 0.06]  # the forelegs folded up under the chest
    stoop['handL_rot'] = stoop['handR_rot'] = (100.0, 0.0, 0.0)
    stoop['footL'], stoop['footR'] = fl + [0.0, 0.3, -0.3], fr_ + [0.0, 0.3, -0.32]  # the hind legs trailed
    stoop['footL_rot'] = stoop['footR_rot'] = (80.0, 0.0, 0.0)
    c.key(w0 + 2, ease='out', **stoop)
    c.key(h0, ease='smooth', **stoop)
    c.key(h1, ease='smooth', **dict(stoop, hips=(0.0, 0.03, 0.12), head=(4, 0, 0)))
    land = dict(rest, hips=(0.0, -0.1, -0.04), hips_rot=(6, 0, 0), jaw=(22, 0, 0), **wings(lift=-20, sweep=-4, fan=-6))
    c.key(h1 + 10, ease='in', **land)
    c.key(h1 + 26, ease='smooth', **dict(land, hips=(0.0, -0.05, 0.0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 2)
    return c.layer(reachable(mod, sk))


def blows():
    return (hound_maul, hound_maul_2, hound_pounce, hound_wings)
