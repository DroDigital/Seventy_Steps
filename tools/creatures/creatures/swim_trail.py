"""
What trails those who come with Nodens (Phase 21a): the last layer of each of their clips. Every chain of the body (a tail, a fluke's lobes,
wet locks, a dolphin's back) is a run of springs in water: each bone would point where the clip has it, comes to that late, swings a little
past, and is pressed back by the water it moves through, the more the nearer its end. So a tail that stops goes on, a lock follows the head
round, a fluke bends against its own stroke, each dying away in its own time (the author's rule: nothing moves stiffly).

    c.layer(Trail(mod, sk, c))                         a loop: run round until it repeats itself
    c.layer(Trail(mod, sk, c, carry=((30, 48), 3.6)))  a blow the simulation carries ahead: the water it goes through
    c.layer(Trail(mod, sk, c, ends='on'))              a link that runs on into the next (`before`: the clip it comes from)

It reads the clip without itself, once, the first time a frame is asked for, and gives the solver `lag_<chain>` (swim_rig.py). A creature says
how its chains hang in `TRAIL`: {chain: {'hz': (root, tip), 'ring': .., 'water': (root, tip), 'most': (root, tip) degrees}}. In the game the
springs of its CHAINS answer how it is moved on top of this. Metres, seconds, degrees.
"""

from __future__ import annotations

import numpy as np

import motion
from rig import qrot, quat

STEPS = 3  # a frame's
DT = 1.0 / 60.0 / STEPS


def _ease(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Trail:
    def __init__(self, mod, sk, clip, carry=None, before=None, ends='home', home=14):
        self.mod, self.sk, self.clip = mod, sk, clip
        self.carry, self.before, self.ends, self.home = carry, before, ends, home
        self.busy, self.made, self.last = False, None, {}

    def __call__(self, f, ch):
        if self.busy:
            return
        self.make()
        n = self.clip.frames
        f = f % n if self.clip.loop else min(max(f, 0.0), n)
        lo = int(f)
        t = f - lo
        for name, rows in self.made.items():
            ch['lag_' + name] = rows[lo] if t < 1e-6 else rows[lo] * (1 - t) + rows[min(lo + 1, n)] * t

    def make(self):
        if self.made is not None:
            return
        self.busy = True
        try:
            self.made = self._make()
        finally:
            self.busy = False

    def _gone(self, f):
        """How far the water has gone by under the clip at frame f: (turned about the upright, radians; carried ahead, metres)."""
        c = self.clip
        if c.loop:
            return (c.stride * f / c.frames, 0.0) if c.name == 'turn' else (0.0, c.stride * f / c.frames)
        if self.carry is None:
            return 0.0, 0.0
        (a, b), far = self.carry
        return 0.0, far * min(1.0, max(0.0, (f - a) / (b - a)))

    def _read(self):
        """On every frame, in the water's own axes: which way each chain's bones point, and where the middle of each is."""
        sk, mod, c = self.sk, self.mod, self.clip
        names = [(b, sk.index(b), np.asarray(sk.tail[b]) - sk.head[sk.index(b)]) for bones in mod.CHAINED.values() for b in bones]
        way, mid, yaws = [], [], []
        for f in range(c.frames + 1):
            ch = motion.channels(mod, c, f % c.frames if c.loop else f)
            rot, pos, _ = mod.solve(sk, ch)
            wq, wp = sk.world(rot, pos)
            yaw, z = self._gone(f)
            q = quat((0.0, 1.0, 0.0), np.degrees(yaw))
            way.append([qrot(q, qrot(wq[i], d)) for _, i, d in names])
            mid.append([qrot(q, wp[i] + 0.5 * qrot(wq[i], d)) + [0.0, 0.0, z] for _, i, d in names])
            yaws.append(yaw)
        return _unit(np.array(way)), np.array(mid), np.array(yaws)

    def _make(self):
        mod, c, n = self.mod, self.clip, self.clip.frames
        D, M, yaws = self._read()
        spec = {k: [] for k in ('w', 'ring', 'water', 'most')}
        for name, bones in mod.CHAINED.items():
            s = mod.TRAIL[name]
            t = np.linspace(0.0, 1.0, len(bones)) if len(bones) > 1 else np.ones(1)
            run = lambda v, t=t: v[0] + (v[1] - v[0]) * t  # noqa: E731
            spec['w'].append(2 * np.pi * run(s['hz']))
            spec['ring'].append(np.full(len(bones), s.get('ring', 0.5)))
            spec['water'].append(run(s.get('water', (1.0, 3.0))))
            spec['most'].append(run(s.get('most', (10.0, 26.0))))
        w, ring, water, most = (np.concatenate(spec[k])[:, None] for k in ('w', 'ring', 'water', 'most'))
        pace = np.zeros_like(M)
        pace[:-1] = np.diff(M, axis=0) * 60.0
        pace[-1] = pace[0] if c.loop else pace[-2]
        turn = np.zeros_like(D)
        turn[:-1] = np.cross(D[:-1], D[1:]) * 60.0  # (how fast its place turns)
        turn[-1] = turn[0] if c.loop else turn[-2]
        U, V = D[0].copy(), turn[0].copy()
        if self.before is not None:
            self.before.make()
            V = self.before.last['pace'].copy()
            U = self._swung(D[0], self.before.last['off'])
        out = np.zeros_like(D)
        rounds = int(max(3, np.ceil(240 / n))) if c.loop else 1
        for lap in range(rounds):
            for f in range(n + 1):
                axis = np.cross(D[f], U)
                sine = np.linalg.norm(axis, axis=1, keepdims=True)
                off = axis / np.maximum(sine, 1e-9) * np.degrees(np.arctan2(sine, np.sum(D[f] * U, 1, keepdims=True)))
                size = np.linalg.norm(off, axis=1, keepdims=True)
                out[f] = off * (most * np.tanh(size / most) / np.maximum(size, 1e-9))
                if f == n:
                    break
                for k in range(STEPS):
                    at = _unit(D[f] + (D[f + 1] - D[f]) * (k + 1) / STEPS)
                    drag = -water * np.cross(U, pace[f])  # (the water leans on what goes through it)
                    V = V + (w * w * np.cross(U, at) - 2 * ring * w * (V - 0.35 * turn[f]) + w * drag) * DT
                    U = _unit(U + np.cross(V, U) * DT)
            if c.loop and lap < rounds - 1:
                back = quat((0.0, 1.0, 0.0), -np.degrees(yaws[n] - yaws[0]))
                U, V = np.array([qrot(back, u) for u in U]), np.array([qrot(back, v) for v in V])
        self.last = {'off': off.copy(), 'pace': V.copy()}
        if c.loop:
            for f in range(n + 1):
                out[f] = [qrot(quat((0.0, 1.0, 0.0), -np.degrees(yaws[f])), v) for v in out[f]]
            out -= (out[n] - out[0])[None] * (np.arange(n + 1) / n)[:, None, None]
        elif self.ends == 'home':
            out *= _ease((n - np.arange(n + 1)) / self.home)[:, None, None]
        made, at = {}, 0
        for name, bones in mod.CHAINED.items():
            made[name] = out[:, at:at + len(bones)].reshape(n + 1, -1)
            at += len(bones)
        return made

    @staticmethod
    def _swung(D, off):
        size = np.linalg.norm(off, axis=1, keepdims=True)
        a = np.radians(size)
        k = off / np.maximum(size, 1e-9)
        return D * np.cos(a) + np.cross(k, D) * np.sin(a) + k * (np.sum(k * D, 1, keepdims=True)) * (1 - np.cos(a))
