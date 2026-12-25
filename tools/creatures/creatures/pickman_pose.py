"""
What Pickman's clips are keyed with (docs/creature_models/pickman.md): his pose as he is carried, his ears, his arms set about him with the javelin
pointing where it is wanted, his feet (a hoof half made: rolled onto its toes, stepped, carried by a lunge), and his feet's walk.
"""

from __future__ import annotations

import json
import os
from math import pi, sin

import numpy as np

import pickman_hold as hold
from keykit import Clip
from rig import euler, qrot

_BUILD = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'game.json')))
GAME = _BUILD.get('pickman', _BUILD)
MOVES = GAME['moves']
FEET = ('footL', 'footR')
BALL = np.array([0.016, -0.058, 0.090])  # from his left fetlock to the ball of the foot, flat


def rest(mod, sk):
    """Every channel his clips key, as he is carried: a clip's first key and its last."""
    return dict(mod.base(sk))


def ears(back=0.0, out=0.0, turn=(0.0, 0.0)):
    """Both ears: laid `back`, let fall `out` to the sides, each opening turned out and back (left, right); the tips go further than the roots."""
    return {'earL': (-back, turn[0], -out), 'earbL': (-0.6 * back, 0.3 * turn[0], -0.6 * out),
            'earR': (-back, -turn[1], out), 'earbR': (-0.6 * back, -0.3 * turn[1], 0.6 * out)}


FLAT = ears(back=34.0, out=12.0)  # laid back: before a blow
KEEN = ears(back=-8.0, out=-4.0)  # pricked


def spear(sk, keys, way, offset=None, at=None, thumb=True, was=None):
    """`keys` with his right hand so far from its shoulder (to its own side, up, ahead: turned with his chest) or `at` a place, the javelin pointing `way`
    (`thumb` False: turned over in his fingers, its longer head out past the little finger; `was`: a key whose wrist to stay near)."""
    import pickman_spear as iron
    out = dict(keys)
    if offset is not None:
        out = hold.rides(sk, out, 'R', offset)
    if at is not None:
        out['handR'] = np.asarray(at, float)
    d = np.asarray(way, float) / np.linalg.norm(way)
    return dict(hold.drive(sk, out, 'spearTip', np.asarray(out['handR']) + d * (iron.AHEAD + float(np.ravel(out.get('slide', 0.0))[0])), d, was, thumb=thumb, firm=0.05))


def left(sk, keys, offset=None, at=None, palm=None, bend=1.0):
    """`keys` with his left hand so far from its shoulder, or `at` a place, its palm turned to face `palm`."""
    out = dict(keys)
    if offset is not None:
        out = hold.rides(sk, out, 'L', offset)
    if at is not None:
        out['handL'] = np.asarray(at, float)
    return dict(hold.palm(sk, out, 'L', palm, bend)) if palm is not None else dict(out)


def tip_to(sk, keys, anchor, target, way=None, fist=None, was=None, thumb=True, near=0.22):
    """`keys` with the javelin's `anchor` on `target`, the shaft along `way`, his fist near `fist` (pickman_hold.drive)."""
    out = dict(keys)
    if fist is not None:
        out['handR'] = np.asarray(fist, float)
    return dict(hold.drive(sk, out, anchor, target, way, was, thumb, near=near))


def claw_to(sk, keys, anchor, target, palm, bend=1.0, rounds=4):
    """`keys` with his left hand moved until its `anchor` is on `target`, its palm facing `palm`, as near as his arm reaches."""
    return dict(hold.bring(sk, keys, 'L', anchor, target, set_wrist=lambda k: hold.palm(sk, k, 'L', palm, bend), rounds=rounds))


def rolled(s, flat, yaw=0.0, up=0.0):
    """A foot's channels, its fetlock at `flat` when flat on the ground, turned `yaw`, its heel then rolled `up` degrees with the ball kept on its print."""
    ball = BALL * [1.0 if s == 'L' else -1.0, 1.0, 1.0]
    place = np.asarray(flat, float) + qrot(euler(0.0, yaw, 0.0), ball) - qrot(euler(up, yaw, 0.0), ball)
    return {'foot' + s: place, f'foot{s}_rot': np.array([up, yaw, 0.0]), f'toe{s}_bend': np.array([up])}


def step_to(c, s, start, end, was, to, lift=0.07, yaw=(None, None)):
    """A foot stepped from one place to another over these frames (its fetlock's places when flat): heel first off, toes hanging, set down flat."""
    was, to = np.asarray(was, float), np.asarray(to, float)
    y0, y1 = yaw
    span = end - start
    c.key(start, ease='smooth', **rolled(s, was, y0))
    c.key(start + 0.28 * span, ease='smooth', **rolled(s, was + [0.0, 0.10 * lift, 0.0], y0, 24.0))
    c.key(start + 0.62 * span, ease='smooth', **{'foot' + s: was + (to - was) * 0.66 + [0.0, lift, 0.0], f'foot{s}_rot': (16.0, 0.4 * y0 + 0.6 * y1, 0.0), f'toe{s}_bend': (-10.0,)})
    c.key(end, ease='smooth', **rolled(s, to, y1))


def yaw_of(r, s):
    return float(np.asarray(r[f'foot{s}_rot'])[1])


def but(keys, *names):
    """A key's channels without those that begin with `names`: what a later key sets while they go on their own."""
    return {k: v for k, v in keys.items() if not k.startswith(names)}


BODY = ('foot', 'toe')  # (his feet are keyed on their own)


def begun(name, sk, mod):
    """A blow's clip, the move it is for, his carried pose: (clip, move, rest, its frames, the hit's window, the carry's window)."""
    m, r = MOVES[name], rest(mod, sk)
    c = Clip(name, m['frames'], base=r)
    return c, m, r, m['frames'], m.get('hit', {}).get('window'), m.get('motion', {}).get('window')


def carried(c, window, distance, swings, planted=True):
    """While the simulation carries him `distance` metres over `window`, each foot in `swings` {side: (lifted, landed, height)} stays where it stood until
    it is lifted (its heel already risen, where it is left behind), is swung through the air, and lands where the rest of the carry brings it home under
    him; planted wherever the carry is over."""
    w0, w1 = window
    gone = lambda f: distance * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0)))  # noqa: E731

    def layer(f, ch):
        for s, (a, b, h) in swings.items():
            if f <= a:
                off, t = -gone(f), 0.0
            elif f >= b:
                off, t = gone(w1) - gone(f), 0.0
            else:
                t = (f - a) / (b - a)
                off = -gone(a) + (gone(w1) - gone(b) + gone(a)) * t * t * (3 - 2 * t)
            push = sin(pi * min(1.0, 1.6 * t)) * (t < 0.625)
            up = 38.0 * ramp((f - w0) / max(1.0, a - w0)) * (1.0 - ramp(t * 1.6)) if a > w0 + 2 and f < b else 0.0
            if up > 0.0:
                flat, yaw = np.array(ch.v('foot' + s)), float(ch.v(f'foot{s}_rot')[1])
                ch.add('foot' + s, rolled(s, flat, yaw, up)['foot' + s] - flat)
                ch.add(f'foot{s}_rot', (up, 0.0, 0.0))
                ch.add(f'toe{s}_bend', (up,))
            ch.add('foot' + s, (0.0, h * sin(pi * t) ** 1.2, off))
            ch.add(f'foot{s}_rot', (34.0 * push - 10.0 * sin(pi * t) * (t > 0.625), 0.0, 0.0))
            ch.add(f'toe{s}_bend', (-12.0 * sin(pi * t),))
    c.layer(layer)
    if planted:
        for s, (a, b, h) in swings.items():
            c.plant('foot' + s, 0, min(a, w0))
            if max(b, w1) + 1 < c.frames:
                c.plant('foot' + s, max(b, w1) + 1, c.frames)


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def tread(s, u, duty, half, lift, flat, yaw, push=36.0, rise=0.60):
    """A foot at phase u of its cycle: carried back flat by the ground for `duty` of it, its heel rising from `rise` of that on, then swung through with
    its toes hanging to land again; `flat` its fetlock's place under him, `half` how far before and behind that it lands and leaves."""
    u %= 1.0
    if u < duty:
        k = u / duty
        up = push * max(0.0, (k - rise) / (1 - rise)) ** 1.5
        return rolled(s, np.asarray(flat, float) + [0.0, 0.0, half - 2 * half * k], yaw, up), True
    t = (u - duty) / (1 - duty)
    leave = rolled(s, np.asarray(flat, float) + [0.0, 0.0, -half], yaw, push)['foot' + s]
    land = np.asarray(flat, float) + [0.0, 0.0, half]
    pace = -2 * half / duty * (1 - duty)
    z = hermite(t, leave[2], land[2], pace, pace)
    y = leave[1] + (land[1] - leave[1]) * t * t * (3 - 2 * t) + lift * sin(pi * t) ** 1.15
    pitch = push * (1 - t) ** 1.2 + 16.0 * sin(pi * t) - 7.0 * sin(pi * min(1.0, max(0.0, (t - 0.55) / 0.45)))
    bend = push * (1 - t) ** 2.5 - 16.0 * sin(pi * t)
    return {'foot' + s: np.array([flat[0], y, z]), f'foot{s}_rot': np.array([pitch, yaw, 0.0]), f'toe{s}_bend': np.array([bend])}, False


def contacts(c, frames, phases, duty, rounds=1, rise=0.60, anchor='foot'):
    """Its feet's plants (till the heel lifts) and the game's marks for them, over a loop of `rounds` cycles."""
    marks = {}
    for s, phase in phases.items():
        for k in range(rounds):
            start = (k + phase) * frames / rounds
            a, b = int(np.ceil(start)) + 1, int(np.floor(start + duty * rise * frames / rounds)) - 1
            if b > a and b <= frames:
                c.plant(anchor + s, a, b)
            marks.setdefault(anchor + s, []).append(int(round(start)) % frames)
    return marks


def wave(f, period, lag=0.0):
    return sin(2 * pi * (f - lag) / period)


def ramp(t):
    u = min(1.0, max(0.0, t))
    return u * u * (3 - 2 * u)
