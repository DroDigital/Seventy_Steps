"""
The Hound's blows of the jaws and its bay (docs/CREATURE_REVIEWS.md §2, decided 2026-12-02; their numbers data/bossMovesFirst.ts), each on
its move's frames, the mouth inside the game's hit sphere on every frame the simulation opens it (check.py). The snap: the head drops
from its carriage and snaps forward at thigh height as the forequarters hop in; the second snap the same, the hop longer. The worry,
after the pounce's landing: the forefeet planted, one wrench of the head from its right to its left. The falling bite that ends the
maul: it falls forward out of the rear onto the prey, the bite landing low with the body's weight behind it, the top of the rear held
for its wind-up. The bay: all four feet planted, the head thrown back, the jaw wide and high, the wings dropping; no breath drawn.
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, ease
from keykit import Clip

from the_hound_kit import FORE, GAME, base, bite, carried, reachable, wings

REAR = dict(hips=(0.0, 0.02, 0.16), hips_rot=(-30, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(26, 0, 0), head=(8, 0, 0), jaw=(10, 0, 0))  # up on its hind legs


ELBOWS = dict(elbowL=np.array([0.6, 0.1, -0.8]), elbowR=np.array([-0.6, 0.1, -0.8]))  # the elbows' own poles (jointed.py's), where a clip that rears begins or ends carried: the rear's, held on, left the forelegs 2 degrees off it


def reared(b, **more):
    """Up on its hind legs, the forepaws drawn up before its chest, the wings thrown wide for its balance (the painted attack frame)."""
    out = dict(carried(b), **REAR, **wings(lift=-22, sweep=-6, fan=-10))
    out['handL'] = np.array([0.15, 0.82, 0.62 + FORE])
    out['handR'] = np.array([-0.15, 0.82, 0.62 + FORE])
    out['handL_rot'] = out['handR_rot'] = (60.0, 0.0, 0.0)
    out['elbowL'], out['elbowR'] = np.array([0.3, -0.8, -0.5]), np.array([-0.3, -0.8, -0.5])  # (reared, the elbows down: no flip as a paw crosses)
    out['tail1'], out['tail2'] = (-24.0, 0.0, 0.0), (-8.0, 0.0, 0.0)  # (raised clear of the hind legs as the trunk turns)
    return dict(out, **more)


def _snap(name, gather, drop):
    def make(sk, mod):
        m = GAME['moves'][name]
        f, hit = m['frames'], m['hit']
        h0, h1 = hit['window']
        w0, w1 = m['motion']['window']
        b = base(sk, mod)
        c = Clip(name, f, base=b)
        rest = carried(b)
        c.key(0, **rest)
        crouch = dict(rest, hips=(0.0, -0.05, -0.06), hips_rot=(5, 0, 0), chest=(3, 0, 0), neck=(-12, 0, 0), head=(-6, 0, 0), jaw=(4, 0, 0),
                      earL=(18, 0, 0), earR=(18, 0, 0), **wings(lift=10, sweep=8, fan=10))
        c.key(gather, ease='smooth', **crouch)
        open_ = dict(crouch, jaw=(38, 0, 0), neck=(-6, 0, 0), hips=(0.0, -0.04, 0.0))
        c.key(h0 - 4, ease='smooth', **open_)
        prev = open_
        for fr in range(h0 - 2, h1 + 1):  # the head drops and snaps: its mouth carried through the sphere a frame at a time
            go = ease((fr - h0 + 2) / (h1 - h0 + 2))
            keys = dict(rest, hips=(0.0, -0.03, 0.08 * go), hips_rot=(4 + 4 * go, 0, 0), chest=(3 + 3 * go, 0, 0), jaw=(38 - 34 * min(1.0, (fr - h0 + 2) / 3), 0, 0),
                        neck=prev['neck'], earL=(20, 0, 0), earR=(20, 0, 0), **wings(lift=-8 * go, sweep=12, fan=10))
            prev = bite(mod, sk, keys, centre(hit, fr) + [0.0, drop, -0.14])
            c.key(fr, ease='linear', **prev)
        c.key(h1 + 8, ease='smooth', **dict(prev, jaw=(14, 0, 0)))
        c.key(f, ease='smooth', **rest)
        hl, hr = rest['handL'], rest['handR']  # the forequarters hop in: the forepaws up and down again as the body is carried on
        c.key(w0, handL=hl, handR=hr)
        c.key((w0 + w1) // 2, ease='out', handL=hl + [0.0, 0.08, 0.04], handR=hr + [0.0, 0.07, 0.05])
        c.key(w1, ease='in', handL=hl, handR=hr)
        for a in ('footL', 'footR'):
            c.plant(a, 0, w0)
        c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
        return c.layer(reachable(mod, sk))
    return make


hound_snap = _snap('hound_snap', 20, 0.06)
hound_snap_2 = _snap('hound_snap_2', 8, 0.06)


def hound_worry(sk, mod):
    m = GAME['moves']['hound_worry']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('hound_worry', f, base=b)
    rest = carried(b)
    landed = dict(rest, hips=(0.0, -0.08, -0.02), hips_rot=(8, 0, 0), chest=(4, 0, 0), jaw=(30, 0, 0), **wings(lift=-14, sweep=4))
    landed['handL'] = np.asarray(b['handL']) + [0.02, 0.0, 0.1]
    landed['handR'] = np.asarray(b['handR']) + [-0.02, 0.0, 0.1]
    c.key(0, **landed)
    prev = bite(mod, sk, dict(landed, jaw=(40, 0, 0)), centre(hit, h0) + [0.12, 0.08, -0.16])
    c.key(h0 - 4, ease='smooth', **prev)  # the head to its right, low, the jaws wide
    for fr in range(h0, h1 + 1):  # one wrench, from its right to its left, the forefeet planted
        go = ease((fr - h0) / (h1 - h0))
        keys = dict(landed, hips_rot=(8, -6 + 12 * go, 0), chest=(4, -8 + 16 * go, 0), jaw=(8, 0, 0), neck=prev['neck'], **wings(lift=-14, sweep=4))
        prev = bite(mod, sk, keys, centre(hit, fr) + [0.0, 0.06, -0.12])
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 10, ease='smooth', **dict(prev, jaw=(26, 0, 0)))  # let go
    c.key(f, ease='smooth', **rest)
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, 0, h1 + 10)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c.layer(reachable(mod, sk))


def hound_maul_3(sk, mod):
    m = GAME['moves']['hound_maul_3']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = base(sk, mod)
    c = Clip('hound_maul_3', f, base=b)
    rest = carried(b)
    top = reared(b, jaw=(20, 0, 0))
    from the_hound_rear import _after  # (here: the rakes' module reads this one)
    c.key(0, **_after(b, 'L', mod, sk))  # as the second rake ends, still turned with it: the chain runs on without a seam
    c.key(8, ease='smooth', **top)  # square again on its hind legs
    c.key(w0 - 2, ease='smooth', **reared(b, hips=(0.0, 0.04, 0.12), hips_rot=(-34, 0, 0), neck=(20, 0, 0), jaw=(34, 0, 0)))  # the top of the rear held: its tell
    prev = None
    for fr in range(w0, h1 + 1):  # it falls forward onto the prey, the forepaws reaching down, the bite landing low
        go = ease((fr - w0) / (h0 - w0 + 1))
        keys = dict(rest, hips=(0.0, 0.04 - 0.12 * go, 0.12 + 0.1 * go), hips_rot=(-34 + 44 * go, 0, 0), chest=(4 * go, 0, 0), jaw=(34 if fr < h0 + 2 else 4, 0, 0),
                    neck=(20, 0, 0) if prev is None else prev['neck'], **wings(lift=-22 + 30 * go, sweep=-6 + 20 * go, fan=10 * go))
        for s, dx in (('L', 0.03), ('R', -0.03)):  # the forepaws carried from before its chest down to the ground ahead
            keys['hand' + s] = top['hand' + s] + (np.asarray(b['hand' + s]) + [dx, 0.0, 0.34] - top['hand' + s]) * go
            keys['hand' + s + '_rot'] = (60.0 * (1 - go), 0.0, 0.0)
        prev = bite(mod, sk, keys, centre(hit, fr) + [0.0, 0.1, -0.28] if fr >= h0 else np.array([0.0, 0.9 - 0.3 * go, 1.0]))
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 14, ease='smooth', **dict(prev, jaw=(18, 0, 0)))  # the weight on it
    c.key(f, ease='smooth', **dict(rest, **ELBOWS))
    c.mark(hit0=h0, hit1=h1, cry=w0 - 4)
    return c.layer(reachable(mod, sk))


def hound_bay(sk, mod):
    m = GAME['moves']['hound_bay']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = base(sk, mod)
    c = Clip('hound_bay', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    planted = dict(rest, hips=(0.0, -0.05, -0.02), hips_rot=(2, 0, 0))
    c.key(10, ease='smooth', **dict(planted, neck=(6, 0, 0), head=(4, 0, 0)))  # all four feet planted
    back = dict(planted, hips_rot=(2, 0, 0), neck=(-38, 0, 0), head=(-24, 0, 0), jaw=(6, 0, 0), **wings(lift=-10, sweep=-6))
    c.key(s0 - 4, ease='smooth', **back)  # the head going back (no breath: there are no lungs to fill)
    cry = dict(planted, hips_rot=(1, 0, 0), neck=(-50, 0, 0), head=(-30, 0, 0), jaw=(50, 0, 0), **wings(lift=-30, sweep=8, fan=-10))
    c.key(s0, ease='out', **cry)  # it bays, the jaws wide and high, the wings dropping
    c.key((s0 + s1) // 2, ease='smooth', **dict(cry, head=(-26, 4, 2), jaw=(46, 0, 0)))
    c.key(s1, ease='smooth', **dict(cry, head=(-28, -3, -2), jaw=(48, 0, 0)))
    c.key(s1 + 16, ease='smooth', **dict(back, jaw=(16, 0, 0)))
    c.key(f, ease='smooth', **rest)
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, 12, f - 6)
    c.mark(cry=s0)
    return c.layer(reachable(mod, sk))


def blows():
    return (hound_snap, hound_snap_2, hound_worry, hound_maul_3, hound_bay)
