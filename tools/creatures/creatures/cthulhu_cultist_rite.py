"""
The cultist's rite, its chain of three (docs/CREATURE_MODELS.md §8 to §10; data/foeMovesLesser.ts), turning as the ring turned "from
left to right" ("The Call of Cthulhu", II): a backhand blow of the right fist from its left round to its right, the trunk unwinding
after it; a blow back from its right round to its left, the trunk winding again; then it "leaped and twisted", off its feet across the
ground the game carries it over, and comes down on what is before it with the fist driven low. Each begins where the last left it, so a
chain played through runs on without a seam; the last goes home. The fist's knuckles are where the game wounds on every active frame
(check.py); it holds nothing (2026-12-04: the tale names no knife).
"""

from __future__ import annotations

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import centre, ease, held, polar, reachable
from keykit import Clip

from cthulhu_cultist_blows import SHOULDER, fist
from cthulhu_cultist_clips import GAME

GRIP = dict(curlR=(84,), thumbR=(48,))
_ENDS = {}  # each link's last key, which the next link begins on exactly


def _end(name, sk, mod):
    """The last key of the link `name` (made if it has not been)."""
    if name not in _ENDS:
        globals()[name](sk, mod)
    return _ENDS[name]


def _left(b):
    """Where the first blow leaves the fist and the second takes it up: across its body at its right, the trunk turned after it."""
    return dict(held(b), hips=(0.0, -0.03, 0.02), hips_rot=(2, -10, 0), spine=(2, -10, 0), chest=(6, -20, -2), neck=(0, 8, 0), head=(-2, 12, 0), jaw=(20, 0, 0),
                elbowR=(-0.8, -0.4, -0.4), handL=b['handL'] + [0.06, 0.06, 0.1], curlL=(46,), **GRIP)


def _right(b):
    """Where the second blow leaves the fist and the leap takes it up: across its body at its left, the trunk wound after it."""
    return dict(held(b), hips=(0.04, -0.04, 0.03), hips_rot=(3, 12, 0), spine=(3, 12, 0), chest=(8, 22, -4), neck=(0, -8, 0), head=(-2, -14, 2), jaw=(22, 0, 0),
                elbowR=(-0.5, -0.6, -0.6), handL=b['handL'] + [0.2, 0.1, -0.18], curlL=(52,), **GRIP)


def _cut(c, mod, sk, hit, h0, h1, start, end, wind, prev, sweep):
    """A blow through the sphere a frame at a time: from the key `prev` (keys `start`) toward its first point over `wind` frames, round
    the arc as the trunk turns from `start` to `end` by `sweep` degrees, the fist a little low and in at the arc's ends."""
    first = centre(hit, h0)
    from_tip = None
    for fr in range(h0 - wind, h1 + 1):
        go = ease((fr - h0 + wind) / (h1 - h0 + wind))
        keys = {k: np.asarray(start[k], float) + (np.asarray(end[k], float) - np.asarray(start[k], float)) * go for k in start}
        keys['hips_rot'] = keys['hips_rot'] + [0, sweep * 0.3 * (go - 0.5), 0]
        if fr < h0:
            if from_tip is None:
                from_tip = np.asarray(prev['_tip'], float)
            k = ease((fr - h0 + wind + 1) / (wind + 1))
            target = from_tip + (first - from_tip) * k
        else:
            p = (fr - h0) / (h1 - h0)
            target = centre(hit, fr) + [0.0, 0.06 * np.sin(np.pi * p) - 0.04, -0.05]
        prev = dict(fist(mod, sk, keys, target, toward=target - SHOULDER, lean=0.16, within=0.22, after=prev), _tip=target)
        c.key(fr, ease='linear', **{k: v for k, v in prev.items() if k != '_tip'})
    return prev


def cultist_rite(sk, mod):
    """The first: the fist drawn across to its left, the trunk wound after it, then swung backhand round to its right as it steps in."""
    m = GAME['moves']['cultist_rite']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('cultist_rite', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    wound = dict(rest, hips=(0.02, -0.03, -0.02), hips_rot=(0, 12, 0), spine=(-1, 12, 0), chest=(-4, 24, 4), neck=(0, -10, 0), head=(-4, -14, 2), jaw=(18, 0, 0),
                 elbowR=(-0.3, -0.7, -0.6), handL=b['handL'] + [0.1, 0.06, -0.06], curlL=(46,), **GRIP)
    tip = polar(-48, 0.68, 1.32)
    prev = dict(fist(mod, sk, wound, tip, toward=(0.8, 0.4, 0.3)), _tip=tip)
    c.key(h0 - 9, ease='out', **{k: v for k, v in prev.items() if k != '_tip'})
    prev = _cut(c, mod, sk, hit, h0, h1, dict(wound, hips_rot=(0, 16, 0), chest=(-2, 28, 4)), _left(b), 6, prev, -40)
    tail = dict(_left(b), hips_rot=(2, -12, 0), chest=(6, -24, -2))
    _ENDS['cultist_rite'] = fist(mod, sk, tail, polar(70, 0.8, 1.0), after=prev)
    c.key(f, ease='out', **_ENDS['cultist_rite'])
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=f - m['motion']['window'][1] - 1, roll=14, leave=0.5)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return c.layer(reachable(mod, sk))


def cultist_rite_2(sk, mod):
    """The second: from where the first left it at its right, swung back round to its left, the right foot stepping in."""
    m = GAME['moves']['cultist_rite_2']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('cultist_rite_2', f, base=b)
    tail = dict(_left(b), hips_rot=(2, -12, 0), chest=(6, -24, -2))
    prev = dict(_end('cultist_rite', sk, mod), _tip=polar(70, 0.8, 1.0))
    c.key(0, **{k: v for k, v in prev.items() if k != '_tip'})
    prev = _cut(c, mod, sk, hit, h0, h1, dict(tail, hips_rot=(2, -16, 0), chest=(4, -28, -2)), _right(b), 8, prev, 40)
    _ENDS['cultist_rite_2'] = fist(mod, sk, _right(b), polar(-60, 0.74, 0.96), after=prev)
    c.key(f, ease='out', **_ENDS['cultist_rite_2'])
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=f - m['motion']['window'][1] - 1, roll=14, leave=0.6)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c


def cultist_rite_3(sk, mod):
    """The last: from where the second left it, it sinks and gathers, the fist drawn up and back; it leaps, twisting, across the
    ground the game carries it over, and lands with the fist driven down and in, low, through the sphere; it rises, and goes home."""
    m = GAME['moves']['cultist_rite_3']
    f, hit = m['frames'], m['hit']
    (h0, h1), (w0, w1) = hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('cultist_rite_3', f, base=b)
    rest = held(b)
    prev = _end('cultist_rite_2', sk, mod)
    c.key(0, **prev)
    gather = dict(rest, hips=(0.0, -0.14, -0.06), hips_rot=(8, 4, 0), spine=(3, 4, 0), chest=(2, 8, 0), neck=(-6, -2, 0), head=(-14, -4, 0), jaw=(26, 0, 0),
                  elbowR=(-1.0, 0.1, -0.2), handL=b['handL'] + [0.08, 0.02, -0.12], curlL=(56,), wristR=(-40, 0, 0), **GRIP)
    up = lambda keys, at, wrist: dict(keys, wristR=wrist, handR=biped.shoulder(mod, sk, keys, 'R') + at)  # noqa: E731  the fist set from its shoulder
    wide = up(dict(gather, hips=(0.0, -0.06, -0.03), hips_rot=(4, 0, 0)), [-0.3, -0.12, 0.12], (0, 0, 0))  # (out round its side)
    c.key(4, ease='smooth', handR=(np.asarray(prev['handR'], float) + wide['handR']) / 2 + [-0.1, 0.0, 0.1])  # (wide of its chest and its locks)
    c.key(8, ease='smooth', **wide)
    c.key(w0 - 6, ease='smooth', **up(gather, [-0.22, -0.28, -0.16], (10, 0, 0)))  # the fist drawn back low at its hip
    crouch = dict(gather, hips=(0.0, -0.17, -0.07), hips_rot=(10, 6, 0))
    c.key(w0, ease='in', **up(crouch, [-0.22, -0.28, -0.2], (12, 0, 0)))

    def air(fr):
        """The body in the air, twisting, then down on what is before it."""
        fly = min(1.0, (fr - w0) / (w1 - w0))
        go = ease((fr - w0) / (h0 - w0))
        keys = dict(gather, hips=(0.0, -0.17 + 0.24 * np.sin(np.pi * fly) - 0.06 * fly, -0.07 + 0.16 * go), hips_rot=(10 + 4 * go, 6 - 16 * go, 0),
                    spine=(3 + 3 * go, 4 - 8 * go, 0), chest=(2 + 6 * go, 8 - 16 * go, 0), neck=(-6 + 4 * go, 0, 0), head=(-14 + 6 * go, 4 * go, 0),
                    jaw=(26 + 8 * go, 0, 0))
        keys['handL'] = biped.shoulder(mod, sk, keys, 'L') + [0.14, -0.4 + 0.12 * go, -0.12 + 0.2 * go]  # the left arm flung back for the leap, then out
        return keys
    over = w0 + 2  # (two keys on one frame snapped the forearm: the leap's hold and the thrust's start apart)
    c.key(over, ease='smooth', **up(air(over), [-0.22, -0.26, -0.1], (8, 0, 0)))  # held back at its hip through the leap
    strike = fist(mod, sk, air(h0), centre(hit, h0) + [-0.2, 0.2, -0.5], toward=(0.2, -0.4, 1.0))
    c.key(h0 - 2, ease='smooth', **fist(mod, sk, air(h0 - 2), centre(hit, h0) + [-0.2, 0.26, -0.72], after=strike, turn=False))  # the thrust begun, the wrist already set as it strikes
    for fr in range(h0, h1 + 1):  # driven down and in through the sphere, the wrist held
        target = centre(hit, fr) + [-0.2, 0.2 - 0.26 * (fr - h0) / (h1 - h0), -0.5 + 0.08 * (fr - h0) / (h1 - h0)]
        prev = fist(mod, sk, air(fr), target, after=strike, turn=False)
        c.key(fr, ease='linear', **prev)
    down = dict(gather, hips=(0.0, -0.2, 0.08), hips_rot=(14, -8, 0), spine=(6, -4, 0), chest=(8, -8, 0), neck=(-2, 0, 0), head=(-8, 4, 0), jaw=(20, 0, 0),
                handL=b['handL'] + [0.12, 0.12, 0.0])
    c.key(h1 + 10, ease='out', **fist(mod, sk, down, [0.02, 0.62, 0.9], after=prev, turn=False))
    c.key(h1 + 22, ease='smooth', **fist(mod, sk, dict(down, hips=(0.0, -0.08, 0.04), hips_rot=(10, -3, 0), chest=(10, -3, 0), head=(-4, 2, 0)), [-0.1, 0.95, 0.66],
                                          toward=(0.0, 0.3, 1.0), after=prev))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'L', lift=0.22, after=14, roll=22, leave=0.15)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 6)
    return c
