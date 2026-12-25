"""
How a body moves whose whole is one thing (2026-12-24, Phase 20c; first written for Shub-Niggurath: creatures/shub_niggurath_weather.py): a clip is
an `Act`. What it keys is of the whole of the body (it leans, it nods, a neck is led), as so much more than how the body is carried; each part
then takes that in its own time (`late`), under an uneven beat of its own (`beat`), so that nothing is still and no two parts keep one time. A
creature's own Act says how it is carried, what may be keyed (`ZERO`), and makes one frame of the pose's channels out of them (`pose`).
"""

from __future__ import annotations

from math import exp, pi, sin, tau

import numpy as np

from keykit import Clip, _sample
from motion import wander
from rig import IDENT, qinv, qmul, qnorm, qrot


def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def held(x, a, b, c, d):
    """Up from `a` to `b`, and down again from `c` to `d`."""
    return smooth(a, b, x) * (1.0 - smooth(c, d, x))


def bump(x, a, b):
    t = (x - a) / (b - a)
    return sin(pi * t) if 0.0 < t < 1.0 else 0.0


def ring(t, period=40.0, dies=20.0):
    """Struck at nought: out and back, less each time."""
    return exp(-t / dies) * sin(tau * t / period) if t > 0.0 else 0.0


class Act:
    """One thing it does, of so many frames, in a half of the fight (`stage`; `to` the half it ends in). `home`: it ends as it began."""

    ZERO: dict = {}  # what may be keyed of the whole, and its value where nothing is

    def __init__(self, name, frames, loop=False, stride=0.0, stage=0, to=None, home=True, travel=None):
        self.name, self.frames, self.loop, self.stride, self.stage = name, frames, loop, stride, stage
        self.to = stage if to is None else to
        self.home, self.travel = home, travel or (lambda f: 0.0)
        self.c = Clip(name, frames, loop)
        self.marks, self.layers, self._sorted = [], [], {}

    # --- what is keyed ---

    def keys(self, name, *keys, ease='smooth'):
        """One of the whole's channels led through (frame, value[, ease]); a clip that ends begins and ends at rest."""
        rest = np.atleast_1d(np.asarray(self.ZERO[name], float))
        ks = [(f, np.broadcast_to(np.atleast_1d(np.asarray(v, float)), rest.shape), *own) for f, v, *own in keys]
        if not self.loop:
            if ks[0][0] > 0:
                ks.insert(0, (0, rest))
            if self.home and ks[-1][0] < self.frames:
                ks.append((self.frames, rest))
        for f, v, *own in ks:
            self.c.key(f, own[0] if own else ease, **{name: v})
        return self

    def layer(self, fn):
        """Laid over a frame's channels once they are made: fn(f, ch)."""
        self.layers.append(fn)
        return self

    def mark(self, **frames):
        for name, f in frames.items():
            self.marks += [(name, int(v)) for v in (f if isinstance(f, (list, tuple)) else [f])]
        return self

    # --- read ---

    def read(self, name, f):
        if name not in self.c.keys:
            return np.atleast_1d(np.asarray(self.ZERO[name], float))
        if name not in self._sorted:
            self._sorted[name] = sorted(self.c.keys[name], key=lambda k: k[0])
        return _sample(self._sorted[name], f, self.frames if self.loop else 0)

    def late(self, name, f, lag):
        """A channel as it was `lag` frames ago; a clip that ends lets the lag go toward its end."""
        if not self.loop:
            if self.home:
                lag *= 1.0 - smooth(self.frames - 26, self.frames - 2, f)
            f = min(max(f - lag, 0.0), self.frames)
            return self.read(name, f)
        return self.read(name, f - lag)

    def beat(self, f, period, seed):
        """An uneven beat of about so many frames, that closes in a loop."""
        n = self.frames
        return wander(f / n, max(1, round(n / period)), seed) if self.loop else wander(f / period, 1, seed)

    def env(self, f):
        """How far what never rests is laid on: whole in a loop; let in and out at the ends of what begins and ends at rest."""
        if self.loop:
            return 1.0
        return min(smooth(0, 14, f), 1.0 - smooth(self.frames - 14, self.frames, f)) if self.home else smooth(0, 14, f)

    def change(self, f):
        """How far it has gone from one half's carriage to the other's (its own Act may say otherwise)."""
        return smooth(0.13, 0.62, f / self.frames)

    # --- made ---

    def carried(self, stage):
        raise NotImplementedError

    def pose(self, ch, f, env):
        raise NotImplementedError

    def at(self, f):
        f = f % self.frames if self.loop else f
        a = self.carried(self.stage)
        ch = {k: np.array(v, float) for k, v in a.items()}
        if self.to != self.stage:
            b, w = self.carried(self.to), self.change(f)
            ch = {k: v + (np.asarray(b[k], float) - v) * w for k, v in ch.items()}
        self.pose(ch, f, self.env(f))
        for fn in self.layers:
            fn(f, ch)
        return ch

    def clips(self):
        c = Clip(self.name, self.frames, self.loop, self.stride)
        c.layer(lambda f, ch: ch.update(self.at(f)))
        marks = {}
        for m, f in self.marks:
            marks.setdefault(m, []).append(f)
        c.mark(**marks)
        return [c]


def of(name, stage):
    """A clip's name in a half of the fight (data/modelStages.ts)."""
    return f'{name}@{stage}' if stage else name


class Posed:
    """A skeleton being posed joint by joint, from its root out: what each bone turns and moves by, and where it then is in the world."""

    def __init__(self, sk):
        self.at = {n: sk.head[i] for i, n in enumerate(sk.names)}
        self.rot, self.pos = {}, {}
        self.wq, self.wp = {'root': IDENT}, {'root': np.zeros(3)}

    def put(self, n, up, q, move=0.0):
        """Turned and moved in the frame of the one that carries it."""
        self.rot[n], self.pos[n] = q, np.zeros(3) + move
        self.wp[n] = self.wp[up] + qrot(self.wq[up], self.at[n] - self.at[up] + self.pos[n])
        self.wq[n] = qmul(self.wq[up], q)

    def set(self, n, up, q, p):
        """Turned and moved to where it is in the world."""
        self.rot[n] = qnorm(qmul(qinv(self.wq[up]), q))
        self.pos[n] = qrot(qinv(self.wq[up]), p - self.wp[up]) - (self.at[n] - self.at[up])
        self.wq[n], self.wp[n] = q, p

    def on(self, up, p):
        """Where a point of the rest pose that a bone carries is now."""
        return self.wp[up] + qrot(self.wq[up], np.asarray(p, float) - self.at[up])
