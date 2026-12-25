"""
The Horror at Martin's Beach: its blows (their numbers data/bossMovesMiddle.ts; its table docs/CREATURE_REVIEWS.md §14, decided
2026-12-07), each on its move's frames, what strikes inside the game's hit sphere on every frame the simulation opens it (check.py).
The eye: "a single eye, equally alight": the fore-body lifted and held, the eye on what is before it. The rope: "irresistibly held in some
mysterious bondage to the hempen line": the head drawn back and the rope snapped taut from its mouth along the sand. The sweep: the head
and fore-body swung round through the shallows on the forelegs, from behind its right across before it to its left. The undertow: it
sinks and the water follows it down; the burst: it heaves back up out of the flood. The spray: "a cloudburst whose drenching violence":
reared into the rain, and the squall driven before its open mouth, across from its right to its left. The breaker: "a sort of stealthy,
deliberate, menacing ripple": reared, and brought down on the flood. Every pose and timing invented, fitting (the sheet).
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, polar
from keykit import Clip

from martins_beach_horror_clips import GAME, channels, pose, turned


def martin_eye(sk, mod):
    m = GAME['moves']['martin_eye']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = mod.base(sk)
    c = Clip('martin_eye', f, base=b)
    rest = channels(b)
    c.key(0, **rest)
    held = turned(mod, pose(rest, spine1=(-6, 0, 0), head=(2, 0, 0), jaw=(-4, 0, 0), gillL=(0, 10, 0), gillR=(0, -10, 0)), x=-4, lift=(0.0, 0.1, 0.0))
    c.key(s0 - 8, ease='smooth', **held)  # lifted, still, the eye on what is before it
    c.key(s1, ease='smooth', **dict(held, head=held['head'] + [1, 0, 0]))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=s0)
    return c


def martin_rope(sk, mod):
    m = GAME['moves']['martin_rope']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('martin_rope', f, base=b)
    rest = channels(b)
    c.key(0, **rest)
    back = turned(mod, pose(rest, spine1=(-10, 0, 0), head=(-12, 0, 0), jaw=(-4, 0, 0)), x=-6)
    c.key(h0 - 10, ease='smooth', **back)  # the head drawn back and up, the rope lifting off the sand
    for fr in range(h0 - 3, h1 + 1):
        go = min(1.0, (fr - h0 + 3) / 3)
        at = centre(hit, max(fr, h0)) + [0.0, 0.0, 0.6]
        keys = turned(mod, pose(rest, spine1=(6 * go, 0, 0), head=(8 * go, 0, 0), jaw=(-4, 0, 0)), x=3 * go)
        keys['rope'] = np.array([go, *at])
        c.key(fr, ease='linear', **keys)  # snapped forward: the rope taut along the sand
    c.key(h1 + 12, ease='smooth', **dict(rest, rope=np.array([0.3, *(centre(hit, h1) + [0.0, -1.0, 0.6])])))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def _swing(mod, rest, bearing, low):
    """The fore-body swung so that the head points `bearing` degrees to its right, brought down by `low` (0..1) toward the shallows."""
    keys = pose(rest, spine1=(10 * low, -0.16 * bearing, 0), head=(14 * low, -0.15 * bearing, 0), jaw=(16 * low, 0, 0))
    return turned(mod, keys, x=6 * low, y=-0.69 * bearing, lift=polar(bearing, 1.1 * low, 0.0))  # (lunging through the shallows after it)


def martin_sweep(sk, mod):
    m = GAME['moves']['martin_sweep']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    a0, a1 = hit['arc']
    b = mod.base(sk)
    c = Clip('martin_sweep', f, base=b)
    rest = channels(b)
    c.key(0, **rest)
    c.key(h0 - 16, ease='smooth', **_swing(mod, rest, a0 * 0.75, 0.4))  # gathered round to its right
    for fr in range(h0 - 4, h1 + 1):
        t = min(1.0, max(0.0, (fr - h0) / (h1 - h0)))
        bearing = a0 + (a1 - a0) * t if fr >= h0 else a0 * (0.75 + 0.25 * (fr - h0 + 4) / 4)
        c.key(fr, ease='linear', **_swing(mod, rest, bearing, 1.0))
    c.key(h1 + 8, ease='out', **_swing(mod, rest, a1 - 14, 0.7))  # carried on past
    c.key(h1 + 26, ease='smooth', **_swing(mod, rest, a1 * 0.4, 0.2))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c


def sunk(mod, rest):
    """Down under the flood, but for the top of the head: the undertow's end, the burst's beginning."""
    return turned(mod, pose(rest, spine1=(12, 0, 0), head=(6, 0, 0), jaw=(-4, 0, 0), gillL=(0, -4, 0), gillR=(0, 4, 0)), x=8, lift=(0.0, -2.9, 0.0))


def martin_undertow(sk, mod):
    m = GAME['moves']['martin_undertow']
    f, (p0, p1) = m['frames'], m['pull']['window']
    b = mod.base(sk)
    c = Clip('martin_undertow', f, base=b)
    rest = channels(b)
    c.key(0, **rest)
    c.key(p0 - 14, ease='smooth', **turned(mod, pose(rest, spine1=(-6, 0, 0), head=(-4, 0, 0), jaw=(14, 0, 0)), x=-4, lift=(0.0, 0.1, 0.0)))
    c.key(p0 + 16, ease='in', **sunk(mod, rest))  # it sinks, and the water follows it down
    c.key(p1 - 20, ease='smooth', **dict(sunk(mod, rest), head=sunk(mod, rest)['head'] + [-2, 0, 0]))
    c.key(f, ease='smooth', **sunk(mod, rest))
    c.mark(cast=p0)
    return c


def martin_undertow_burst(sk, mod):
    m = GAME['moves']['martin_undertow_burst']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('martin_undertow_burst', f, base=b)
    rest = channels(b)
    down = sunk(mod, rest)
    c.key(0, **down)
    c.key(h0 - 6, ease='in', **dict(down, root_at=down['root_at'] + [0.0, 0.6, 0.0]))
    up = turned(mod, pose(rest, spine1=(-12, 0, 0), head=(-10, 0, 0), jaw=(30, 0, 0), gillL=(0, 30, 0), gillR=(0, -30, 0)), x=-8, lift=(0.0, 0.3, 0.0))
    c.key(h0, ease='out', **up)  # it heaves back up out of the flood
    c.key(h1 + 6, ease='smooth', **dict(up, jaw=up['jaw'] - [10, 0, 0]))
    c.key(f - 20, ease='smooth', **turned(mod, pose(rest, spine1=(-2, 0, 0), jaw=(8, 0, 0)), x=-1))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0)
    return c


def martin_spray(sk, mod):
    m = GAME['moves']['martin_spray']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    a0, a1 = hit['arc']
    b = mod.base(sk)
    c = Clip('martin_spray', f, base=b)
    rest = channels(b)
    c.key(0, **rest)
    reared = turned(mod, pose(rest, spine1=(-12, -0.25 * a0, 0), head=(-14, -0.15 * a0, 0), jaw=(12, 0, 0)), x=-10, y=-0.5 * a0, lift=(0.0, 0.2, 0.0))
    c.key(h0 - 12, ease='smooth', **reared)  # reared into the rain at its right
    for fr in range(h0 - 4, h1 + 1):
        t = min(1.0, max(0.0, (fr - h0) / (h1 - h0)))
        bearing = a0 + (a1 - a0) * t if fr >= h0 else a0
        go = min(1.0, (fr - h0 + 4) / 4)
        keys = pose(rest, spine1=(8 * go, -0.25 * bearing, 0), head=(4 * go, -0.15 * bearing, 0), jaw=(30, 0, 0), gillL=(0, 20, 0), gillR=(0, -20, 0))
        c.key(fr, ease='linear', **turned(mod, keys, x=4 * go, y=-0.6 * bearing, lift=polar(bearing, 1.3 * go, 0.0)))  # the squall driven before its open mouth
    c.key(h1 + 10, ease='out', **turned(mod, pose(rest, spine1=(6, -0.25 * a1, 0), jaw=(16, 0, 0)), x=3, y=-0.6 * a1, lift=polar(a1, 0.8, 0.0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c


def martin_breaker(sk, mod):
    m = GAME['moves']['martin_breaker']
    f, at = m['frames'], m['wave']['frame']
    b = mod.base(sk)
    c = Clip('martin_breaker', f, base=b)
    rest = channels(b)
    c.key(0, **rest)
    high = turned(mod, pose(rest, spine1=(-12, 0, 0), head=(-8, 0, 0), jaw=(10, 0, 0)), x=-14, lift=(0.0, 0.5, 0.0))
    c.key(at - 20, ease='smooth', **high)  # reared high
    c.key(at - 11, ease='smooth', **dict(high, root_at=high['root_at'] + [0.0, 0.1, 0.0]))
    down = turned(mod, pose(rest, spine1=(14, 0, 0), head=(10, 0, 0), jaw=(-2, 0, 0)), x=12, lift=(0.0, -0.9, 0.2))
    c.key(at, ease='in', **down)  # brought down on the flood: the ripple goes out from it
    c.key(at + 20, ease='smooth', **down)
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 16)
    return c


def blows():
    return (martin_eye, martin_rope, martin_sweep, martin_undertow, martin_undertow_burst, martin_spray, martin_breaker)
