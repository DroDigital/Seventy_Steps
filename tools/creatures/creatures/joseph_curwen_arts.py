"""
Joseph Curwen's workings from his forefingers (their numbers data/bossMovesMiddle.ts; his table docs/CREATURE_REVIEWS.md §22, decided
2026-12-07), each on its move's frames. The tale's: "a series of cabbalistic motions with his forefingers", and "a great shaft of light
shooting into the sky"; the flight of what leaves them is invented, fitting (the sheet), as is every motion here. What he looses leaves
the forefinger's tip where the simulation looses it (check.py LOOSES). The formula: both forefingers raised and tracing before his
breast, then the right thrust out (`curwen_formula`). A fan flicked backhand from the right forefinger (`curwen_fan`), then from the left
(`_fan_2`). The echo: the right forefinger raised by his head, turning a small circle, then brought down at you (`curwen_echo`). The
lance: the right arm raised to the roof and brought down to point at you; the shaft comes down where it points (`curwen_lance`). The
scythe: both arms spread in a line and carried round, the shaft split in two and swept (`curwen_scythe`).
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

from biped_blow import held, place, polar, reachable
from keykit import Clip

from joseph_curwen_clips import FEET, GAME


def pointing(s, curl=85.0):
    """The `s` hand closed but for the forefinger, held straight (f1's pitch is laid on the hand's curl), the thumb over the others."""
    return {'curl' + s: (curl,), 'f1' + s: (-curl, 0.0, 0.0), 'thumb' + s: (45.0,)}


def carried(b):
    return dict(held(b, 'f1L', 'f1R'))


def loose_at():
    g = GAME
    return np.array([0.0, g.get('aim') or g['height'] * 0.6, g['radius'] + 0.3])


def planted(c, f):
    for a in FEET:
        c.plant(a, 0, f)


def release_of(s):
    """His trunk as a working leaves his `s` forefinger: that shoulder brought round and forward, the weight a little after it."""
    x = 1.0 if s == 'L' else -1.0
    return dict(hips=(0.0, -0.03, 0.1), hips_rot=(6, -16 * x, 0), spine=(4, -8 * x, 0), chest=(10, -16 * x, 0), neck=(-6, 10 * x, 0), head=(-6, 10 * x, 0))


def _flicked(c, mod, sk, rest, s, at, back, after, turn=1.0, hold=None):
    """The `s` forefinger drawn `back`, flicked through the place the working leaves on frame `at`, and on to `after`."""
    x = 1.0 if s == 'L' else -1.0
    hold = dict(hold or rest)
    drawn = dict(hold, hips_rot=(2, 10 * x * turn, 0), chest=(-2, 14 * x * turn, 0), neck=(0, -8 * x * turn, 0), head=(0, -10 * x * turn, 0),
                 **pointing(s), **{'elbow' + s: (0.8 * x, -0.4, -0.4)})
    drawn = place(mod, sk, drawn, s, 'finger' + s, back)
    c.key(at - 10, ease='smooth', **drawn)
    release, out = loose_at(), drawn
    for fr in range(at - 4, at + 1):
        go = (fr - at + 4) / 4
        keys = dict(drawn)
        for k, v in release_of(s).items():
            a = np.asarray(drawn.get(k, (0.0, 0.0, 0.0)), float)
            keys[k] = a + (np.asarray(v, float) - a) * go
        keys['elbow' + s] = np.asarray(drawn['elbow' + s], float) * (1 - go) + np.array([0.8 * x, -0.4, 0.2]) * go
        out = place(mod, sk, keys, s, 'finger' + s, np.asarray(back) + (release - np.asarray(back)) * go, lean=0.2)
        c.key(fr, ease='linear', **out)
    follow = dict(out, chest=(4, -6 * x * turn, 0), **pointing(s, 70.0))
    c.key(at + 6, ease='out', **place(mod, sk, follow, s, 'finger' + s, after))
    return out


def cabbala(f0, f1, hands=('L', 'R')):
    """The forefingers' small patient figures, laid on between frames `f0` and `f1`."""
    def trace(fr, ch):
        if f0 <= fr <= f1:
            env = min(1.0, (fr - f0) / 6.0, (f1 - fr) / 6.0)
            k = (fr - f0) / 30.0
            for i, s in enumerate(hands):
                ph = tau * k * 1.5 + 2.0 * i
                ch.add('wrist' + s, (env * 16.0 * sin(ph), env * 10.0 * cos(ph * 2.0), env * 12.0 * cos(ph)))
                ch.add('f1' + s, (env * 10.0 * max(0.0, sin(ph * 3.0)), 0.0, 0.0))
    return trace


def curwen_formula(sk, mod):
    m = GAME['moves']['curwen_formula']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_formula', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    up = dict(rest, chest=(2, 0, 0), head=(4, 0, 0), elbowL=(0.8, -0.4, -0.2), elbowR=(-0.8, -0.4, -0.2), **pointing('L'), **pointing('R'))
    up = place(mod, sk, up, 'L', 'fingerL', [0.2, 1.36, 0.44])
    up = place(mod, sk, up, 'R', 'fingerR', [-0.12, 1.44, 0.4])  # both forefingers raised before his breast
    c.key(10, ease='smooth', **up)
    c.key(at - 14, ease='smooth', **dict(up, head=(6, 2, 0)))
    c.layer(cabbala(8, at - 12))  # the formula traced in the air
    _flicked(c, mod, sk, rest, 'R', at, [-0.2, 1.5, 0.3], [-0.06, 1.2, 0.72], turn=0.6, hold=up)
    c.key(at + 22, ease='smooth', **dict(up, head=(0, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 3)
    planted(c, f)
    return c.layer(reachable(mod, sk))


_BETWEEN = {}


def _between(mod, sk, b):
    """Where the fan leaves his right forefinger and the second begins: the right arm out to his right, the left drawn back by his ear."""
    if id(sk) not in _BETWEEN:
        keys = dict(carried(b), hips_rot=(2, 8, 0), chest=(-2, 12, 0), neck=(0, -6, 0), head=(0, -8, 0), elbowL=(0.8, -0.4, -0.4), elbowR=(-0.7, -0.4, 0.2),
                    **pointing('L'), **pointing('R', 70.0))
        keys = place(mod, sk, keys, 'R', 'fingerR', [-0.5, 1.3, 0.5])
        _BETWEEN[id(sk)] = place(mod, sk, keys, 'L', 'fingerL', [0.3, 1.56, 0.06])
    return _BETWEEN[id(sk)]


def curwen_fan(sk, mod):
    m = GAME['moves']['curwen_fan']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_fan', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    ready = place(mod, sk, dict(rest, elbowL=(0.8, -0.4, -0.4), **pointing('L')), 'L', 'fingerL', [0.3, 1.5, 0.04])  # the left readied by his ear
    c.key(7, ease='smooth', **place(mod, sk, dict(ready), 'L', 'fingerL', [0.34, 1.16, 0.22]))  # (out from his side, and up)
    c.key(16, ease='smooth', **dict(ready, head=(4, 0, 0), **pointing('R', 60.0)))
    across = place(mod, sk, dict(ready, elbowR=(-0.8, -0.4, -0.2), **pointing('R', 60.0)), 'R', 'fingerR', [-0.12, 1.3, 0.46])
    c.key(at - 20, ease='smooth', **across)  # (brought up before him, clear of his breast)
    # drawn across to his left shoulder, and flicked open backhand out to his right
    _flicked(c, mod, sk, rest, 'R', at, [0.14, 1.42, 0.4], [-0.5, 1.3, 0.5], turn=-0.7, hold=ready)
    c.key(f, ease='smooth', **_between(mod, sk, b))
    c.mark(loose=at, cry=at - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def curwen_fan_2(sk, mod):
    m = GAME['moves']['curwen_fan_2']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_fan_2', f, base=b)
    rest = carried(b)
    start = _between(mod, sk, b)
    c.key(0, **start)
    release = loose_at()
    for fr in range(at - 4, at + 1):  # the left forefinger flicked down and across: four more
        go = (fr - at + 4) / 4
        keys = dict(start)
        for k, v in release_of('L').items():
            a = np.asarray(start.get(k, (0.0, 0.0, 0.0)), float)
            keys[k] = a + (np.asarray(v, float) - a) * go
        keys['elbowL'] = np.asarray(start['elbowL'], float) * (1 - go) + np.array([0.8, -0.4, 0.2]) * go
        c.key(fr, ease='linear', **place(mod, sk, keys, 'L', 'fingerL', np.array([0.3, 1.56, 0.06]) + (release - [0.3, 1.56, 0.06]) * go, lean=0.2))
    after = place(mod, sk, dict(rest, chest=(4, 6, 0), elbowL=(0.6, -0.4, 0.2), **pointing('L', 70.0)), 'L', 'fingerL', [0.46, 1.1, 0.5])
    c.key(at + 6, ease='out', **after)
    c.key(at + 26, ease='smooth', **dict(rest, head=(-2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 3)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def curwen_echo(sk, mod):
    m = GAME['moves']['curwen_echo']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_echo', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    high = dict(rest, chest=(-4, -6, 0), neck=(-2, 0, 0), head=(-6, 4, 0), elbowR=(-0.7, 0.0, -0.6), **pointing('R'))
    high = place(mod, sk, dict(high, elbowL=(0.8, -0.4, -0.3)), 'L', 'palmL', [0.32, 0.94, 0.14])  # (the left hand held clear of his side)
    c.key(6, ease='smooth', **place(mod, sk, dict(high, elbowR=(-0.8, -0.4, -0.3)), 'R', 'fingerR', [-0.42, 1.34, 0.22]))  # (up out at his side)
    c.key(14, ease='smooth', **place(mod, sk, high, 'R', 'fingerR', [-0.3, 1.86, 0.12]))  # the forefinger raised by his head

    def circle(fr, ch):  # turning a small circle in the air, as the sound turns about a vault
        if 14 <= fr <= at - 10:
            env = min(1.0, (fr - 14) / 5.0, (at - 10 - fr) / 5.0)
            ph = tau * (fr - 14) / 12.0
            ch.add('wristR', (env * 22.0 * sin(ph), 0.0, env * 22.0 * cos(ph)))
    c.layer(circle)
    _flicked(c, mod, sk, rest, 'R', at, [-0.3, 1.82, 0.14], [-0.1, 0.98, 0.66], turn=0.3, hold=high)  # and brought down at you
    c.key(at + 24, ease='smooth', **dict(rest, head=(-2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(loose=at, cry=at - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def curwen_lance(sk, mod):
    m = GAME['moves']['curwen_lance']
    f, at = m['frames'], m['shot']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_lance', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    rising = dict(rest, elbowR=(-0.8, -0.2, -0.3), elbowL=(0.8, -0.4, -0.3), **pointing('R'), **pointing('L', 60.0))
    rising = place(mod, sk, place(mod, sk, rising, 'R', 'fingerR', [-0.46, 1.42, 0.22]), 'L', 'palmL', [0.3, 1.0, 0.24])
    c.key(8, ease='smooth', **rising)  # (the arm swung up out at his side)
    raised = dict(rest, hips_rot=(0, -6, 0), chest=(-8, -6, 0), neck=(-6, 0, 0), head=(-18, 0, 0), elbowR=(-0.6, 0.2, -0.6), elbowL=(0.8, -0.4, -0.3),
                  **pointing('R'), **pointing('L', 60.0))
    raised = place(mod, sk, raised, 'R', 'fingerR', [-0.24, 2.2, 0.16])  # the right arm raised to the roof, the face after it
    raised = place(mod, sk, raised, 'L', 'palmL', [0.32, 1.06, 0.32])  # the left hand open before him, low
    c.key(20, ease='smooth', **raised)
    c.key(at - 8, ease='smooth', **dict(raised, head=(-20, 0, 0), chest=(-10, -6, 0)))
    aimed = dict(raised, hips=(0.0, -0.02, 0.06), hips_rot=(4, -10, 0), chest=(6, -12, 0), neck=(-2, 6, 0), head=(-2, 6, 0), elbowR=(-0.8, -0.4, 0.2))
    aimed = place(mod, sk, aimed, 'R', 'fingerR', polar(0.0, 0.86, 1.4), lean=0.15)  # brought down to point at you: the shaft comes where it points
    c.key(at, ease='in', **aimed)
    c.key(at + 20, ease='smooth', **dict(aimed, chest=(4, -10, 0)))
    c.key(at + 34, ease='smooth', **place(mod, sk, dict(rest, elbowL=(0.8, -0.4, -0.3)), 'L', 'palmL', [0.3, 0.94, 0.14]))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 2)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def curwen_scythe(sk, mod):
    m = GAME['moves']['curwen_scythe']
    f, (s0, s1), (a0, a1) = m['frames'], m['sweep']['window'], m['sweep']['arc']
    b = mod.base(sk, hang=False)
    c = Clip('curwen_scythe', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    out = dict(rest, elbowR=(-0.7, -0.7, 0.2), elbowL=(0.7, -0.7, -0.2), **pointing('R', 60.0), **pointing('L', 60.0))
    gather = dict(out, chest=(4, 0, 0), head=(6, 0, 0))
    gather = place(mod, sk, gather, 'R', 'fingerR', [-0.08, 1.36, 0.36])
    gather = place(mod, sk, gather, 'L', 'fingerL', [0.08, 1.36, 0.36])  # the forefingers together before him: the shaft gathered
    c.key(24, ease='smooth', **gather)
    c.key(s0 - 18, ease='smooth', **dict(gather, head=(2, 0, 0)))
    for k, fr in enumerate(range(s0 - 8, s1 + 1, 4)):  # spread in a line and carried round from his right to his left: the shaft split in two
        t = min(1.0, max(0.0, (fr - s0) / (s1 - s0)))
        bear = a0 + (a1 - a0) * t
        turn = float(np.clip(-0.5 * bear, -34.0, 34.0))
        keys = dict(out, hips_rot=(0, 0.4 * turn, 0), spine=(0, 0.25 * turn, 0), chest=(-4, 0.4 * turn, 0), neck=(0, -0.3 * turn, 0), head=(-2, -0.3 * turn, 0))
        keys = place(mod, sk, keys, 'R', 'fingerR', polar(bear, 0.82, 1.42))
        keys = place(mod, sk, keys, 'L', 'fingerL', polar(-100.0 - (a0 - bear) * 0.25, 0.8, 1.42))
        c.key(fr, ease='smooth' if k == 0 else 'linear', **keys)
    side = place(mod, sk, dict(out, chest=(-2, 0, 0)), 'L', 'fingerL', polar(-80.0, 0.7, 1.3))
    c.key(s1 + 8, ease='smooth', **place(mod, sk, side, 'R', 'fingerR', polar(-30.0, 0.7, 1.3)))  # the arms brought round out of the line
    c.key(s1 + 20, ease='smooth', **dict(gather, chest=(2, 0, 0)))
    c.key(s1 + 34, ease='smooth', **dict(rest, head=(-2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=s0, cry=s0 - 4)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def arts():
    return (curwen_formula, curwen_fan, curwen_fan_2, curwen_echo, curwen_lance, curwen_scythe)
