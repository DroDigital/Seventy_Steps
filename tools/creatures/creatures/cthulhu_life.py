"""
What never rests in Cthulhu, laid over every clip (the author, 2026-12-18: every articulated part of a boss moves, and moves for a reason).
"A gelatinous green immensity": his flesh has no hurry and comes after his bones. Where a clip carries the bone under a heap of it, the
heap is left behind, comes up, goes past and shivers down again (a weight on a spring, worked out over the clip's own frames); his feelers
swing from his face as long ropes do and the weed as short ones; the wings are left a little behind by a fall. Over that a slow breath, up
from the belly to the mantle; a wave that runs down the feelers, and each one's own errand; the claws worked; the lids shut one at a time.
A clip that is no loop takes it up from how he is carried and gives it back.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import cthulhu_body as made_by
import cthulhu_limbs as parts
import cthulhu_pose as pose
import cthulhu_source as source
from hose_keys import smooth
from motion import wander
from rig import qinv, qrot

HEAPS = {  # each heap: how quickly it swings (radians a second), how soon it is still, how much of its bone's haste it is left behind by, how far at the most
    'mantle1': (5.4, 0.20, 0.55, 0.75), 'mantle2': (6.0, 0.20, 0.55, 0.70), 'belly': (4.4, 0.17, 0.62, 1.10), 'sag': (4.1, 0.15, 0.62, 1.00),
    'flankL': (5.0, 0.18, 0.55, 0.80), 'flankR': (5.2, 0.18, 0.55, 0.80), 'rump': (4.7, 0.18, 0.55, 0.80),
}
ROPES = {'feel': (1.75, 0.30, 10.0, 0.95), 'weed': (2.6, 0.26, 7.0, 0.80)}  # what hangs: how quickly it swings, how soon it is still, its length, how far aside of plumb at the most
WINGS = (6.5, 0.34, 0.35, 0.9)
FPS = 60.0


def _spring(push, quick, still, loop):
    """How far a weight on a spring is left behind at each frame by what is done to it (`push`: metres a second a second)."""
    x, v = np.zeros(3), np.zeros(3)
    out = np.zeros_like(push)
    dt = 1.0 / FPS
    for _ in range(4 if loop else 1):  # (a loop: till it goes round as it went round before)
        for f in range(len(push)):
            v = v + dt * (push[f] - quick * quick * x - 2.0 * still * quick * v)
            x = x + dt * v
            out[f] = x
    return out


def _soft(x, most):
    """`x` held under `most`, eased."""
    far = np.linalg.norm(x, axis=1, keepdims=True)
    return x * (most * np.tanh(far / most) / np.maximum(far, 1e-6))


class _Swing:
    """What a clip does to his flesh, his feelers, his weed and his wings, worked out once."""

    def __init__(self, c, before):
        self.c, self.before, self.made = c, before, None

    def of(self, f):
        if self.made is None:
            self.made = self._work()
        n = self.c.frames
        f = f % n if self.c.loop else min(max(f, 0.0), n)
        i = int(np.floor(f))
        t = f - i
        j = (i + 1) % n if self.c.loop else min(i + 1, n)
        return {k: v[i] * (1.0 - t) + v[j] * t for k, v in self.made.items()}

    def _channels(self, f):
        from keykit import Channels, _sample
        c = self.c
        ch = Channels({k: np.asarray(v, float) for k, v in c.base.items()})
        for name, keys in c.keys.items():
            ch[name] = _sample(sorted(keys, key=lambda k: k[0]), f, c.frames if c.loop else 0)
        for fn in self.before:
            fn(f, ch)
        return ch

    def _work(self):
        c = self.c
        n = c.frames
        where = {b: source.grown(at) for b, (at, _, _) in made_by.heaps().items()}
        where.update(feel=source.grown((0.0, 0.70, 0.24)), weed=source.grown((0.0, 0.70, -0.10)), wing=source.grown((0.0, 0.84, -0.12)))
        host = {**made_by.UPON, 'feel': 'head', 'weed': 'chest', 'wing': 'chest'}
        sk = pose.core()
        P, Q = {b: [] for b in where}, {b: [] for b in where}
        for f in range(n if c.loop else n + 1):
            rot, pos, _ = pose.trunk_only(self._channels(f))
            at = pose._World(sk, rot, pos)
            for b, p in where.items():
                q, o = at.of(host[b])
                P[b].append(o + qrot(q, p - sk.head[sk.index(host[b])]))
                Q[b].append(q)
        out = {}
        for b in where:
            p = np.array(P[b])
            if c.loop:
                a = (np.roll(p, -2, 0) + np.roll(p, 2, 0) - 2 * p) * (FPS / 2) ** 2
            else:
                e = np.concatenate([p[:1]] * 2 + [p] + [p[-1:]] * 2)
                a = (e[4:] + e[:-4] - 2 * p) * (FPS / 2) ** 2
            if b in HEAPS:
                quick, still, share, most = HEAPS[b]
                x = _soft(_spring(-share * a, quick, still, c.loop), most)
                out[b] = np.array([qrot(qinv(q), v) for q, v in zip(Q[b], x)])
            elif b in ROPES:
                quick, still, long, most = ROPES[b]
                x = _spring(-a / long * [1.0, 0.0, 1.0], quick, still, c.loop)
                out[b] = _soft(x, most)
            else:
                quick, still, share, most = WINGS
                x = _soft(_spring(-share * a, quick, still, c.loop), most)
                out[b] = np.array([qrot(qinv(q), v) for q, v in zip(Q[b], x)])
        return out


def lay(c, breath=1.0, stir=1.0, wave=1.0, work=1.0, blink=True):
    """His life laid over the clip `c`, whatever it keys: how deep the breath, how busy the feelers, how much the wave in them and the claws."""
    n = float(c.frames)
    swing = _Swing(c, list(c.layers))
    beats = max(1, round(n / 330.0))
    runs = max(1, round(n / 210.0))
    seed = 0.7 * (sum(map(ord, c.name)) % 9)
    whole = (lambda f: 1.0) if c.loop else (lambda f: smooth(f / 16.0) * (1.0 - smooth((f - n + 18.0) / 18.0)))
    times = [((0.13 + 0.29 * k + 0.05 * seed) % 1.0 * n, name) for k, name in enumerate(('L1', 'R2', 'L3', 'R1')[: max(1, min(4, int(n // 110)))])]

    def layer(f, ch):
        u, much = f / n, whole(f)
        far = swing.of(f)
        for b in HEAPS:
            ch.add(b + '_off', far[b] * much)
        ch.add('feel_drag', far['feel'] * much)
        ch.add('weed_drag', far['weed'] * much)
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add(f'wing{s}_at', far['wing'] * [m, 1.0, 1.0] * much)
            ch.add(f'wing{s}_cup', (0.0, float(np.clip(5.0 * far['wing'][1], -6.0, 8.0)) * much))
        b = breath * much
        for i, (name, wide) in enumerate((('sag', 0.03), ('belly', 0.055), ('flankL', 0.045), ('flankR', 0.045), ('chest', 0.012), ('neck', 0.012), ('mantle2', 0.028), ('mantle1', 0.030))):
            k = b * wander(u, beats, seed - 0.40 * i, uneven=0.12)
            ch['scale_' + name] = ch.v('scale_' + name, (1.0, 1.0, 1.0)) * (1.0 + wide * k)
        ch.add('spine2', (-0.8 * b * wander(u, beats, seed - 0.8, uneven=0.12), 0.0, 0.0))
        for s, late in (('L', 0.0), ('R', 0.6)):
            ch.add(f'wing{s}_at', (0.0, 0.14 * b * wander(u, beats, seed - 1.5 - late), 0.0))
            ch.add(f'wing{s}_fan', (0.02 * b * wander(u, beats, seed - 1.9 - late), 0.0, 0.0))
            ch.add('curl' + s, (3.0 * work * much * wander(u, beats + 1, seed + 1.7 * late),))
            ch.add('thumb' + s, (3.0 * work * much * wander(u, beats + 1, seed + 2.2 + late),))
        run = u * runs if c.loop else runs * (3 * u * u - 2 * u ** 3)
        w = ch.v('feel_wave')
        sway = 1.0 + (wave - 1.0) * much
        ch['feel_wave'] = np.array([w[0] * sway, w[1] * sway, w[2] + run])
        for i, a in enumerate(parts.NAMES):
            k = stir * much
            ch.add(a, (3.4 * k * wander(u, 1 + i % 3 if n > 160 else 1, 1.9 * i + seed, uneven=0.4), 3.6 * k * wander(u, 1 + (i + 1) % 3 if n > 160 else 1, 2.7 * i + seed, uneven=0.4),
                       0.22 * k * wander(u, 1 + (i + 2) % 2 if n > 160 else 1, 0.8 * i + seed)))
        ch.add('gaze', (3.0 * much * wander(u, beats + 1, 2.2 + seed, uneven=0.5), 9.0 * much * wander(u, beats, 3.1 + seed, uneven=0.5)))
        if blink:
            for at, name in times:
                for t in (f - at, f - at + n if c.loop else -1.0):
                    if 0.0 < t < 74.0:
                        shut = smooth(t / 18.0) * (1.0 - smooth((t - 30.0) / 44.0))
                        ch.add('lid' + name, ((1.0 - pose.LIDS) * shut * (1.0 if c.loop else much),))
    c.layer(layer)
    return c


def quake(c, at, size=1.0, pace=13.0, over=22.0, up=1.0):
    """The stones struck at frame `at`: his whole weight thrown up a little by it and settling, and run up through him from below."""
    def layer(f, ch):
        t = f - at
        if t <= 0:
            return
        q = size * np.exp(-t / over) * smooth(t / 3.0) * (1.0 if c.loop else 1.0 - smooth((f - c.frames + 14.0) / 14.0))
        ch.add('hips', (0.0, 0.34 * up * q * sin(tau * t / pace), 0.0))
        for i, b in enumerate(('hips_rot', 'spine1', 'spine2', 'chest', 'neck', 'head')):
            ch.add(b, (0.9 * q * sin(tau * (t - 1.5 * i) / (1.2 * pace)), 0.0, 0.7 * q * sin(tau * (t - 1.5 * i) / (1.7 * pace))))
    c.layer(layer)
    return c

