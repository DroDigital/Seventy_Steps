"""
Lilith's claws (their numbers data/bossMovesMiddle.ts; her table docs/CREATURE_REVIEWS.md §19, decided 2026-12-07), each on its move's
frames, what strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). The tale's: "the claw-mark on
Mrs. Suydam's throat could not have come from her husband's or any other human hand", and she "strode insolently bearing in its arms"
the corpse. How each is staged is invented, fitting (the sheet). The embrace: both long arms thrown wide, the titter, and she sweeps in
with the right claw across before her while the left waits wide on her other side, and both close at the throat (`lilith_embrace`).
The talons: the left claw raked across from her left to her right with a step in (`lilith_talons`), the right raked back (`_talons_2`).
The tear: down on her haunches, and a long low leap at the throat, both claws first (`lilith_tear`).
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, held, place, polar, reachable
from keykit import Clip

from lilith_clips import FEET, GAME, titter

MOVES = GAME['moves']


def carried(b):
    return dict(held(b, 'f1L', 'f1R'))


def hooked(*sides, curl=18.0):
    """The long fingers opened, the claws' tips hooked: what tears."""
    out = {}
    for s in sides:
        out.update({'curl' + s: (curl,), 'f1' + s: (24.0, 0.0, 0.0), 'thumb' + s: (6.0,)})
    return out


def _near(hit, fr, short):
    """The hit sphere's centre on frame `fr`, brought `short` metres back toward her: what a claw must reach to be inside it."""
    c = centre(hit, fr)
    flat = np.array([c[0], 0.0, c[2]])
    n = np.linalg.norm(flat)
    return c - flat / max(n, 1e-6) * short if n > short else c


def lilith_embrace(sk, mod):
    m, hit = MOVES['lilith_embrace'], MOVES['lilith_embrace']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('lilith_embrace', f, base=b)
    r = carried(b)
    c.key(0, **r)
    wide = dict(r, hips=(0.0, -0.03, -0.04), spine=(-4, 0, 0), chest=(-10, 0, 0), neck=(-6, 0, 0), head=(-10, 0, 0), jaw=(14, 0, 0),
                elbowL=(0.5, -0.5, -0.6), elbowR=(-0.5, -0.5, -0.6), **hooked('L', 'R'))
    wide = place(mod, sk, wide, 'L', 'clawL', [0.86, 1.42, 0.12])
    wide = place(mod, sk, wide, 'R', 'clawR', [-0.86, 1.42, 0.12])  # both long arms thrown wide: the tell
    c.key(18, ease='smooth', **wide)
    c.key(h0 - 6, ease='smooth', **dict(wide, chest=(-12, -8, 0), hips_rot=(0, -8, 0)))  # (turned to her right, whence the right claw comes)
    c.layer(titter(6, h0 - 8, size=10.0, beats=6.0))
    prev = wide
    short = (0.5, 0.45)[int(mod.STAGE[0])]  # (drawn up tall in her second phase, she leans further into the claw to reach it,
    dip = (0.0, -0.05)[int(mod.STAGE[0])]  # and sinks into the lunge, the knees bent, as low as her first phase's crouch)
    for fr in range(h0, h1 + 1):  # the right claw across before her, the left waiting wide on her left, the body turned after them
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.06 + dip, 0.1), hips_rot=(10, -10 + 26 * p, 0), spine=(8, 0, 0), chest=(10, -10 + 30 * p, 0), neck=(-10, 6 - 14 * p, 0),
                    head=(-12, 6 - 16 * p, 0), jaw=(16, 0, 0), elbowL=(0.6, -0.4, -0.4), elbowR=(-0.3, -0.8, -0.4), wristR=prev['wristR'], **hooked('L', 'R'))
        keys = place(mod, sk, keys, 'R', 'clawR', _near(hit, min(fr, h0 + 4), short), lean=0.7, within=-0.12)  # (the elbow kept bent: straight, it flips)
        prev = place(mod, sk, keys, 'L', 'clawL', polar(-50.0, 1.1, 1.16), lean=0.3)
        if fr == h0:  # (half way in from the wide arms, so the arm is not flung the last of it in one frame)
            way = (np.array([-0.86, 1.42, 0.12]) + _near(hit, h0, short)) / 2
            c.key(h0 - 3, ease='smooth', **place(mod, sk, dict(prev, elbowR=(-0.4, -0.7, -0.5)), 'R', 'clawR', way))
        c.key(fr, ease='linear', **prev)
    closed = dict(prev, hips=(0.0, -0.06 + dip, 0.12), hips_rot=(10, 6, 0), chest=(10, 8, 0), neck=(-12, -4, 0), head=(-14, -6, 0), jaw=(10, 0, 0),
                  elbowL=(0.8, -0.2, -0.3), elbowR=(-0.8, -0.2, -0.3), **hooked('L', 'R', curl=50.0))
    closed = place(mod, sk, closed, 'L', 'clawL', [0.12, 1.24, 0.74])
    closed = place(mod, sk, closed, 'R', 'clawR', [-0.12, 1.22, 0.72])  # and both close at the throat
    c.key(h1 + 8, ease='out', **closed)
    c.key(h1 + 22, ease='smooth', **dict(closed, head=(-8, 8, 10), jaw=(6, 0, 0)))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, cry=12)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def _rake(sk, mod, name, s, drawn_at, after):
    """One claw raked across with a step in, from where the arc begins to where it ends, the claws first, the face after it."""
    m, hit = MOVES[name], MOVES[name]['hit']
    f, (h0, h1), (a0, a1) = m['frames'], hit['window'], hit['arc']
    x, o = (1.0, 'R') if s == 'L' else (-1.0, 'L')
    b = mod.base(sk, hang=False)
    c = Clip(name, f, base=b)
    r = carried(b)
    c.key(0, **r)
    drawn = dict(r, hips=(0.0, -0.06, -0.02), hips_rot=(4, 14 * x, 0), chest=(4, 22 * x, 0), neck=(-6, -12 * x, 0), head=(-10, -14 * x, -6 * x), jaw=(10, 0, 0),
                 **{'elbow' + s: (0.6 * x, -0.2, -0.7)}, **hooked(s))
    drawn = place(mod, sk, drawn, s, 'claw' + s, drawn_at)  # drawn back to her side, low (the tell)
    drawn = place(mod, sk, drawn, o, 'palm' + o, [-0.46 * x, 1.06, 0.04])
    c.key(h0 - 7, ease='smooth', **drawn)
    prev = drawn
    for fr in (h0, (h0 + h1) // 2, h1):  # (three keys over the window: solved each frame the arm swung 65 degrees in one)
        p = (fr - h0) / max(1, h1 - h0)
        turn = 24 * x - 56 * x * p  # (a positive turn is toward her left: the trunk turned after the claw, so the arm need not swing across it)
        keys = dict(r, hips=(0.0, -0.08, 0.08), hips_rot=(10, turn * 0.6, 0), spine=(6, turn * 0.3, 0), chest=(8, turn, -4 * x), neck=(-8, -turn * 0.3, 0),
                    head=(-12, -turn * 0.4, 0), jaw=(14, 0, 0), **{'elbow' + s: (0.0 * x, -0.8, -0.5), 'wrist' + s: prev['wrist' + s]}, **hooked(s))
        keys = place(mod, sk, keys, s, 'claw' + s, _near(hit, fr, 0.48), lean=0.45, within=-0.08)  # (the elbow kept bent: straight, it flips)
        keys = place(mod, sk, keys, o, 'palm' + o, [-0.46 * x, 1.06, 0.04])  # the other hand kept out at her side, clear of the turning trunk
        prev = keys
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
    c.key(h1 + 3, ease='out', **place(mod, sk, dict(prev, chest=(10, -36 * x, -4 * x), hips_rot=(10, -20 * x, 0)), s, 'claw' + s, after))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], s, after=4)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c.layer(reachable(mod, sk))


def lilith_talons(sk, mod):
    return _rake(sk, mod, 'lilith_talons', 'L', [0.62, 1.0, -0.08], [-0.7, 0.98, 0.44])


def lilith_talons_2(sk, mod):
    return _rake(sk, mod, 'lilith_talons_2', 'R', [-0.62, 1.04, -0.02], [0.52, 1.0, 0.66])


def lilith_tear(sk, mod):
    m, hit = MOVES['lilith_tear'], MOVES['lilith_tear']['hit']
    f, (h0, h1), (g0, g1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('lilith_tear', f, base=b)
    stand = {k: np.asarray(b[k], float) for k in ('footL', 'footR')}
    r = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'], **stand)
    c.key(0, **r)
    low = dict(r, hips=(0.0, -0.32, -0.08), hips_rot=(30, 0, 0), spine=(10, 0, 0), chest=(14, 0, 0), neck=(-16, 0, 0), head=(-22, 0, 0), jaw=(12, 0, 0),
               kneeL=(0.4, 0, 1), kneeR=(-0.4, 0, 1), elbowL=(0.7, -0.3, -0.4), elbowR=(-0.7, -0.3, -0.4), **hooked('L', 'R'))
    low = place(mod, sk, low, 'L', 'clawL', [0.26, 0.16, 0.4])
    low = place(mod, sk, low, 'R', 'clawR', [-0.26, 0.16, 0.4])  # down on her haunches, the claws to the ground before her
    c.key(g0 - 8, ease='smooth', **low)
    c.layer(titter(4, g0 - 10, size=8.0, beats=5.0))
    reach = dict(r, hips=(0.0, -0.08, 0.2), hips_rot=(34, 0, 0), spine=(10, 0, 0), chest=(12, 0, 0), neck=(-16, 0, 0), head=(-22, 0, 0), jaw=(20, 0, 0),
                 elbowL=(0.7, -0.4, -0.2), elbowR=(-0.7, -0.4, -0.2), **hooked('L', 'R'))
    feet = {k: np.asarray(b[k], float) + [0.0, 0.16, -0.12] for k in ('footL', 'footR')}
    for fr in (g0, h0, h1):  # the long low leap at the throat, both claws first
        keys = place(mod, sk, reach, 'L', 'clawL', _near(hit, fr, 0.5) + [0.32, 0.08, 0.0])
        keys = place(mod, sk, keys, 'R', 'clawR', _near(hit, fr, 0.5) + [-0.32, 0.08, 0.0])
        keys.update(feet if fr in (h0, h1) else stand)
        c.key(fr, ease='out' if fr == g0 else 'linear', **keys)
        reach = keys
    landed = dict(low, hips=(0.0, -0.26, 0.04), head=(-16, 6, 10), jaw=(14, 0, 0))
    landed = place(mod, sk, landed, 'L', 'clawL', [0.3, 0.14, 0.6])
    landed = place(mod, sk, landed, 'R', 'clawR', [-0.2, 0.3, 0.66])
    c.key(g1 + 6, ease='in', **dict(landed, **stand))  # down on all fours over it
    c.key(g1 + 26, ease='smooth', **dict(landed, head=(-14, 8, 14)))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, leap=g0, land=g1, cry=g0)
    for a in FEET:
        c.plant(a, 0, g0 - 2)
        c.plant(a, g1 + 6, f)
    return c.layer(reachable(mod, sk))


def blows():
    return (lilith_embrace, lilith_talons, lilith_talons_2, lilith_tear)
