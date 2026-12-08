"""
Joseph Curwen's rites (their numbers data/bossMovesMiddle.ts; docs/CREATURE_REVIEWS.md §22, decided 2026-12-07 and re-staged
2026-12-08), each on its move's frames. The tale's: "nor Acids loth to burne"; "call up the Shape of any dead Ancestour from the Dust";
"Y'AI 'NG'NGAH" in "his deep, hollow voice"; "vague ground rumblings so marked that the candlesticks tottered"; his salts. Every motion
here is invented, fitting (the sheet). The flasks of acid: a flask taken from the coat's breast and thrown high from the right hand
(`curwen_salts`, five go). The pyre: both forefingers stabbed down at his sides, the fire running out from his feet (`curwen_pyre`). He
falls to his salts (`curwen_rise`), and stands up out of them beside you, the salts blown out about him (`curwen_dust`). The vaults: he
stamps (`curwen_vaults`). The invocation: the head back and both forefingers raised high, the jaw open on the Dragon's Head
(`curwen_invocation`). The summons: his left hand spread over a heap of salts, the right forefinger tracing over it, and both drawn up as
a dead man stands (`summon`).
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from biped_blow import place, reachable
from keykit import Clip

from joseph_curwen_arts import cabbala, carried, loose_at, planted, pointing
from joseph_curwen_clips import FEET, GAME


def words(f0, f1, size=6.0, beats=4.0):
    def say(fr, ch):
        if f0 <= fr <= f1:
            env = min(1.0, (fr - f0) / 4.0, (f1 - fr) / 6.0)
            ch.add('jaw', (env * (size * max(0.0, sin(tau * (fr - f0) / (f1 - f0) * beats)) + 3.0), 0.0, 0.0))
    return say


def curwen_salts(sk, mod):
    m = GAME['moves']['curwen_salts']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_salts', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    breast = dict(rest, chest=(4, 4, 0), head=(6, 0, 0), curlR=(50,), elbowR=(-0.9, -0.3, -0.1))
    c.key(12, ease='smooth', **place(mod, sk, breast, 'R', 'palmR', [0.04, 1.28, 0.36]))  # into the coat's breast for a flask
    drawn = dict(breast, chest=(2, -6, 0), elbowR=(-0.9, -0.3, -0.2))
    c.key(20, ease='smooth', **place(mod, sk, drawn, 'R', 'palmR', [-0.32, 1.18, 0.34]))  # (drawn out and clear of him)
    low = dict(rest, hips_rot=(2, -14, 0), chest=(2, -18, 0), neck=(0, 10, 0), head=(0, 12, 0), curlR=(75,), thumbR=(45,), elbowR=(-0.7, -0.4, -0.2))
    low = place(mod, sk, low, 'R', 'palmR', [-0.42, 0.98, -0.16])  # drawn back low by his hip
    low = place(mod, sk, dict(low, elbowL=(0.8, -0.4, -0.3)), 'L', 'palmL', [0.34, 0.96, 0.16])  # (the left clear of his side)
    c.key(at - 12, ease='smooth', **low)
    release = loose_at()
    for fr in range(at - 4, at + 1):  # swung up and over, underhand: thrown high
        go = (fr - at + 4) / 4
        keys = dict(low, hips=(0.0, -0.02, 0.08 * go), hips_rot=(4 * go, -14 + 18 * go, 0), chest=(2 + 6 * go, -18 + 20 * go, 0),
                    neck=(0, 10 - 10 * go, 0), head=(-6 * go, 12 - 12 * go, 0), curlR=(75 * (1 - go),), thumbR=(45 * (1 - go),))
        c.key(fr, ease='linear', **place(mod, sk, keys, 'R', 'palmR', np.array([-0.42, 0.98, -0.16]) + (release - [-0.42, 0.98, -0.16]) * go, lean=0.2))
    after = dict(rest, chest=(-6, 2, 0), head=(-12, 0, 0), curlR=(5,), thumbR=(5,), elbowR=(-0.7, -0.4, 0.1))
    c.key(at + 8, ease='out', **place(mod, sk, after, 'R', 'palmR', [-0.16, 1.78, 0.46]))  # the hand up after it, the face watching it fall
    c.key(at + 30, ease='smooth', **dict(rest, head=(-4, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def curwen_pyre(sk, mod):
    m = GAME['moves']['curwen_pyre']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_pyre', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    up = dict(rest, chest=(-4, 0, 0), head=(-6, 0, 0), elbowL=(0.6, 0.0, -0.6), elbowR=(-0.6, 0.0, -0.6), **pointing('L'), **pointing('R'))
    up = place(mod, sk, up, 'L', 'fingerL', [0.3, 1.66, 0.24])
    up = place(mod, sk, up, 'R', 'fingerR', [-0.3, 1.66, 0.24])  # both forefingers drawn up by his shoulders
    side = place(mod, sk, place(mod, sk, dict(up, chest=(0, 0, 0), head=(0, 0, 0)), 'L', 'fingerL', [0.4, 1.2, 0.26]), 'R', 'fingerR', [-0.4, 1.2, 0.26])
    c.key(12, ease='smooth', **side)  # (brought up out from his sides)
    c.key(at - 14, ease='smooth', **up)
    down = dict(rest, hips=(0.0, -0.05, 0.0), chest=(8, 0, 0), neck=(6, 0, 0), head=(14, 0, 0), elbowL=(0.9, -0.2, 0.0), elbowR=(-0.9, -0.2, 0.0),
                wristL=(30, 0, 0), wristR=(30, 0, 0), **pointing('L'), **pointing('R'))
    down = place(mod, sk, down, 'L', 'fingerL', [0.4, 0.72, 0.16])
    down = place(mod, sk, down, 'R', 'fingerR', [-0.4, 0.72, 0.16])  # and stabbed down at his sides: the fire runs out from his feet
    c.key(at, ease='in', **down)
    c.key(at + 26, ease='smooth', **dict(down, head=(10, 0, 0), chest=(5, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 3)
    planted(c, f)
    return c.layer(reachable(mod, sk))


LAID = {'tailF': (-70.0, 0.0, 0.0), 'tailFL': (-60.0, 0.0, 14.0), 'tailFR': (-60.0, 0.0, -14.0), 'tailL': (-20.0, 0.0, 20.0), 'tailR': (-20.0, 0.0, -20.0)}
# (no further: the breeches' outer faces ride the coat's columns a little, and laid further forward they drew the thighs into his arms)
HUNG = {k: (0.0, 0.0, 0.0) for k in LAID}  # the coat's front laid forward over his thighs as he sinks on his heels, and let fall as he rises


def _crouched(mod, sk, b):
    """Fallen to his salts: sunk on his heels, the trunk bowed over his knees, the hands to the floor before him, the coat over his knees."""
    keys = dict(carried(b), **LAID, hips=(0.0, -0.42, -0.06), hips_rot=(28, 0, 0), spine=(14, 0, 0), chest=(18, 0, 0), neck=(6, 0, 0), head=(4, 0, 0),
                kneeL=(0.3, 0, 1), kneeR=(-0.3, 0, 1), curlL=(20,), curlR=(20,), elbowL=(0.9, -0.3, 0.0), elbowR=(-0.9, -0.3, 0.0))
    keys = place(mod, sk, keys, 'L', 'palmL', [0.46, 0.08, 0.46])  # (the hands outside his knees, and the coat's front laid over them:
    return place(mod, sk, keys, 'R', 'palmR', [-0.46, 0.08, 0.46])  # hanging, it was caught under his thighs as he rose)


def curwen_rise(sk, mod):
    m = GAME['moves']['curwen_rise']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    c = Clip('curwen_rise', f, base=b)
    rest = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'], **HUNG)
    c.key(0, **rest)
    c.key(10, ease='smooth', **dict(rest, chest=(-4, 0, 0), head=(-10, 0, 0), jaw=(6, 0, 0), **pointing('L'), **pointing('R')))
    low = _crouched(mod, sk, b)
    reach = dict(low, hips=(0.0, -0.2, -0.03), hips_rot=(16, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), elbowL=(0.9, -0.3, 0.0), elbowR=(-0.9, -0.3, 0.0), **{k: tuple(0.5 * np.asarray(v)) for k, v in LAID.items()})
    reach = place(mod, sk, place(mod, sk, reach, 'L', 'palmL', [0.48, 0.5, 0.44]), 'R', 'palmR', [-0.48, 0.5, 0.44])
    c.key(at - 10, ease='in', **reach)  # (the hands put out before him, wide of his knees)
    c.key(at - 4, ease='out', **low)  # he falls to his salts
    c.key(f, ease='smooth', **dict(low, head=(10, 0, 0)))
    c.mark(cast=at)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def curwen_dust(sk, mod):
    m = GAME['moves']['curwen_dust']
    f, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_dust', f, base=b)
    rest = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'], **HUNG)
    low = _crouched(mod, sk, b)
    c.key(0, **dict(low, head=(10, 0, 0)))
    gather = dict(low, hips=(0.0, -0.36, -0.04), chest=(14, 0, 0), head=(0, 0, 0))
    gather = place(mod, sk, place(mod, sk, gather, 'L', 'palmL', [0.46, 0.1, 0.46]), 'R', 'palmR', [-0.46, 0.1, 0.46])
    c.key(h0 - 10, ease='smooth', **gather)
    flung = dict(rest, hips=(0.0, -0.02, 0.0), chest=(-8, 0, 0), neck=(-4, 0, 0), head=(-8, 0, 0), curlL=(0,), curlR=(0,), thumbL=(0,), thumbR=(0,),
                 elbowL=(0.6, -0.6, 0.0), elbowR=(-0.6, -0.6, 0.0))
    flung = place(mod, sk, flung, 'L', 'palmL', [0.66, 1.2, 0.16])
    flung = place(mod, sk, flung, 'R', 'palmR', [-0.66, 1.2, 0.16])  # he stands up out of them, the arms flung wide: they blow out
    rising = dict(low, hips=(0.0, -0.33, -0.05), hips_rot=(28, 0, 0), spine=(6, 0, 0), chest=(-2, 0, 0), neck=(-4, 0, 0), head=(-8, 0, 0),
                  curlL=(0,), curlR=(0,), thumbL=(0,), thumbR=(0,), elbowL=(0.6, -0.6, 0.0), elbowR=(-0.6, -0.6, 0.0))
    rising = place(mod, sk, place(mod, sk, rising, 'L', 'palmL', [0.66, 0.9, 0.26]), 'R', 'palmR', [-0.66, 0.9, 0.26])
    c.key(h0, ease='smooth', **rising)  # the arms flung wide as he begins to rise: the salts blow out about him
    half = {k: tuple(0.4 * np.asarray(v)) for k, v in LAID.items()}
    c.key(h1 + 12, ease='smooth', **dict(flung, hips=(0.0, -0.14, -0.04), hips_rot=(28, 0, 0), spine=(-6, 0, 0), chest=(-16, 0, 0), **half))
    c.key(h1 + 30, ease='smooth', **dict(flung, chest=(-4, 0, 0)))  # (and he stands slowly, the hips kept forward over the knees as
    # they come up, the trunk held up against them: the hips turned back first, his thighs came through the coat's front)
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def curwen_vaults(sk, mod):
    m = GAME['moves']['curwen_vaults']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_vaults', f, base=b)
    rest = carried(b)
    footR = np.asarray(b['footR'], float)
    c.key(0, **rest, footR=footR, footR_rot=b['footR_rot'], kneeR=b['kneeR'])
    raised = dict(rest, hips=(0.03, 0.0, 0.0), hips_rot=(0, 0, 4), chest=(-6, 0, -3), head=(-10, 0, 0), elbowL=(0.8, -0.4, -0.3), **pointing('L'))
    raised = place(mod, sk, raised, 'L', 'fingerL', [0.2, 1.6, 0.3])  # the left forefinger raised, the weight on the left foot
    c.key(at - 24, ease='smooth', **dict(raised, hips=(0.02, 0.0, 0.0)), footR=footR, footR_rot=b['footR_rot'], kneeR=b['kneeR'])
    c.key(at - 12, ease='smooth', **raised, footR=footR + [0.0, 0.22, 0.12], footR_rot=(-10, 0, 0), kneeR=(-0.3, 0, 1))  # the right foot drawn up
    c.key(at - 2, ease='in', **dict(raised, hips=(0.01, -0.04, 0.02), chest=(4, 0, -1), head=(4, 0, 0)), footR=footR, footR_rot=b['footR_rot'], kneeR=b['kneeR'])
    c.key(at, ease='out', **dict(raised, hips=(0.0, -0.06, 0.02), chest=(6, 0, 0), head=(8, 0, 0)), footR=footR, footR_rot=b['footR_rot'], kneeR=b['kneeR'])
    c.key(at + 24, ease='smooth', **dict(raised, head=(-4, 0, 0)), footR=footR, footR_rot=b['footR_rot'], kneeR=b['kneeR'])  # and stamped: the vaults shake
    c.key(f, ease='smooth', **rest, footR=footR, footR_rot=b['footR_rot'], kneeR=b['kneeR'])
    c.mark(cast=at, land=at - 2, cry=at)
    for a in ('heelL', 'ballL'):
        c.plant(a, 0, f)
    for a in ('heelR', 'ballR'):
        c.plant(a, 0, at - 24)
        c.plant(a, at - 2, f)
    return c.layer(reachable(mod, sk))


def curwen_invocation(sk, mod):
    m = GAME['moves']['curwen_invocation']
    f, (w0, w1) = m['frames'], m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_invocation', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    high = dict(rest, hips=(0.0, 0.0, -0.02), spine=(-4, 0, 0), chest=(-10, 0, 0), neck=(-10, 0, 0), head=(-26, 0, 0), elbowL=(0.6, 0.2, -0.6),
                elbowR=(-0.6, 0.2, -0.6), **pointing('L'), **pointing('R'))
    high = place(mod, sk, high, 'L', 'fingerL', [0.3, 2.12, 0.12])
    high = place(mod, sk, high, 'R', 'fingerR', [-0.3, 2.12, 0.12])  # the head back, both forefingers raised high
    side = dict(rest, elbowL=(0.8, -0.4, -0.3), elbowR=(-0.8, -0.4, -0.3), **pointing('L', 60.0), **pointing('R', 60.0))
    side = place(mod, sk, place(mod, sk, side, 'L', 'palmL', [0.4, 1.24, 0.22]), 'R', 'palmR', [-0.4, 1.24, 0.22])
    c.key(10, ease='smooth', **side)  # (brought up out at his sides)
    c.key(w0 - 6, ease='smooth', **high)
    c.key(w1, ease='smooth', **dict(high, head=(-28, 0, 0)))
    c.key(w1 + 20, ease='smooth', **dict(high, head=(-10, 0, 0), chest=(-4, 0, 0)))
    c.key(w1 + 30, ease='smooth', **side)  # (lowered out at his sides)
    c.key(f, ease='smooth', **rest)
    c.layer(words(w0, w1 + 4, size=14.0, beats=3.0))  # Y'AI 'NG'NGAH, deep and slow
    c.mark(cry=w0)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def summon(sk, mod):
    m = GAME['moves']['summon']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    c = Clip('summon', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    over = dict(rest, hips=(0.0, -0.06, 0.0), spine=(6, 0, 0), chest=(12, 0, 0), neck=(8, 0, 0), head=(18, 0, 0), curlL=(0,), thumbL=(0,), wristL=(-40, 0, 0),
                elbowL=(0.8, -0.4, -0.3), elbowR=(-0.8, -0.4, -0.3), **pointing('R'))
    over = place(mod, sk, over, 'L', 'palmL', [0.12, 0.98, 0.46])  # the left hand spread over the heap of salts
    over = place(mod, sk, over, 'R', 'fingerR', [-0.08, 1.04, 0.5])
    c.key(14, ease='smooth', **over)
    c.layer(cabbala(14, at - 4, hands=('R',)))  # the right forefinger tracing over them
    risen = dict(over, hips=(0.0, 0.0, 0.0), spine=(0, 0, 0), chest=(-2, 0, 0), neck=(0, 0, 0), head=(-4, 0, 0), wristL=(-60, 0, 0))
    risen = place(mod, sk, risen, 'L', 'palmL', [0.2, 1.4, 0.42])
    risen = place(mod, sk, risen, 'R', 'fingerR', [-0.14, 1.52, 0.42])  # and both drawn up: a dead man stands
    c.key(at + 8, ease='smooth', **risen)
    c.key(at + 22, ease='smooth', **dict(risen, head=(-2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.layer(words(at - 2, at + 26))
    c.mark(cry=at)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def rites():
    return (curwen_salts, curwen_pyre, curwen_rise, curwen_dust, curwen_vaults, curwen_invocation, summon)
