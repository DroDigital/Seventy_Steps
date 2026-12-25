"""
The Thousand Young's blows of the maw and the tentacles, and its bray (docs/creature_models/thousand_young.md; their numbers
data/foeMovesGreater.ts), each on its move's frames, what strikes inside the game's hit sphere on every frame the simulation opens it
(check.py). The snap: the shoulders bunch back, then the blunt front darts in low and the hidden maw gapes and snaps shut. The lash: it
braces on all four legs, the four tentacles coil high and are thrown to its right; then they whip across its front from its right to its
left, the bulk twisting with them, and fall back. The ichor: it hunkers, heaves, and its front comes up as it retches the black gout from
its maw. The bray: all four hooves planted, the front lifted, the maw wide, the tentacles flung up and shaking.
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, ease
from keykit import Clip

from thousand_young_kit import GAME, all_tents, base, carried, lash, maw, reachable, tents, writhe


def young_snap(sk, mod):
    m = GAME['moves']['young_snap']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('young_snap', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    bunch = dict(rest, hips=(0.0, -0.04, -0.07), hips_rot=(3, 0, 0), chest=(-6, 0, 0), head=(-8, 0, 0), jaw=(4, 0, 0), **all_tents(lift=8, swing=-12, curl=6))
    c.key(12, ease='smooth', **bunch)  # the shoulders bunched back: its tell
    gape = dict(bunch, hips=(0.0, -0.05, 0.0), chest=(2, 0, 0), head=(-4, 0, 0), jaw=(30, 0, 0))
    c.key(h0 - 3, ease='smooth', **gape)
    prev = gape
    for fr in range(h0 - 1, h1 + 1):  # the front darts in low and the maw snaps shut, carried through the sphere a frame at a time
        go = ease((fr - h0 + 1) / (h1 - h0 + 1))
        keys = dict(rest, hips=(0.0, -0.05, 0.1 * go), hips_rot=(4 + 3 * go, 0, 0), chest=prev['chest'], head=prev['head'],
                    jaw=(30 - 28 * min(1.0, (fr - h0 + 1) / 3), 0, 0), **all_tents(lift=8 - 4 * go, swing=-12 + 18 * go, curl=6))
        prev = maw(mod, sk, keys, centre(hit, fr) + [0.0, 0.04, -0.1])
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 8, ease='smooth', **dict(prev, jaw=(8, 0, 0)))
    c.key(f, ease='smooth', **rest)
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, 0, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c.layer(reachable(mod, sk))


def young_lash(sk, mod):
    m = GAME['moves']['young_lash']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('young_lash', f, base=b)
    rest = carried(b)
    braced = dict(rest, hips=(0.0, -0.04, -0.02), hips_rot=(2, 0, 0), chest=(-2, 0, 0), head=(4, 0, 0), jaw=(6, 0, 0))
    c.key(0, **rest)
    c.key(10, ease='smooth', **braced)
    coiled = dict(braced, **tents(tentL=(30, -20, 24), tentR=(30, -20, 24), curlL=(20, 10, 16), curlR=(20, 10, 16)))
    c.key(22, ease='smooth', **dict(coiled, hips_rot=(2, -6, 0), chest=(-4, -8, 0)))  # the four tentacles coiling high: its tell
    thrown = dict(braced, hips_rot=(2, -6, -2), chest=(-2, -18, 0), head=(2, -8, 0), jaw=(14, 0, 0),
                  **tents(tentL=(30, -20, 24), tentR=(12, -50, -10), curlL=(20, 10, 16), curlR=(10, 20, 20)))  # the left still coiled
    c.key(h0 - 4, ease='smooth', **thrown)  # thrown to its right, the bulk turned with them
    thrown.update(tents(tentL=(30, -20, 24)))
    prev = thrown
    mid = (h0 + h1) // 2
    for fr in range(h0 - 2, h1 + 1):  # the whip across its front, from its right to its left: the right tentacle to the middle, the left on
        go = ease((fr - h0 + 2) / (h1 - h0 + 2))
        lean = np.sin(np.pi * go)  # the bulk heaved forward into the whip as it crosses the front
        keys = dict(prev, hips=(0.0, -0.04, -0.02 + 0.14 * lean), hips_rot=(2 + 4 * lean, -6 + 12 * go, -2 + 4 * go), chest=(-2 + 4 * lean, -18 + 36 * go, 0),
                    head=(2, -8 + 16 * go, 0))
        target = centre(hit, max(fr, h0))
        tuck = np.clip((fr - h0 + 2) / (mid - h0 + 2), 0.0, 1.0)  # the left curl drawn back out of the left tentacle's stroke
        keys.update(tents(curlL=(20 + 25 * tuck, 10 - 10 * tuck, 16 + 14 * tuck)))
        most = 40.0 if fr == h0 - 2 else 24.0  # the first frame turns toward the line, then the tentacles follow it: no snap
        if fr <= mid:  # the right whips in, the left held high across its front, cocked
            keys = lash(mod, sk, dict(keys, **tents(tentL=(30, -20, 24))), 'tentR', 'tipMidR', target + [0.0, 0.3, 0.0], most)
        else:  # the left whips on out to its left, the right left where its stroke ended
            keys = lash(mod, sk, keys, 'tentL', 'tipMidL', target + [0.0, 0.4, 0.0], most)
        prev = keys
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 10, ease='smooth', **dict(braced, hips_rot=(2, 4, 1), chest=(-2, 12, 0), **tents(tentL=(10, -30, 10), tentR=(16, -10, 10))))
    c.key(f, ease='smooth', **rest)
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, 10, f - 8)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c.layer(reachable(mod, sk))


def young_ichor(sk, mod):
    m = GAME['moves']['young_ichor']
    f, at = m['frames'], m['volley']['frame']
    b = base(sk, mod)
    c = Clip('young_ichor', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    low = dict(rest, hips=(0.0, -0.1, -0.04), hips_rot=(4, 0, 0), chest=(8, 0, 0), head=(12, 0, 0), jaw=(4, 0, 0), **all_tents(lift=-10, swing=10, curl=10))
    c.key(16, ease='smooth', **low)  # it hunkers low
    heave = dict(low, hips=(0.0, -0.12, -0.06), spine=(-6, 0, 0), chest=(14, 0, 0), head=(16, 0, 0), jaw=(10, 0, 0))
    c.key(28, ease='smooth', **heave)
    c.key(36, ease='smooth', **dict(low, spine=(4, 0, 0), jaw=(6, 0, 0)))  # the retching heave: its tell
    aim = np.array([0.0, GAME['aim'], GAME['radius'] + 0.3])
    lurch = {k: rest[k] + [0.0, 0.0, 0.16] for k in ('handL', 'handR', 'footL', 'footR')}  # it lurches a step forward as it retches
    up = maw(mod, sk, dict(rest, hips=(0.0, 0.0, 0.22), hips_rot=(-6, 0, 0), jaw=(40, 0, 0), **lurch, **all_tents(lift=12, swing=-8, curl=-8)), aim)
    c.key(at - 3, ease='out', **dict(up, jaw=(30, 0, 0)))
    c.key(at, ease='smooth', **up)  # the front up and the maw wide as the gout leaves it
    c.key(at + 8, ease='smooth', **dict(up, jaw=(34, 0, 0)))
    c.key(at + 20, ease='smooth', **dict(low, jaw=(16, 0, 0), **lurch))
    c.key(f, ease='smooth', **rest)
    for a in ('handL', 'handR', 'footL', 'footR'):
        c.plant(a, 0, 30)
        c.plant(a, at, at + 20)
    c.mark(loose=at, cry=28)
    return c.layer(reachable(mod, sk))


def young_bleat(sk, mod):
    m = GAME['moves']['young_bleat']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = base(sk, mod)
    c = Clip('young_bleat', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    planted = dict(rest, hips=(0.0, -0.04, -0.03), hips_rot=(2, 0, 0))
    c.key(12, ease='smooth', **dict(planted, chest=(4, 0, 0), head=(6, 0, 0)))
    swell = dict(planted, hips=(0.0, -0.02, -0.06), hips_rot=(-5, 0, 0), spine=(-3, 0, 0), chest=(-10, 0, 0), head=(-12, 0, 0), jaw=(10, 0, 0),
                 **all_tents(lift=10, curl=10))
    c.key(s0 - 6, ease='smooth', **swell)  # the front lifted and the throat swelling: its tell
    cry = dict(swell, hips_rot=(-7, 0, 0), chest=(-14, 0, 0), head=(-18, 0, 0), jaw=(44, 0, 0), **tents(tentL=(18, -6, -20), tentR=(18, -6, -20), curlL=(30, -6, -20), curlR=(30, -6, -20)))
    c.key(s0, ease='out', **cry)  # it brays, the maw wide, the tentacles flung up

    def shake(fr, ch):
        if s0 <= fr <= s1:
            k = np.sin(np.pi * (fr - s0) / (s1 - s0))
            ch.add('head', (0.0, 3.0 * k * np.sin(fr * 1.3), 2.0 * k * np.sin(fr * 1.7)))
            writhe(ch, fr / 12.0, 6.0 * k, seed=1.3, cycles=1)
    c.key((s0 + s1) // 2, ease='smooth', **dict(cry, jaw=(40, 0, 0)))
    c.key(s1, ease='smooth', **dict(cry, head=(-16, 0, 0), jaw=(42, 0, 0)))
    c.key(s1 + 14, ease='smooth', **dict(swell, jaw=(14, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.layer(shake)
    for a in ('footL', 'footR'):
        c.plant(a, 0, f)
    for a in ('handL', 'handR'):  # (the forehooves come off the ground as the front lifts)
        c.plant(a, 0, s0 - 12)
        c.plant(a, s1 + 18, f)
    c.mark(cry=s0)
    return c.layer(reachable(mod, sk))


def blows():
    return (young_snap, young_lash, young_ichor, young_bleat)

