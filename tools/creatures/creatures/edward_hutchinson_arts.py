"""
Edward Hutchinson's arts (their numbers data/bossMovesMiddle.ts; his table docs/CREATURE_REVIEWS.md §18, decided 2026-12-07), each on its
move's frames. The tale's only light of his is "the lights seen from his windows were not always of the same colour"; every motion of
them is invented, fitting (the sheet): his lights leave his long hands where the simulation looses them (check.py LOOSES). A light
thrown from the right hand (`hutchinson_bolt`), then one of another colour from the left (`_bolt_2`); four lights flung from the right
hand in a fan, backhand (`hutchinson_fan`); both hands joined before him and opened, the ray going out from between the palms
(`hutchinson_ray`); the right hand carried round from his right to his left at arm's length, the light swept after it
(`hutchinson_arc`); both hands raised high and brought down, the castle's fire and stone falling (`hutchinson_castle`). The summons: "He
whome I call'd up": a leaden jar taken from the breast of the cloak and opened, the words said over it, and the dead man stands.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from biped_blow import held, place, polar, reachable
from keykit import Clip

from edward_hutchinson_clips import FEET, GAME


def carried(b):
    return dict(held(b))


def loose_at():
    g = GAME
    return np.array([0.0, g.get('aim') or g['height'] * 0.6, g['radius'] + 0.3])


def planted(c, f):
    for a in FEET:
        c.plant(a, 0, f)


def release_of(s):
    """His trunk as a light leaves his `s` hand: that shoulder brought round and forward, the weight after it."""
    x = 1.0 if s == 'L' else -1.0
    return dict(hips=(0.0, -0.04, 0.12), hips_rot=(6, -18 * x, 0), spine=(4, -8 * x, 0), chest=(8, -16 * x, 0), neck=(-4, 10 * x, 0), head=(-6, 12 * x, 0))


def toward(keys, go, s, elbow):
    """`keys` (a drawn pose) carried `go` of the way to the release of the `s` hand, its grip opening."""
    out = dict(keys)
    for k, v in release_of(s).items():
        a = np.asarray(keys.get(k, (0.0, 0.0, 0.0)), float)
        out[k] = a + (np.asarray(v, float) - a) * go
    out['curl' + s], out['thumb' + s] = (float(np.asarray(keys['curl' + s])[0]) * (1 - go),), (float(np.asarray(keys['thumb' + s])[0]) * (1 - go),)
    out['elbow' + s] = np.asarray(keys['elbow' + s], float) * (1 - go) + np.asarray(elbow, float) * go
    return out


def _thrown(c, mod, sk, rest, s, at, back, after, turn=1.0):
    """The `s` hand drawn `back`, thrown through the place a light leaves on frame `at`, opening, and on to `after`."""
    palm, curl, thumb, elbow = 'palm' + s, 'curl' + s, 'thumb' + s, 'elbow' + s
    x = 1.0 if s == 'L' else -1.0
    drawn = dict(rest, hips_rot=(2, 10 * x * turn, 0), chest=(-2, 14 * x * turn, 0), neck=(0, -8 * x * turn, 0), head=(0, -10 * x * turn, 0),
                 **{curl: (70,), thumb: (40,), elbow: (0.8 * x, -0.4, -0.4)})
    drawn = place(mod, sk, drawn, s, palm, back)
    c.key(at - 10, ease='smooth', **drawn)
    release = loose_at()
    for fr in range(at - 4, at + 1):
        go = (fr - at + 4) / 4
        keys = toward(drawn, go, s, (0.8 * x, -0.4, 0.2))
        c.key(fr, ease='linear', **place(mod, sk, keys, s, palm, np.asarray(back) + (release - np.asarray(back)) * go))
    opened = dict(rest, chest=(-3, -4 * x * turn, 0), **{curl: (0,), thumb: (0,), elbow: (0.6 * x, -0.4, 0.2)})
    out = place(mod, sk, opened, s, palm, after)
    c.key(at + 6, ease='out', **out)
    return out


_BETWEEN = {}


def _between(mod, sk, b):
    """Where the first light leaves him and the second begins: the right hand still out, the left drawn back by his ear."""
    if id(sk) not in _BETWEEN:
        keys = dict(carried(b), hips_rot=(2, 8, 0), chest=(-2, 12, 0), neck=(0, -6, 0), head=(0, -8, 0), curlR=(10,), curlL=(70,), thumbL=(40,),
                    elbowL=(0.8, -0.4, -0.4), elbowR=(-0.6, -0.4, 0.2))
        keys = place(mod, sk, keys, 'R', 'palmR', [-0.12, 1.24, 0.5])
        _BETWEEN[id(sk)] = place(mod, sk, keys, 'L', 'palmL', [0.36, 1.5, 0.0])
    return _BETWEEN[id(sk)]


def hutchinson_bolt(sk, mod):
    m = GAME['moves']['hutchinson_bolt']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('hutchinson_bolt', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(14, ease='smooth', **dict(rest, head=(-2, 0, 0), curlR=(50,)))  # the light gathered in the right hand
    _thrown(c, mod, sk, rest, 'R', at, [-0.36, 1.5, 0.0], [-0.12, 1.24, 0.6])
    c.key(f, ease='smooth', **_between(mod, sk, b))
    c.mark(loose=at, cry=at - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def hutchinson_bolt_2(sk, mod):
    m = GAME['moves']['hutchinson_bolt_2']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('hutchinson_bolt_2', f, base=b)
    rest = carried(b)
    start = _between(mod, sk, b)
    c.key(0, **start)
    release = loose_at()
    for fr in range(at - 4, at + 1):  # the second light, of another colour, from the left hand
        go = (fr - at + 4) / 4
        keys = toward(start, go, 'L', (0.8, -0.4, 0.2))
        c.key(fr, ease='linear', **place(mod, sk, keys, 'L', 'palmL', np.array([0.36, 1.5, 0.0]) + (release - [0.36, 1.5, 0.0]) * go))
    c.key(at + 6, ease='out', **place(mod, sk, dict(rest, chest=(-3, 4, 0), curlL=(0,), thumbL=(0,), elbowL=(0.6, -0.4, 0.2)), 'L', 'palmL', [0.12, 1.24, 0.6]))
    c.key(at + 26, ease='smooth', **dict(rest, head=(-2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 3)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def hutchinson_fan(sk, mod):
    m = GAME['moves']['hutchinson_fan']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('hutchinson_fan', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(16, ease='smooth', **dict(rest, curlR=(60,), head=(4, 0, 0)))
    across = dict(rest, hips_rot=(4, 6, 0), chest=(4, 8, 0), neck=(0, -10, 0), head=(4, -12, 0), curlR=(80,), thumbR=(40,), elbowR=(-0.9, -0.3, 0.2))
    c.key(at - 10, ease='smooth', **place(mod, sk, across, 'R', 'palmR', [-0.1, 1.2, 0.55]))  # the hand gathered across before him, low
    _thrown(c, mod, sk, rest, 'R', at, [-0.1, 1.2, 0.55], [-0.6, 1.24, 0.42], turn=-0.6)  # and flung open, backhand, to his right
    c.key(at + 26, ease='smooth', **dict(rest, head=(-2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def hutchinson_ray(sk, mod):
    m = GAME['moves']['hutchinson_ray']
    f, at = m['frames'], m['shot']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('hutchinson_ray', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    joined = dict(rest, chest=(2, 0, 0), neck=(4, 0, 0), head=(8, 0, 0), curlL=(40,), curlR=(40,), wristL=(0, 0, 40), wristR=(0, 0, -40),
                  elbowL=(0.8, -0.4, -0.3), elbowR=(-0.8, -0.4, -0.3))
    joined = place(mod, sk, joined, 'L', 'palmL', [0.09, 1.28, 0.34])
    joined = place(mod, sk, joined, 'R', 'palmR', [-0.09, 1.28, 0.34])  # the palms joined before his breast, the light between them
    c.key(24, ease='smooth', **joined)
    c.key(at - 6, ease='smooth', **dict(joined, chest=(-2, 0, 0), head=(0, 0, 0)))
    opened = dict(rest, hips=(0.0, -0.02, 0.03), chest=(-4, 0, 0), neck=(-2, 0, 0), head=(-2, 0, 0), curlL=(0,), curlR=(0,), wristL=(-20, 0, 20),
                  wristR=(-20, 0, -20), elbowL=(0.8, -0.4, 0.0), elbowR=(-0.8, -0.4, 0.0))
    opened = place(mod, sk, opened, 'L', 'palmL', [0.14, 1.24, 0.6])
    opened = place(mod, sk, opened, 'R', 'palmR', [-0.14, 1.24, 0.6])  # thrust out and opened: the ray goes out from between the palms
    c.key(at, ease='out', **opened)
    c.key(at + 18, ease='smooth', **dict(opened, chest=(-5, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 2)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def hutchinson_arc(sk, mod):
    m = GAME['moves']['hutchinson_arc']
    f, (s0, s1), (a0, a1) = m['frames'], m['sweep']['window'], m['sweep']['arc']
    b = mod.base(sk, hang=False)
    c = Clip('hutchinson_arc', f, base=b)
    rest = dict(carried(b), hangL=np.array(mod.HANG['L']))  # the left hand rides his shoulder as the trunk turns after the right
    c.key(0, **rest)
    out = dict(rest, curlR=(10,), thumbR=(10,), elbowR=(-0.7, -0.7, 0.2))
    for k, fr in enumerate(range(s0 - 12, s1 + 1, 4)):  # the right hand at arm's length, carried round from his right to his left
        t = min(1.0, max(0.0, (fr - s0) / (s1 - s0)))
        bear = a0 + (a1 - a0) * t
        turn = float(np.clip(-0.8 * bear, -34.0, 34.0))  # the trunk after the hand, so its sleeve hangs before him, not over his body
        keys = dict(out, hips_rot=(0, 0.4 * turn, 0), spine=(0, 0.2 * turn, 0), chest=(-2, 0.4 * turn, 0), neck=(0, -0.2 * turn, 0), head=(0, -0.2 * turn, 0))
        c.key(fr, ease='smooth' if k == 0 else 'linear', **place(mod, sk, keys, 'R', 'palmR', polar(bear, 0.74, 1.46)))
    c.key(s1 + 10, ease='smooth', **place(mod, sk, dict(out, chest=(-2, 0, 0)), 'R', 'palmR', [-0.08, 1.34, 0.56]))  # brought back before him
    c.key(s1 + 24, ease='smooth', **dict(rest, head=(-2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=s0, cry=s0 - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def hutchinson_castle(sk, mod):
    m = GAME['moves']['hutchinson_castle']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('hutchinson_castle', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    high = dict(rest, chest=(-8, 0, 0), neck=(-6, 0, 0), head=(-14, 0, 0), curlL=(10,), curlR=(10,), elbowL=(0.6, 0.2, -0.6), elbowR=(-0.6, 0.2, -0.6))
    high = place(mod, sk, high, 'L', 'palmL', [0.3, 1.98, 0.18])
    high = place(mod, sk, high, 'R', 'palmR', [-0.3, 1.98, 0.18])  # both hands raised high, the hood thrown back to the sky
    c.key(at - 14, ease='smooth', **high)
    down = dict(rest, hips=(0.0, -0.05, 0.02), chest=(6, 0, 0), neck=(4, 0, 0), head=(10, 0, 0), curlL=(70,), curlR=(70,), elbowL=(0.9, -0.3, 0.0),
                elbowR=(-0.9, -0.3, 0.0))
    down = place(mod, sk, down, 'L', 'palmL', [0.36, 0.98, 0.46])
    down = place(mod, sk, down, 'R', 'palmR', [-0.36, 0.98, 0.46])  # and brought down: the castle's fire and stone fall
    c.key(at, ease='smooth', **down)
    c.key(at + 24, ease='smooth', **dict(down, chest=(5, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 6)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def summon(sk, mod):
    m = GAME['moves']['summon']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    c = Clip('summon', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    breast = dict(rest, chest=(4, 0, 0), head=(8, 0, 0), curlR=(50,), elbowR=(-0.9, -0.3, -0.1))
    c.key(10, ease='smooth', **place(mod, sk, breast, 'R', 'palmR', [0.02, 1.3, 0.36]))  # into the breast of the cloak
    jar = dict(rest, chest=(4, 0, 0), neck=(2, 0, 0), head=(10, 0, 0), curlR=(70,), thumbR=(40,), curlL=(50,), wristR=(-30, 0, 0),
               elbowR=(-0.9, -0.3, 0.0), elbowL=(0.9, -0.3, 0.0))
    jar = place(mod, sk, jar, 'R', 'palmR', [-0.08, 1.24, 0.5])
    jar = place(mod, sk, jar, 'L', 'palmL', [0.03, 1.4, 0.48])  # the leaden jar held before him, the left hand on its lid
    c.key(20, ease='smooth', **jar)
    c.key(28, ease='smooth', **dict(jar, wristL=(0, 40, 0)))  # the lid turned off
    poured = dict(jar, hips=(0.0, -0.03, 0.0), chest=(2, 0, 0), head=(10, 0, 0), wristR=(-30, 0, -70), curlL=(10,), elbowR=(-0.9, -0.3, 0.0),
                  elbowL=(0.9, -0.3, 0.0))
    poured = place(mod, sk, poured, 'R', 'palmR', [-0.16, 1.22, 0.56])
    poured = place(mod, sk, poured, 'L', 'palmL', [0.3, 1.24, 0.48])  # tipped: the dust of the dead let fall before him
    c.key(at - 4, ease='smooth', **poured)

    def say(fr, ch):  # the words over it
        if at - 2 <= fr <= at + 28:
            k = (fr - at + 2) / 30.0
            env = min(1.0, (fr - at + 2) / 4, (at + 28 - fr) / 6)
            ch.add('jaw', (env * (4.0 * max(0.0, sin(tau * k * 5.0)) + 2.0), 0.0, 0.0))
    c.key(at + 28, ease='smooth', **dict(poured, head=(6, 0, 0), chest=(2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.layer(say)
    c.mark(cry=at)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def arts():
    return (hutchinson_bolt, hutchinson_bolt_2, hutchinson_fan, hutchinson_ray, hutchinson_arc, hutchinson_castle, summon)
