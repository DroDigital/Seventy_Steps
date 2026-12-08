"""
Lilith's workings (their numbers data/bossMovesMiddle.ts; her table docs/CREATURE_REVIEWS.md §19, decided 2026-12-07 and re-staged
2026-12-08), each on its move's frames. The tale's: "the insane titter"; "the thing tittered and pawed at the bedding"; the hymn "Gorgo,
Mormo, thousand-faced moon"; "forming at once into a ceremonial procession"; "Somewhere dark sticky water was lapping at onyx piers";
she "swam into sight, scrambled ashore". Every motion here is invented, fitting (the sheet). The curse: the right hand clutched to her
breast and a clot of her own glow flung from the palm (`lilith_curse`). The hymn: her arms raised as it is sung to her, the head back,
and both palms brought down before her as it goes out (`lilith_hymn`). The summons: crouched, tittering, pawing at the floor
(`summon`). The step: down into the black water and up behind you (`lilith_step`). The rite: drawn up tall, the arms opened, one
insolent stride (`lilith_rite`). The waters: crouched at the edge, the hands in the water, stirring it (`lilith_waters`), and she bursts
up out of it (`_burst`). What she looses leaves her palm where the simulation looses it (check.py LOOSES).
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

from biped_blow import place, reachable
from keykit import Clip

from lilith_blows import carried, hooked
from lilith_clips import FEET, GAME, titter

MOVES = GAME['moves']


def loose_at():
    return np.array([0.0, GAME.get('aim') or GAME['height'] * 0.6, GAME['radius'] + 0.3])


def planted(c, f):
    for a in FEET:
        c.plant(a, 0, f)


def _opened(s):
    return {'curl' + s: (0.0,), 'f1' + s: (0.0, 0.0, 0.0), 'thumb' + s: (0.0,)}


def _flung(c, mod, sk, drawn, s, back, at, after):
    """From `drawn` (the palm at `back`), the `s` palm flung open through the place the simulation looses on frame `at`, and on to `after`."""
    x = 1.0 if s == 'L' else -1.0
    release, back = loose_at(), np.asarray(back, float)
    for fr in range(at - 4, at + 1):
        go = (fr - at + 4) / 4
        keys = dict(drawn, hips=(0.0, -0.06, 0.06 + 0.06 * go), hips_rot=(8 + 4 * go, (12 - 26 * go) * x, 0), chest=(6 + 6 * go, (16 - 30 * go) * x, 0),
                    neck=(-8, (-8 + 14 * go) * x, 0), head=(-12, (-10 + 16 * go) * x, 0), **{'elbow' + s: (0.8 * x, -0.4, -0.2 + 0.4 * go)})
        keys.update({k: (float(np.asarray(drawn[k])[0]) * (1 - go),) for k in ('curl' + s, 'thumb' + s)})
        out = place(mod, sk, keys, s, 'palm' + s, back + (release - back) * go, lean=0.25)
        c.key(fr, ease='linear', **out)
    c.key(at + 7, ease='out', **place(mod, sk, dict(out, chest=(8, -18 * x, 0), **_opened(s)), s, 'palm' + s, after))
    return out


def lilith_curse(sk, mod):
    m = MOVES['lilith_curse']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('lilith_curse', f, base=b)
    r = carried(b)
    c.key(0, **r)
    clutch = dict(r, hips_rot=(4, 8, 0), chest=(6, 10, 0), neck=(-6, -4, 0), head=(-10, -6, 8), curlR=(70,), thumbR=(40,), f1R=(10, 0, 0), elbowR=(-0.4, -0.9, -0.1))
    clutch = place(mod, sk, clutch, 'R', 'palmR', [0.02, 1.26, 0.3])
    clutch = place(mod, sk, clutch, 'L', 'palmL', [0.44, 1.04, 0.06])  # the left out at her side, clear of the turning trunk  # the right hand clutched to her breast: the glow gathered in it
    c.key(14, ease='smooth', **clutch)
    c.layer(titter(10, at - 8, size=7.0, beats=5.0))
    drawn = dict(clutch, hips=(0.0, -0.06, 0.06), hips_rot=(8, 12, 0), chest=(6, 16, 0), neck=(-8, -8, 0), head=(-12, -10, 0), elbowR=(-0.4, -0.9, -0.1))
    c.key(19, ease='smooth', **place(mod, sk, dict(drawn), 'R', 'palmR', [-0.2, 1.3, 0.3]))  # (out from her breast)
    drawn = place(mod, sk, drawn, 'R', 'palmR', [-0.4, 1.36, 0.12])  # drawn back by her shoulder
    c.key(at - 10, ease='smooth', **drawn)
    _flung(c, mod, sk, drawn, 'R', [-0.4, 1.36, 0.12], at, [-0.1, 1.0, 0.66])
    c.key(at + 26, ease='smooth', **dict(r, head=(-8, 6, 10)))
    c.key(f, ease='smooth', **r)
    c.mark(loose=at, cry=at - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def lilith_hymn(sk, mod):
    m = MOVES['lilith_hymn']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('lilith_hymn', f, base=b)
    r = carried(b)
    c.key(0, **r)
    high = dict(r, hips=(0.0, 0.03, -0.02), spine=(-6, 0, 0), chest=(-14, 0, 0), neck=(-8, 0, 0), head=(-20, 0, 0), jaw=(10, 0, 0),
                elbowL=(0.6, 0.2, -0.6), elbowR=(-0.6, 0.2, -0.6), wristL=(-30, 0, 0), wristR=(-30, 0, 0), **_opened('L'), **_opened('R'))
    high = place(mod, sk, high, 'L', 'palmL', [0.42, 2.06, 0.12])
    high = place(mod, sk, high, 'R', 'palmR', [-0.42, 2.06, 0.12])  # her arms raised as the hymn is sung to her, the face up to it

    def sway(fr, ch):  # swaying to it
        if 14 <= fr <= at - 8:
            env = min(1.0, (fr - 14) / 6.0, (at - 8 - fr) / 6.0)
            k = (fr - 14) / 30.0
            ch.add('hips_rot', (0.0, 0.0, env * 6.0 * sin(tau * k)))
            ch.add('chest', (0.0, env * 5.0 * sin(tau * k + 0.6), env * 5.0 * sin(tau * k)))
            ch.add('head', (0.0, 0.0, env * 8.0 * sin(tau * k + 1.0)))
    c.key(18, ease='smooth', **high)
    c.key(at - 10, ease='smooth', **dict(high, head=(-22, 0, 0)))
    c.layer(sway)
    down = dict(high, hips=(0.0, -0.04, 0.06), spine=(4, 0, 0), chest=(8, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0), elbowL=(0.8, -0.4, -0.2), elbowR=(-0.8, -0.4, -0.2),
                wristL=(0, 0, 0), wristR=(0, 0, 0))
    release = loose_at()
    for fr in range(at - 6, at + 1):  # both palms brought down before her: the hymn goes out in a fan
        go = (fr - at + 6) / 6
        keys = place(mod, sk, down, 'R', 'palmR', np.array([-0.42, 2.06, 0.12]) + (release - [-0.42, 2.06, 0.12]) * go, lean=0.2)
        keys = place(mod, sk, keys, 'L', 'palmL', np.array([0.42, 2.06, 0.12]) + (release + [0.3, 0.0, -0.06] - [0.42, 2.06, 0.12]) * go)
        c.key(fr, ease='linear', **keys)
    spread = place(mod, sk, dict(down, chest=(6, 0, 0)), 'L', 'palmL', [0.6, 1.0, 0.44])
    c.key(at + 8, ease='out', **place(mod, sk, spread, 'R', 'palmR', [-0.6, 1.0, 0.44]))
    c.key(at + 28, ease='smooth', **dict(r, head=(-6, -6, -8)))
    c.key(f, ease='smooth', **r)
    c.mark(loose=at, cry=at - 30)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def _squat(mod, sk, b, depth=0.36):
    """Crouched low on her haunches, the knees out, the long arms down between them."""
    keys = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    keys.update(hips=(0.0, -depth, -0.06), hips_rot=(26, 0, 0), spine=(10, 0, 0), chest=(12, 0, 0), neck=(-14, 0, 0), head=(-18, 0, 0),
                kneeL=(0.55, 0, 1), kneeR=(-0.55, 0, 1), elbowL=(0.7, -0.3, -0.4), elbowR=(-0.7, -0.3, -0.4))
    keys = place(mod, sk, keys, 'L', 'palmL', [0.4, 0.08, 0.42])
    return place(mod, sk, keys, 'R', 'palmR', [-0.4, 0.08, 0.42])  # (outside the knees)


def summon(sk, mod):
    m = MOVES['summon']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    c = Clip('summon', f, base=b)
    r = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(0, **r)
    low = _squat(mod, sk, b, 0.3)
    c.key(16, ease='smooth', **low)
    for i, fr in enumerate(range(20, at + 12, 8)):  # pawing at the floor, the right claw dragged back toward her
        k = 1 if i % 2 == 0 else 0
        keys = dict(low, head=(-18, 8 * (1 if i % 2 else -1), 12 * (1 if i % 2 else -1)), **hooked('R', curl=30.0))
        c.key(fr, ease='smooth', **place(mod, sk, keys, 'R', 'clawR', [-0.4, 0.06, 0.6 - 0.22 * k]))
    c.layer(titter(18, at + 18, size=12.0, beats=10.0))
    c.key(at + 26, ease='smooth', **dict(low, head=(-24, -6, -10)))
    c.key(f, ease='smooth', **r)
    c.mark(cry=at)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def lilith_step(sk, mod):
    m = MOVES['lilith_step']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    c = Clip('lilith_step', f, base=b)
    r = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(0, **r)
    low = _squat(mod, sk, b, 0.42)
    c.key(at - 4, ease='in', **dict(low, head=(-6, 0, 0)))  # down into the black water
    c.key(at + 4, ease='smooth', **dict(low, head=(-20, 0, 0)))
    c.key(f, ease='out', **r)  # and up behind you
    c.mark(cast=at)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def lilith_rite(sk, mod):
    m = MOVES['lilith_rite']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('lilith_rite', f, base=b)
    foot = np.asarray(b['footR'], float)
    r = dict(carried(b), footR=foot)
    c.key(0, **r)
    tall = dict(r, hips=(0.0, 0.04, 0.0), spine=(-6, 0, 0), chest=(-12, 0, 0), neck=(4, 0, 0), head=(6, 0, 8), elbowL=(0.6, -0.6, -0.2), elbowR=(-0.6, -0.6, -0.2),
                **_opened('L'), **_opened('R'))
    tall = place(mod, sk, tall, 'L', 'palmL', [0.64, 1.08, 0.24])
    tall = place(mod, sk, tall, 'R', 'palmR', [-0.64, 1.08, 0.24])  # drawn up tall, the arms opened low and wide, the face down its nose at you
    c.key(at - 20, ease='smooth', **tall)
    c.key(at - 8, ease='smooth', **dict(tall, hips=(0.03, 0.05, 0.02), hips_rot=(-2, 0, 6), footR=foot + [0.0, 0.1, 0.18]))
    c.key(at, ease='in', **dict(tall, hips=(0.0, 0.0, 0.16), hips_rot=(0, -8, 0), chest=(-10, 8, 0), footR=foot + [0.0, 0.0, 0.4]))  # one insolent stride
    c.key(at + 30, ease='smooth', **dict(tall, hips=(0.0, 0.0, 0.16), hips_rot=(0, -8, 0), chest=(-10, 8, 0), head=(4, 8, 12), footR=foot + [0.0, 0.0, 0.4]))
    c.key(at + 42, ease='smooth', **dict(r, hips=(0.02, 0.03, 0.06), footR=foot + [0.0, 0.08, 0.2]))
    c.key(f - 8, ease='smooth', **r)
    c.key(f, ease='smooth', **r)
    c.mark(cast=at, land=at, cry=at - 20)
    for a in ('heelL', 'ballL'):
        c.plant(a, 0, f)
    for a in ('heelR', 'ballR'):
        c.plant(a, 0, at - 18)
        c.plant(a, at, at + 30)
        c.plant(a, f - 7, f)
    return c.layer(reachable(mod, sk))


def lilith_waters(sk, mod):
    m = MOVES['lilith_waters']
    f, (p0, p1) = m['frames'], m['pull']['window']
    b = mod.base(sk, hang=False)
    c = Clip('lilith_waters', f, base=b)
    r = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(0, **r)
    low = _squat(mod, sk, b, 0.4)
    low = place(mod, sk, dict(low, **_opened('L'), **_opened('R')), 'L', 'palmL', [0.44, 0.03, 0.58])
    low = place(mod, sk, low, 'R', 'palmR', [-0.44, 0.03, 0.58])  # crouched at the edge, the hands in the water
    c.key(p0 - 6, ease='smooth', **low)

    def stir(fr, ch):  # stirring it, drawing it toward her
        if p0 - 4 <= fr <= f:
            env = min(1.0, (fr - p0 + 4) / 6.0, (f - fr) / 8.0)
            k = (fr - p0) / 24.0
            ch.add('handL', (env * 0.04 * cos(tau * k), 0.0, env * 0.05 * sin(tau * k)))
            ch.add('handR', (-env * 0.04 * cos(tau * k + 1.2), 0.0, env * 0.05 * sin(tau * k + 1.2)))
            ch.add('head', (0.0, env * 6.0 * sin(tau * k * 0.5), env * 8.0 * sin(tau * k * 0.5)))
    c.layer(stir)
    c.key(f, ease='smooth', **dict(low, head=(-22, 0, 0)))
    c.mark(cast=p0)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def lilith_waters_burst(sk, mod):
    m, hit = MOVES['lilith_waters_burst'], MOVES['lilith_waters_burst']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('lilith_waters_burst', f, base=b)
    r = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    low = _squat(mod, sk, b, 0.4)
    low = place(mod, sk, dict(low, **_opened('L'), **_opened('R')), 'L', 'palmL', [0.44, 0.03, 0.58])
    low = place(mod, sk, low, 'R', 'palmR', [-0.44, 0.03, 0.58])
    c.key(0, **dict(low, head=(-22, 0, 0)))
    up = dict(r, hips=(0.0, 0.06, 0.0), spine=(-8, 0, 0), chest=(-16, 0, 0), neck=(-8, 0, 0), head=(-22, 0, 0), jaw=(22, 0, 0),
              elbowL=(0.6, 0.2, -0.6), elbowR=(-0.6, 0.2, -0.6), **hooked('L', 'R'))
    up = place(mod, sk, up, 'L', 'palmL', [0.56, 1.86, 0.14])
    up = place(mod, sk, up, 'R', 'palmR', [-0.56, 1.86, 0.14])  # up out of it, the arms flung high: the water bursts about her
    c.key(h0, ease='out', **up)
    c.key(h1 + 8, ease='smooth', **dict(up, head=(-16, 0, 6)))
    c.key(f, ease='smooth', **r)
    c.layer(titter(h1, h1 + 30, size=10.0, beats=6.0))
    c.mark(hit0=h0, hit1=h1, cry=h0)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def arts():
    return (lilith_curse, lilith_hymn, summon, lilith_step, lilith_rite, lilith_waters, lilith_waters_burst)
