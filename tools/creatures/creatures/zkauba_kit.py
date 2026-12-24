"""
What Zkauba's clips are keyed with, whichever body he is in: a clip whose bones are drawn to the sizes it keys, the eases, and the clock that comes
for him (docs/creature_models/zkauba.md, Phase 19a).
"""

from __future__ import annotations

import json
import os
from math import cos, exp, pi, sin, tau

import numpy as np

import zkauba_clock as clock
from keykit import Clip

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))
LEAST = 1e-3


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def bump(v, lo, hi):
    """Nought outside [lo, hi], up to one and down again inside it, eased."""
    return sin(pi * smooth(lo, hi, v)) if lo < v < hi else 0.0


def held(v, lo, on, off, hi):
    """Nought before `lo` and after `hi`, one from `on` to `off`, eased between."""
    return smooth(lo, on, v) * (1.0 - smooth(off, hi, v))


def rung(f, beat=30.0, decay=12.0):
    """A jolt in something that hangs or gives, `f` frames since: about one at its first height, then past rest and back, less each time."""
    return float(1.35 * sin(tau * f / beat) * exp(-f / decay)) if f > 0.0 else 0.0


def after(f, n, by):
    """The frame `by` frames behind `f`, caught up as a clip of `n` ends: what follows late comes to rest with the rest."""
    return f - by * (1.0 - smooth(n - 14, n, f))


def path(*keys, ease='cr'):
    """A value led through `keys`, each (frame, value[, ease]): before the first and after the last it is held."""
    c = Clip('path', 1)
    for f, v, *own in keys:
        c.key(f, ease=own[0] if own else ease, v=np.atleast_1d(np.asarray(v, float)))
    return lambda f: c.at(f)['v']


def trail(c, stiff=0.20, damp=0.42, carried=True):
    """What only hangs on him comes after him: the coat's skirts, the muffler's ends, the wax and the hat, each on a spring of its own, driven by
    what this clip keys of his hips, his breast and his head (a clip's last keys are in it before this is called). `carried`: whether they
    feel the whole of him moved, too (not where he is only somewhere else the next frame)."""
    n, own = c.frames, c.layers
    c.layers = []
    rows = [c.at(f) for f in range(n + 1)]
    c.layers = own

    def lag(values, w, z):
        x, v, out = np.array(values[0], float), 0.0, []
        for t in values:
            for _ in range(2):  # (two steps a frame)
                v = v + 0.5 * (w * w * (np.asarray(t, float) - x) - 2.0 * z * w * v)
                x = x + 0.5 * v
            out.append(x - t)
        return np.array(out) * np.array([1.0 - smooth(n - 12, n, f) for f in range(n + 1)])[:, None]
    much = 1.0 if carried else 0.0
    hips = lag([r.v('hips') + much * r.v('root') for r in rows], stiff, damp)
    turn = lag([r.v('hips_rot') + much * r.v('root_rot') for r in rows], stiff, damp)
    breast = lag([r.v('hips_rot') + r.v('spine') + r.v('chest') for r in rows], 0.26, 0.38)
    head = lag([r.v('head') + r.v('neck') for r in rows], 0.34, 0.45)

    def after_him(f, ch):
        k = min(n, int(round(f)))
        ch.add('skirt', np.clip([260.0 * hips[k][2] - 0.5 * turn[k][0], 0.0, 260.0 * hips[k][0] + 0.5 * turn[k][2]], -34.0, 34.0))
        ch.add('flare', (min(16.0, 0.10 * abs(turn[k][1]) + 60.0 * max(0.0, hips[k][1])),))
        for s in 'LR':
            ch.add('muf' + s, np.clip(0.9 * breast[k], -30.0, 30.0))
        ch.add('mask', 0.55 * np.clip(head[k], -16.0, 16.0)).add('hat', 0.30 * np.clip(head[k], -20.0, 20.0))
    c.layer(after_him)
    return c


def turned(rest, h, point, palm):
    """Pitch, yaw and roll (rig.euler) of a hand that lies with its fingers along `point` and its palm toward `palm`; `rest`: its frame as it was made."""
    f = np.asarray(point, float) / np.linalg.norm(point)
    p = np.asarray(palm, float) - (np.asarray(palm, float) @ f) * f
    p = p / np.linalg.norm(p)
    a = np.cross(f, p) * (1.0 if h[-1] == 'R' else -1.0)
    m = np.stack([a, f, p], 1) @ rest
    return np.degrees([-np.arcsin(np.clip(m[1, 2], -1.0, 1.0)), np.arctan2(m[0, 2], m[2, 2]), np.arctan2(m[1, 0], m[1, 1])])


def drops(f, start, land, a, b, turn_a, turn_b):
    """What is let go of at `start` and is on the ground at `land`: where it is and how it is turned (the seven of a `<bone>_w`), thrown or dropped as its
    weight has it, with a last small settling."""
    a, b, turn_a, turn_b = (np.asarray(v, float) for v in (a, b, turn_a, turn_b))
    if f < start:
        return np.array([*a, *turn_a, 0.0])
    whole = (land - start) / 60.0
    t = min(1.0, (f - start) / (land - start))
    at = a + (b - a) * t
    up = (b[1] - a[1] + 4.9 * whole ** 2) / whole
    at[1] = a[1] + up * t * whole - 4.9 * (t * whole) ** 2 + 0.018 * bump(f, land, land + 9)
    turn = turn_a + (turn_b - turn_a) * (0.35 * t + 0.65 * t * t) + 5.0 * np.array([1.0, 0.0, -0.7]) * bump(f, land, land + 11)
    return np.array([*at, *turn, 1.0])


class Sized(Clip):
    """A clip whose last word is each bone's own swell (scales.py), from the sizes its groups are keyed at (`size_<group>`)."""

    groups: dict = {}
    seen: dict = {}  # (and what may be drawn small with its bones left where they are: `drawn_<name>`)

    def at(self, f):
        ch = super().at(f)
        for g, bones in self.groups.items():
            v = ch.get('size_' + g)
            if v is not None:
                v = np.maximum(np.broadcast_to(np.asarray(v, float).ravel(), (3,)) if np.size(v) == 1 else np.asarray(v, float), LEAST)
                for b in bones:
                    ch['scale_' + b] = v
        for g, bones in self.seen.items():
            v = ch.get('drawn_' + g)
            if v is not None:
                for b in bones:
                    ch['scale_' + b] = np.maximum(ch.v('scale_' + b, (1.0, 1.0, 1.0)) * float(np.ravel(v)[0]), LEAST)
        return ch


# -- the clock that comes for him ------------------------------------------------------------------------------------------------------------------

GROWN = np.array([1.52, clock.GROWN, 3.14])  # how it is drawn: 2.36 m tall, and wide and deep enough to go into
WITHIN = np.array([0.0, 0.0, -0.024 * clock.TALL * GROWN[2]])  # from the clock's foot to the middle of its hollow, where he stands in it
HANDS = (3.0, -1.7, 0.62, -7.0)  # degrees a frame each of the four hands goes round: "not in consonance with any time system known on this planet"
STARTS = (0.0, 95.0, 205.0, 310.0)


def goes(t, whole=0.0, of=1.0):
    """The clock's hands after `t` of its frames: each at its own pace, and one of them in jerks. `whole`: how much of the way they are brought
    round (0..1), so that after `of` frames of its own they stand again as they stood at first."""
    def at(t):
        turns = [a + r * t for a, r in zip(STARTS, HANDS)]
        turns[1] = STARTS[1] + HANDS[1] * 9.0 * (np.floor(t / 9.0) + smooth(0.55, 1.0, (t / 9.0) % 1.0))
        return np.array(turns)
    over = at(of) - np.array(STARTS)
    return at(t) - whole * (over - 360.0 * np.round(over / 360.0))


def stands(ch, f, at, turn=0.0, opens=None, shuts=None, door=0.0, turned=None):
    """The clock standing at `at` (its foot, in his frame), turned `turn` degrees: drawn out of a slit no thicker than its door from the
    first frame of `opens` to the second, and into it again over `shuts`; its door `door` degrees open and its hands as `goes` has them."""
    wide = 1.0
    if opens:
        wide *= smooth(opens[0], opens[1], f)
    if shuts:
        wide *= 1.0 - smooth(shuts[0], shuts[1], f)
    if turned is not None:
        ch['hands'] = turned
    ch['door'] = np.array([door * (1.0 - smooth(*shuts, f) if shuts else 1.0)])
    if wide <= 0.0:
        return
    ch['size_clock'] = GROWN * [smooth(0.12, 1.0, wide), smooth(0.0, 0.22, wide), smooth(0.02, 0.6, wide)]
    ch['clock'] = np.asarray(at, float) - clock.AT
    ch['clock_rot'] = np.array([0.0, turn, 0.0])


def away(ch):
    """No clock: drawn to nothing, inside him."""
    ch['size_clock'] = np.zeros(3)
    ch['clock'] = np.array([0.0, 0.95, 0.0]) - clock.AT


# -- a step ----------------------------------------------------------------------------------------------------------------------------------------


def step(u, stride, duty, lift, ankle, ball, strike=-12.0, off=38.0, curve=0.0):
    """One foot at `u` of the way round its cycle, the ground gone back under it `stride` metres a cycle: where its ankle is, how far the foot is
    pitched (its toes down), how far the toes are bent back flat to the ground, and how far through its swing it is (0 while it bears him).
    `ankle`, `ball`: where those are at rest. It comes down on its heel (`strike`) and leaves from its ball (`off`)."""
    u %= 1.0
    span = stride * duty
    arm = np.asarray(ankle, float) - ball  # (from the ball to the ankle)
    heel = np.array([arm[0], 0.0, arm[2] - 0.055])
    if u < duty:
        t = u / duty
        z = span * (0.5 - t)
        down = smooth(0.0, 0.16, t)
        rise = smooth(0.62, 1.0, t) ** 1.3
        pitch = strike * (1.0 - down) + off * rise
        at = ball + [0.0, 0.0, z]
        if pitch < 0.0:  # (about the heel)
            c, s = cos(np.radians(pitch)), sin(np.radians(pitch))
            r = arm - heel
            return at + heel + np.array([r[0], r[1] * c - r[2] * s, r[1] * s + r[2] * c]), pitch, 0.0, 0.0
        c, s = cos(np.radians(pitch)), sin(np.radians(pitch))
        return at + np.array([arm[0], arm[1] * c - arm[2] * s, arm[1] * s + arm[2] * c]), pitch, -pitch, 0.0
    t = (u - duty) / (1.0 - duty)
    go = smooth(0.0, 1.0, t) * 0.75 + 0.25 * t
    a, pa, _, _ = step(duty - 1e-6, stride, duty, lift, ankle, ball, strike, off)
    b, pb, _, _ = step(0.0, stride, duty, lift, ankle, ball, strike, off)
    at = a + (b - a) * go + [curve * sin(pi * t), lift * sin(pi * min(1.0, t * 1.08)) ** 1.2 if t < 0.925 else 0.0, 0.0]
    pitch = pa * (1.0 - smooth(0.0, 0.55, t)) + pb * smooth(0.45, 1.0, t)
    return at, pitch, -pa * (1.0 - smooth(0.0, 0.35, t)), t
