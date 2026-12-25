"""
Yog-Sothoth standing, coming on, turning and struck (docs/creature_models/yog_sothoth.md, Phase 20d). He is never still: the great globes pass a
little through one another and the small go about them, and once in each round what is chance in that is very nearly something: in his first phase
a face, looking; when the gate has been opened, a door with somebody's light in it; and in his last he is not in one place, and a globe that was
here is there, with nothing between. Struck, the globe that was struck is thrust in and the blow goes on through all the rest like a knock through
a bag of glass. Nothing of him is ever hurt that shows it.
"""

from __future__ import annotations

import numpy as np

import yog_sothoth_globes as g
from yog_sothoth_throng import G, HOPS, LOOP, MID, SMALL, TAU, Throng, held, smooth


def _face(a, w):
    """Very nearly a face: a small one before each of the two at the shoulders, and a row of them along the greatest's under side."""
    eyes, mouth = SMALL[[10, 19]], SMALL[[27, 28, 29, 31, 32, 33, 30]]
    P = a.P
    for e, k in zip(eyes, (1, 2)):
        r = g.GREAT[k, 3]
        d = np.array([0.16 if k == 1 else -0.16, -0.10, 1.0])
        to = P[:, k] + d / np.linalg.norm(d) * (r + 0.35 * g.SIZE[e])
        P[:, e] += (to - P[:, e]) * w[:, None]
        a.S[:, e] *= 1.0 + (1.15 / g.SIZE[e] - 1.0) * w
    for i, m in enumerate(mouth):
        t = (i - 3) / 3.0
        d = np.array([0.62 * t, -0.42 + 0.13 * t * t, 0.86])
        to = P[:, 3] + d / np.linalg.norm(d) * (g.GREAT[3, 3] + 0.1)
        P[:, m] += (to - P[:, m]) * w[:, None]
    P[:, [1, 2], 2] += 0.9 * w[:, None]
    P[:, 1, 0] -= 0.35 * w
    P[:, 2, 0] += 0.25 * w
    P[:, 0, 2] -= 0.8 * w


def _door(a, w):
    """A door: the small ones up two sides and round over the top of it, before the greatest."""
    who = SMALL[np.r_[27:43, 18:22]]
    n = len(who)
    for i, m in enumerate(who):
        t = i / (n - 1)
        if t < 0.33:
            q = np.array([-2.3, 0.5 + 6.6 * t / 0.33])
        elif t > 0.67:
            q = np.array([2.3, 0.5 + 6.6 * (1 - t) / 0.33])
        else:
            b = np.pi * (1 - (t - 0.33) / 0.34)
            q = np.array([2.3 * np.cos(b), 7.1 + 2.3 * np.sin(b)])
        to = np.array([q[0] + 0.1, q[1], 6.9 - 0.02 * (q[1] - 5) ** 2])
        a.P[:, m] += (to - a.P[:, m]) * w[:, None]
    a.P[:, [4, 5], 0] += np.array([-0.5, 0.5]) * w[:, None]
    a.P[:, 6, 0] += 2.6 * w
    a.P[:, 6, 2] -= 0.8 * w


def _hop(a, k, at, by, gone=5, stay=66):
    """One globe that is here, and is there: drawn in to nothing over `gone` frames, and as large as it was in another place; and back."""
    f = a.f
    for t0, side in ((at, 1.0), (at + stay, 0.0)):
        a.S[:, k] *= 1.0 - np.exp(-(((f - t0) / (0.55 * gone)) ** 4))
    a.P[:, k] += np.where((f >= at) & (f < at + stay), 1.0, 0.0)[:, None] * np.asarray(by, float)


def idle(stage):
    a = Throng('idle' if stage == 0 else f'idle@{stage}', LOOP, loop=True, stage=stage)
    if stage == 0:
        _face(a, held(a.f, 268, 322, 366, 424))
    elif stage == 1:
        _door(a, held(a.f, 250, 322, 384, 452))
        a.show(MID, 0.0, (300, 330), (400, 440))
    else:
        for k, at, by in ((1, 40, (-0.9, 1.7, 1.4)), (5, 96, (1.0, 0.9, 1.6)), (0, 150, (1.9, -0.4, 1.8)), (3, 214, (0.3, 1.2, 1.7)), (4, 268, (-0.7, 1.3, 1.1)), (2, 330, (0.8, -1.5, 2.0)), (6, 372, (1.9, 0.6, 0.7))):
            _hop(a, k, at, by)
            a.show(k, 0.0, (at - 3, at + 2), (at + 18, at + 48))
        a.stiff(G, HOPS).stiff(SMALL, 1.6)
    a.mark(snd_glass=[int(LOOP * 0.12), int(LOOP * 0.61)])
    return a


def _roll(name, n, stride, high):
    """He comes on as froth comes on: each great one carried up over the next and set down before it, the small ones after."""
    a = Throng(name, n, loop=True, stride=stride)
    w = TAU * a.f / n
    for k in range(7):
        ph = 1.7 * k
        a.P[:, k] += high * np.stack([0.18 * np.sin(w + ph + 1.0), 0.42 * np.sin(w + ph) + 0.1, 0.75 * np.cos(w + ph)], 1)
        a.P[:, k, 2] += 0.35 * high * g.HOME[k, 1] / 8.0
        a.P[:, k, 1] = np.maximum(a.P[:, k, 1], g.SIZE[k] + 0.05)
    host = a.P[:, g.HOST] - g.HOME[g.HOST]
    late = np.roll(host[:-1], 7, axis=0)
    a.P[:, SMALL] += np.concatenate([late, late[:1]]) * 0.9
    a.P[:, SMALL, 1] = np.maximum(a.P[:, SMALL, 1], g.SIZE[SMALL] + 0.03)
    a.mark(snd_glass=[n // 3])
    return a


def turn():
    a = Throng('turn', 120, loop=True, stride=1.0)
    w = TAU * a.f / 120
    swing = np.radians(7.0) * np.sin(w[:, None] - 0.05 * g.HOME[:, 1] - 0.0)
    r = a.P - [0, 0, 0]
    c, s = np.cos(swing), np.sin(swing)
    a.P = np.stack([r[:, :, 0] * c + r[:, :, 2] * s, r[:, :, 1] + 0.12 * np.sin(2 * w[:, None] + g.HOME[:, 0]), -r[:, :, 0] * s + r[:, :, 2] * c], 2)
    a.P[:, :, 1] = np.maximum(a.P[:, :, 1], g.SIZE + 0.03)
    return a


HURT = {'front': (0.0, 5.0, 8.0), 'back': (0.0, 6.0, -8.0), 'left': (8.0, 5.0, 1.0), 'right': (-8.0, 5.0, 1.0)}


def hurt(side):
    a = Throng(f'hurt_{side}', 34)
    from_ = np.array(HURT[side])
    d = -from_ / np.linalg.norm(from_) * [1.0, 0.0, 1.0]
    near = np.linalg.norm(a.P[0] - from_, axis=1)
    push = np.exp(-(near / 7.0) ** 2)
    a.P += (held(a.f, 0, 5, 6, 26)[:, None] * push)[:, :, None] * d * 1.9
    a.wave(from_, 1, 1.3, 0.16, speed=1.1, long=7.0)
    return a


def knocked(name, n, hard, dark):
    """His balance broken: knocked apart from one another, the light gone out of all but the smallest, and relit each from the one beside it."""
    a = Throng(name, n)
    from_ = np.array([1.5, 4.5, 9.0])
    d = a.P[0] - [0.1, 7.0, 0.5]
    d /= np.maximum(np.linalg.norm(d, axis=1), 0.6)[:, None]
    far = np.linalg.norm(a.P[0] - from_, axis=1)
    order = np.argsort(np.argsort(far))
    out = hard * (0.7 + 0.5 * (np.arange(g.COUNT) % 3) / 2)[:, None] * d * [1.0, 0.8, 1.0] + [0.0, 0.0, -0.9 * hard]
    a.go(np.arange(g.COUNT), a.P[0] + out, (0, 0.20 * n), (0.42 * n, 0.88 * n), late=0.05 * far, arc=0.05)
    a.wave(from_, 1, 0.55 * hard, 0.12, speed=1.0, long=9.0)
    who = np.setdiff1d(np.arange(g.COUNT), [MID])
    a.light(who, dark, (1, 0.14 * n), (0.40 * n, 0.55 * n), late=(0.45 * n * order[who] / g.COUNT) * 0.35)
    a.mark(snd_knock=[1], snd_glass=[int(0.45 * n), int(0.62 * n)])
    return a


def speak():
    """While he is heard (a voice in the air, and not from him), the light goes round in him from globe to globe."""
    a = Throng('speak', 120, loop=True)
    w = TAU * a.f / 120
    ph = 0.55 * g.HOME[:, 1] + 0.4 * g.HOME[:, 0]
    a.S = a.S * (1.0 + 0.05 * np.sin(3 * w[:, None] - ph))
    a.L = 1.0 + 0.28 * np.maximum(np.sin(2 * w[:, None] - ph), 0.0) ** 2
    return a


def clips():
    out = [idle(0), idle(1), idle(2), _roll('walk', 150, 2.5, 0.8), _roll('run', 96, 4.8, 1.15), turn(), *(hurt(s) for s in HURT),
           knocked('stagger', 34, 0.9, 0.55), knocked('guardBreak', 70, 1.9, 0.06), knocked('parried', 64, 1.4, 0.3), speak()]
    return [a.clip() for a in out]
