"""
The four tentacles' speech (docs/creature_models/venusian_man_lizard.md: "the four tentacles are always in talk, each a little behind the
last"): the tale's man-lizards make no noise at all; by the motions of their tentacles they are "in animated conversation", and their
laughter is seen in them. A layer laid over every clip: a wave that runs down each tentacle from its root, growing toward the tip, each
at a pace of its own so that no two are ever together; over a loop it closes on itself, over a blow it is let in and out again at the
clip's ends (seams.py). `trails` has them left behind by the trunk as it swings. And what else never rests on it: the soft throat's
quick beat, the eyes sunk in a blink, the snout that tastes the air. A tentacle hangs down, so a pitch to minus lifts it forward and a
roll to plus swings it to its left.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

import keykit
from motion import wander

import venusian_man_lizard_snout as snout
import venusian_man_lizard_tentacles as grown

LAG = 0.115  # each bone of a tentacle says it so much of a beat after the one above
GROW = (0.18, 0.42, 0.68, 0.9, 1.08, 1.2)  # and the more of it the nearer the tip
VOICES = {  # each its own: beats a second, how it leans as it speaks (pitch, roll), where it begins, how round its gesture is
    'tenA': dict(rate=0.52, lean=(-2.0, 0.5), seed=0.0, round=0.8),
    'tenB': dict(rate=0.61, lean=(-1.0, -0.5), seed=1.9, round=-0.7),
    'tenC': dict(rate=0.43, lean=(-1.5, 1.8), seed=3.4, round=0.95),
    'tenD': dict(rate=0.7, lean=(-0.5, -1.8), seed=4.6, round=-0.9),
}
CARRIED = {  # how each hangs in the carried pose, bone by bone (pitch, roll): ropes, no two alike
    'tenA': ((0, 1), (2, 2), (4, 0), (-6, -4), (-22, -6), (-34, -4)),
    'tenB': ((1, -1), (4, -4), (2, -6), (4, 6), (-10, 12), (-26, 14)),
    'tenC': ((-1, 3), (1, 6), (5, 2), (6, -10), (-4, -14), (-18, -12)),
    'tenD': ((0, -3), (3, -5), (-2, -4), (-10, 8), (-20, 12), (-16, 14)),
}


def carried():
    """The tentacles' channels in the carried pose."""
    return {b: (p, 0.0, r) for n in grown.TENTACLES for b, (p, r) in zip(grown.bones(n), CARRIED[n])}


def _ends(f, n, a=9.0, b=12.0):
    """Let in at a clip's start and out again at its end."""
    ease = lambda t: (lambda u: u * u * (3 - 2 * u))(min(1.0, max(0.0, t)))  # noqa: E731
    return ease(f / a) * ease((n - f) / b)


def talk(n, loop=True, loud=1.0, quick=1.0, only=None, still=None, seed=0.0):
    """A clip's layer: its tentacles in talk for `n` frames, `loud` how wide their gestures, `quick` how fast (each a number or a
    function of the frame); `still`: {name: a function of the frame, 0..1, by which that one is held out of it}."""
    names = only or grown.TENTACLES
    as_fn = lambda v: v if callable(v) else (lambda f: v)  # noqa: E731
    wide = as_fn(loud)
    beats = {k: max(1, round(VOICES[k]['rate'] * (1.0 if callable(quick) else quick) * n / 60.0)) for k in names}
    told = {}
    if callable(quick):  # (a pace that changes: the beats counted up frame by frame)
        told = {k: np.cumsum([VOICES[k]['rate'] * quick(f) / 60.0 for f in range(n + 2)]) for k in names}

    def layer(f, ch):
        w = 1.0 if loop else _ends(f, n)
        for k in names:
            v = VOICES[k]
            u = beats[k] * f / n if loop else (float(np.interp(f, np.arange(n + 2), told[k])) if told else v['rate'] * quick * f / 60.0)
            stress = 0.72 + 0.28 * (wander((f % n) / n, 2, v['seed']) if loop else sin(tau * 0.31 * f / 60.0 * v['rate'] * 2 + v['seed']))
            amp = 13.0 * wide(f) * stress * w * (1.0 - (still[k](f) if still and k in still else 0.0))
            for i, b in enumerate(grown.bones(k)):
                a = tau * (u - LAG * i) + v['seed'] + seed
                p = amp * GROW[i] * (sin(a) + 0.3 * sin(2 * a + 1.1)) + v['lean'][0] * w * wide(f)
                r = amp * GROW[i] * 0.8 * sin(a * 1.0 + 0.5 * pi * v['round'] + 0.4) + v['lean'][1] * w * wide(f)
                ch.add(b, (p, 0.0, r))
    return layer


def trails(c, most=16.0, back=5, names=None):
    """A blow's layer: the ropes left behind as the trunk swings round and flung out by it, down each a little later: read from the keys
    `c` has for the trunk's turns."""
    turns = ('hips_rot', 'spine', 'chest')

    def facing(f):
        f = max(0.0, min(float(c.frames), f))
        return sum(float(keykit._sample(sorted(c.keys[k], key=lambda q: q[0]), f, 0)[1]) for k in turns if k in c.keys)

    def layer(f, ch):
        w = _ends(f, c.frames, 5.0, 8.0)
        for k in names or grown.TENTACLES:
            for i, b in enumerate(grown.bones(k)):
                late = f - 1.6 * i
                swing = float(np.clip((facing(late) - facing(late - back)) * 0.55, -most, most))
                ch.add(b, (-0.35 * abs(swing) * GROW[i] * w, 0.0, -swing * GROW[i] * 0.55 * w))
    return layer


def bounce(n, deep=6.0, lag=0.55, back=2.0):
    """A gait's layer: the ropes tossed twice a stride, each bone after the one above, and trailed a little."""
    def layer(f, ch):
        a = tau * f / n
        for j, k in enumerate(grown.TENTACLES):
            for i, b in enumerate(grown.bones(k)):
                ch.add(b, (back * GROW[i] + deep * GROW[i] * sin(2 * a - lag * i - 0.5 * j), 0.0, 0.7 * deep * GROW[i] * sin(a - 0.5 * lag * i - 0.4 * j)))
    return layer


def alive(n, loop=True, blinks=(), pulse=2.3, sniff=1.0):
    """A clip's layer: the throat's beat, the blinks (frames at which the eyes are sunk), the snout tasting the air."""
    beats = max(1, round(pulse * n / 60.0))
    turns = max(1, round(0.5 * n / 60.0))

    def layer(f, ch):
        w = 1.0 if loop else _ends(f, n)
        u = beats * f / n if loop else pulse * f / 60.0
        p = max(0.0, sin(tau * u)) ** 0.7 * w
        ch['scale_throat'] = ch.v('scale_throat', (1.0, 1.0, 1.0)) * [1.0 + 0.05 * p, 1.0 + 0.08 * p, 1.0 + 0.2 * p]
        shut = 0.0
        for b in blinks:
            d = abs(((f - b + n / 2) % n) - n / 2) if loop else abs(f - b)
            shut = max(shut, min(1.0, max(0.0, (6.0 - d) / 4.0)))
        if shut > 0.0:
            for s in 'LR':
                ch['scale_lid' + s] = (1.0 - 0.12 * shut, 1.0 - 0.62 * shut, 1.0 - 0.2 * shut)
        v = turns * f / n if loop else 0.5 * f / 60.0
        for i, b in enumerate(snout.BONES):
            lift = -(3.0 + 3.5 * i) * max(0.0, sin(tau * (v - 0.07 * i))) + 1.6 * sin(tau * 3 * v - 0.5 * i)
            ch.add(b, (lift * sniff * w, (2.0 + 2.5 * i) * sin(tau * (v - 0.09 * i) + 1.3) * sniff * w, 0.0))
    return layer
