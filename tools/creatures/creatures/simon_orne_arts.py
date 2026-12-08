"""
Simon Orne's arts (their numbers data/bossMovesMiddle.ts; his table docs/CREATURE_REVIEWS.md §17, decided 2026-12-07), each on its move's
frames. The salts are the tale's ("the Saltes", the jars of "Custodes" and "Materia" on his burying ground); every motion of them is
invented, fitting (the sheet). His left hand goes across to the satchel at his right hip (Tripo hung it there) for what he throws, and
lets it go where the simulation looses it (check.py LOOSES): two small leaden jars thrown together (`orne_salts`); a handful of salts
flung from the palm in a fan, backhand, from his right across to his left (`orne_fan`, re-staged ¶: no bolts); three flasks thrown high,
underhand (`orne_flasks`). The summons: a jar's salts strewn on the ground before him in an arc, and the words said over them ("call up
the Shape of any dead Ancestour from the Dust"). The vanishing: he turns in on himself, is gone on the teleport's frame, and is there
again beside you in guard. The circle: "Orne formulae and diagrams": a figure drawn in the air with the sword's point, then the point
brought down, and the circle answers on the ground.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

from simon_orne_blows import aimed, guard, seeded
from simon_orne_clips import FEET, GAME

BAG = [-0.1, 1.0, 0.36]  # where the left hand takes from the satchel (its flap, at his right hip), reached round the coat's front
FORTH = [0.24, 1.1, 0.36]  # the left hand brought forward first, so it goes across before him and not through his thigh


def carried(b):
    return dict(held(b), sword=b['sword'])


def loose_at(mod):
    """Where the simulation looses a bolt (systems/projectiles.ts launch): before him at its aim's height."""
    g = GAME
    return np.array([0.0, g.get('aim') or g['height'] * 0.6, g['radius'] + 0.3])


def planted(c, f):
    for a in FEET:
        c.plant(a, 0, f)


RELEASE = dict(hips=(0.0, -0.04, 0.12), hips_rot=(6, -18, 0), spine=(4, -8, 0), chest=(8, -16, 0), neck=(-4, 10, 0), head=(-6, 12, 0))  # his trunk as a
# thing leaves his left hand: the left shoulder brought round and forward, the weight after it


def toward(keys, go, hand):
    """`keys` (a drawn pose) carried `go` of the way to the release: the trunk to RELEASE, the left hand's grip opening."""
    out = dict(keys)
    for k, v in RELEASE.items():
        a = np.asarray(keys.get(k, (0.0, 0.0, 0.0)), float)
        out[k] = a + (np.asarray(v, float) - a) * go
    out['curlL'], out['thumbL'] = (float(np.asarray(keys['curlL'])[0]) * (1 - go),), (float(np.asarray(keys['thumbL'])[0]) * (1 - go),)
    out['elbowL'] = np.asarray(keys['elbowL'], float) * (1 - go) + np.asarray(hand, float) * go
    return out


def _to_bag(mod, sk, rest, curl=10):
    keys = dict(rest, hips_rot=(6, -18, 0), spine=(8, -10, 0), chest=(12, -22, 0), neck=(4, 14, 0), head=(12, 10, 0), curlL=(curl,), thumbL=(20,),
                elbowL=(0.8, -0.5, 0.3), wristL=(0, 0, -30))
    return place(mod, sk, keys, 'L', 'palmL', BAG)


def to_bag(c, mod, sk, rest, at, hold, curl):
    """The left hand forward before him (on `at` // 2), across to the satchel (`at`), and the grip closed on what it takes (`hold`)."""
    forth = dict(rest, hips_rot=(3, -8, 0), spine=(4, -4, 0), chest=(6, -10, 0), neck=(2, 6, 0), head=(6, 4, 0), curlL=(10,), thumbL=(20,),
                 elbowL=(0.8, -0.5, 0.0), wristL=(0, 0, -20))
    c.key(at // 2, ease='smooth', **place(mod, sk, forth, 'L', 'palmL', FORTH))
    c.key(at, ease='smooth', **_to_bag(mod, sk, rest))
    c.key(hold, ease='smooth', **_to_bag(mod, sk, rest, curl=curl))


def aside(mod, sk, keys):
    """The left hand drawn out to his side, clear of the coat, on its way down from before him to where it hangs."""
    return place(mod, sk, dict(keys, wristL=(-10, 0, 0), elbowL=(0.8, -0.2, -0.5)), 'L', 'palmL', [0.36, 1.02, 0.18])


def _thrown(c, mod, sk, rest, at, back, after, curl_back=70):
    """The left hand drawn `back` (a point beside him), then thrown through the place a bolt leaves on frame `at`, on to `after`."""
    release = loose_at(mod)
    drawn = place(mod, sk, dict(rest, hips_rot=(2, 16, 0), spine=(2, 8, 0), chest=(-2, 18, 0), neck=(0, -10, 0), head=(0, -12, 0), curlL=(curl_back,),
                                thumbL=(40,), elbowL=(0.7, 0.3, -0.6)), 'L', 'palmL', back)
    c.key(at - 10, ease='smooth', **drawn)
    for fr in range(at - 4, at + 1):
        go = (fr - at + 4) / 4
        keys = toward(drawn, go, (0.7, 0.3, 0.4))
        c.key(fr, ease='linear', **place(mod, sk, keys, 'L', 'palmL', np.asarray(back) + (release - np.asarray(back)) * go))
    flung = dict(rest, hips_rot=(-2, -8, 0), spine=(-2, -4, 0), chest=(-4, -10, 0), neck=(0, 4, 0), head=(-4, 4, 0), curlL=(0,), thumbL=(0,),
                 elbowL=(0.5, -0.2, 0.6))
    c.key(at + 6, ease='out', **place(mod, sk, flung, 'L', 'palmL', after))


def orne_salts(sk, mod):
    m = GAME['moves']['orne_salts']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('orne_salts', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    to_bag(c, mod, sk, rest, 12, 20, 70)  # across to the satchel: two jars taken up together
    up = dict(rest, chest=(0, 6, 0), curlL=(70,), thumbL=(40,), elbowL=(0.8, -0.3, 0.2))
    c.key(25, ease='smooth', **place(mod, sk, up, 'L', 'palmL', [0.22, 1.28, 0.42]))  # up before him, and so back by his ear
    _thrown(c, mod, sk, rest, at, [0.42, 1.36, -0.1], [-0.12, 1.32, 0.82])  # drawn back by his ear, and thrown overhand at you
    c.key(at + 14, ease='smooth', **aside(mod, sk, dict(rest, head=(-2, 0, 0))))
    c.key(at + 22, ease='smooth', **dict(rest, head=(-2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 6)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def orne_fan(sk, mod):
    """¶ Re-staged (decided 2026-12-07): a handful of salts flung from the palm in a fan, each grain-cloud burning as it flies; no bolts."""
    m = GAME['moves']['orne_fan']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('orne_fan', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    to_bag(c, mod, sk, rest, 12, 22, 80)  # a handful of the salts
    low = dict(rest, hips=(0.0, -0.04, 0.0), hips_rot=(4, -18, 0), spine=(4, -10, 0), chest=(4, -20, 0), neck=(0, 12, 0), head=(4, 14, 0), curlL=(85,),
               thumbL=(50,), elbowL=(0.3, -0.5, 0.8), wristL=(0, 0, 30))
    c.key(at - 10, ease='smooth', **place(mod, sk, low, 'L', 'palmL', [-0.3, 1.0, 0.3]))  # gathered across his body, low
    release = loose_at(mod)
    low = place(mod, sk, low, 'L', 'palmL', [-0.3, 1.0, 0.3])
    for fr in range(at - 4, at + 1):
        go = (fr - at + 4) / 4
        keys = dict(toward(low, go, (0.7, -0.5, 0.8)), wristL=(0, 0, 30 - 50 * go))
        c.key(fr, ease='linear', **place(mod, sk, keys, 'L', 'palmL', np.array([-0.3, 1.0, 0.3]) + (release - [-0.3, 1.0, 0.3]) * go))
    spread = dict(rest, hips_rot=(0, 10, 0), chest=(-2, 14, 0), neck=(0, -8, 0), head=(-2, -8, 0), curlL=(0,), thumbL=(0,), elbowL=(0.8, -0.1, 0.4),
                  wristL=(0, 0, -30))
    c.key(at + 8, ease='out', **place(mod, sk, spread, 'L', 'palmL', [0.62, 1.2, 0.5]))  # flung open, backhand, across to his left
    c.key(at + 26, ease='smooth', **dict(rest, head=(-2, 0, 0), handL=np.asarray(b['handL']) + [0.06, 0.08, 0.1]))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def orne_flasks(sk, mod):
    m = GAME['moves']['orne_flasks']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('orne_flasks', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    to_bag(c, mod, sk, rest, 14, 24, 60)  # three flasks gathered in the long fingers
    out = dict(rest, curlL=(60,), thumbL=(40,), elbowL=(0.8, -0.3, 0.0))
    c.key(30, ease='smooth', **place(mod, sk, out, 'L', 'palmL', [0.32, 0.98, 0.32]))  # out before his left hip, and so back beside it
    low = dict(rest, hips=(0.0, -0.08, -0.02), hips_rot=(8, 4, 0), spine=(6, 2, 0), chest=(8, 6, 0), neck=(-2, -2, 0), head=(-6, -2, 0), curlL=(60,),
               thumbL=(40,), elbowL=(0.6, -0.4, -0.4))
    c.key(at - 10, ease='smooth', **place(mod, sk, low, 'L', 'palmL', [0.4, 0.8, -0.08]))  # swung back low beside his left hip
    release = loose_at(mod)
    low = place(mod, sk, low, 'L', 'palmL', [0.4, 0.8, -0.08])
    for fr in range(at - 4, at + 1):
        go = (fr - at + 4) / 4
        keys = toward(low, go, (0.6, -0.4, 0.5))
        c.key(fr, ease='linear', **place(mod, sk, keys, 'L', 'palmL', np.array([0.4, 0.8, -0.08]) + (release - [0.4, 0.8, -0.08]) * go))
    high = dict(rest, hips_rot=(-6, 0, 0), spine=(-4, 0, 0), chest=(-10, 0, 0), neck=(-4, 0, 0), head=(-16, 0, 0), curlL=(0,), thumbL=(0,), elbowL=(0.5, -0.4, 0.5))
    c.key(at + 8, ease='out', **place(mod, sk, high, 'L', 'palmL', [0.1, 1.62, 0.5]))  # thrown up, high, his regard after them
    c.key(at + 20, ease='smooth', **aside(mod, sk, dict(rest, head=(-6, 0, 0))))
    c.key(at + 30, ease='smooth', **dict(rest, head=(-6, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def summon(sk, mod):
    m = GAME['moves']['summon']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    c = Clip('summon', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    to_bag(c, mod, sk, rest, 10, 16, 60)  # a leaden jar
    bent = dict(rest, hips=(0.0, -0.12, -0.06), hips_rot=(14, 0, 0), spine=(10, 0, 0), chest=(14, 0, 0), neck=(6, 0, 0), head=(10, 0, 0), curlL=(40,),
                thumbL=(30,), wristL=(0, 0, 60), elbowL=(0.6, -0.4, 0.2))
    for k, fr in enumerate(range(20, at - 6, 4)):  # bent over, the jar tipped, its salts strewn in an arc on the ground before him
        a = -0.6 + 1.2 * k / max(1, (at - 26) // 4)
        c.key(fr, ease='smooth', **place(mod, sk, bent, 'L', 'palmL', [0.42 * sin(a) + 0.05, 0.72, 0.42 * cos(a) + 0.12]))
    words = dict(rest, chest=(-2, 0, 0), neck=(2, 0, 0), head=(8, 0, 0), curlL=(10,), thumbL=(10,), wristL=(-60, 0, 0), elbowL=(0.6, -0.4, -0.5))
    words = place(mod, sk, words, 'L', 'palmL', [0.18, 1.12, 0.38])  # upright again, the left hand open over them

    def say(fr, ch):  # the words over the salts
        if at - 4 <= fr <= at + 26:
            k = (fr - at + 4) / 30.0
            env = min(1.0, (fr - at + 4) / 4, (at + 26 - fr) / 6)
            ch.add('jaw', (env * (4.0 * max(0.0, sin(tau * k * 5.0)) + 2.0), 0.0, 0.0))
    c.key(at - 2, ease='smooth', **words)
    c.key(at + 28, ease='smooth', **dict(words, head=(4, 0, 0)))
    c.key(at + 34, ease='smooth', **aside(mod, sk, rest))
    c.key(f, ease='smooth', **rest)
    c.layer(say)
    c.mark(cry=at)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def orne_vanish(sk, mod):
    m = GAME['moves']['orne_vanish']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    c = Clip('orne_vanish', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    turned = dict(rest, hips=(0.0, -0.03, 0.0), hips_rot=(0, 16, 0), spine=(4, 6, 0), chest=(8, 10, 0), neck=(4, -6, 0), head=(14, -10, 0), curlL=(60,),
                  elbowL=(0.8, -0.5, 0.2))
    turned = place(mod, sk, turned, 'L', 'palmL', [0.22, 1.5, 0.42])  # the left arm drawn up across his face, turning in on himself
    c.key(at - 4, ease='smooth', **turned)
    c.key(at, ease='hold', **turned)
    g = guard(mod, sk, b)
    c.key(at + 5, ease='smooth', **place(mod, sk, dict(g, curlL=(30,), elbowL=(0.7, 0.2, -0.45)), 'L', 'palmL', [0.5, 1.18, 0.18]))
    c.key(at + 10, ease='smooth', **g)  # and there again, beside you, in guard (the game shows him gone through these frames)
    c.key(f, ease='smooth', **rest)
    c.mark(cry=at + 1)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def orne_circle(sk, mod):
    m = GAME['moves']['orne_circle']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('orne_circle', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    up = dict(rest, chest=(-2, 0, 0), neck=(0, 0, 0), head=(-4, 0, 0), elbowR=(-0.6, -0.8, 0.0))
    n, prev = 8, None
    for k in range(n + 1):  # a diagram drawn in the air before him with the sword's point: a ring, closed
        a = tau * k / n
        tip = [-0.2 + 0.2 * cos(a), 1.32 + 0.2 * sin(a), 1.28]
        prev = aimed(mod, sk, seeded(up, prev), tip, [0.0, 0.1, 1.0])
        c.key(6 + k * (at - 10) // n, ease='smooth', **prev)
    down = dict(rest, hips=(0.0, -0.05, 0.02), hips_rot=(6, 0, 0), spine=(4, 0, 0), chest=(8, 0, 0), neck=(2, 0, 0), head=(10, 0, 0), elbowR=(-0.6, -0.4, 0.3))
    c.key(at, ease='snap', **aimed(mod, sk, down, [-0.1, 0.05, 0.95], [0.0, -0.8, 0.5]))  # and the point brought down: the circle answers on the ground
    c.key(at + 24, ease='smooth', **aimed(mod, sk, down, [-0.1, 0.06, 0.95], [0.0, -0.8, 0.5]))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def arts():
    return (orne_salts, orne_fan, orne_flasks, summon, orne_vanish, orne_circle)
