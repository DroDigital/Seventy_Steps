"""
Yog-Sothoth come, opened, everywhere, and shut (docs/creature_models/yog_sothoth.md; docs/PHASE_CHANGES.md). He does not arrive: there is no
moment in which he was not there. At six tenths of his strength the gate is opened: his globes draw off into a ring, another place is in it, and
what was behind it comes through. At a quarter he is not in one place any more. Slain, he goes out: globe after globe, each drawn into itself, and
the smallest, which was the middle of all of them, last (src/data/bossDeathsDeep.ts). Nothing bleeds.
"""

from __future__ import annotations

import numpy as np

import yog_sothoth_globes as g
from yog_sothoth_clips import _face
from yog_sothoth_throng import G, HOPS, MID, SMALL, TAU, Throng, held, smooth

ALL = np.arange(g.COUNT)
OPENS, THROUGH, SHUT = 66, 96, 138  # the change at six tenths: the other place stands in the ring; something comes through; the ring is shut


def arrive():
    """The scene bids it at 0.1 s (src/data/cutscenesBoss.ts); the violet clears from 0.35; his name at 4.2."""
    n = 372
    a = Throng('arrive', n)
    f = a.f
    wide = g.HOME * [2.0, 1.25, 1.7] + [0, 1.6, -1.0]
    wide[6] = (0.4, 3.0, 9.2)
    wide[MID] = g.HOME[MID]
    late = 26.0 * np.linalg.norm(g.HOME - g.HOME[6], axis=1) / 16.0
    w = 1 - smooth(70, 176, f[:, None] - late)
    a.P += (wide - g.HOME)[None] * w[:, :, None]
    c, s = np.cos(0.5 * w), np.sin(0.5 * w)  # (and turning as they come)
    P = a.P.copy()
    a.P[:, :, 0], a.P[:, :, 2] = P[:, :, 0] * c + P[:, :, 2] * s, -P[:, :, 0] * s + P[:, :, 2] * c
    a.S *= smooth(0, 2, f)[:, None]
    a.L += 0.35 * (np.maximum(np.sin(0.09 * f[:, None] - 0.5 * g.HOME[:, 1]), 0) ** 4) * held(f, 30, 70, 150, 200)[:, None]
    a.wave((0, 7, 2), 178, 0.5, 0.05, speed=0.8, long=14.0)
    _face(a, held(f, 216, 256, 300, 352))
    a.mark(rises=[0], snd_open=[2], snd_glass=[60, 120, 168, 196], snd_draw=[84], snd_near=[236])
    return a


def opened():
    n = 180
    a = Throng('phase', n, stage=0, to=1)
    f = a.f
    a.shake(ALL, 0.13, held(f, 4, 30, 40, 52))
    order = np.argsort(np.argsort(g.HOME[:, 1] + 0.3 * g.HOME[:, 0]))
    a.light(ALL, 0.12, (2, 10), (34, 48), late=20.0 * order / g.COUNT)
    who = np.array([0, 2, 5, 6, 4, 1])
    ang = TAU * np.arange(6)[None] / 6 + 0.012 * np.maximum(f - 34, 0)[:, None]
    grow = 5.6 + 0.5 * smooth(84, 98, f) - 1.0 * smooth(118, SHUT, f)
    ring = np.stack([0.1 + grow[:, None] * np.sin(ang), 8.6 + grow[:, None] * np.cos(ang), 1.6 + 0.4 * np.sin(2 * ang)], 2)
    ring[:, :, 1] = np.maximum(ring[:, :, 1], 2.4)
    a.go(who, ring, (32, 66), (SHUT - 6, 168), late=[0, 2, 4, 6, 3, 1], arc=0.12)
    a.swell(who, np.clip(2.5 / g.SIZE[who], 0, 1.3), (36, 66), (SHUT - 4, 166))
    a.go(3, [(0.1, 8.6, -3.4)], (30, 58), (SHUT, 170))
    a.swell(3, 0.6, (32, 60), (SHUT, 170))
    a.R[:] = 5.0 * smooth(46, OPENS + 6, f) * (1 + 0.10 * smooth(84, 98, f)) * (1 - np.clip((f - 122) / (SHUT - 122), 0, 1) ** 2)
    a.ring_at[:] = (0.1, 8.6, 1.4)
    k = np.arange(g.SMALL)
    th = k * 2.399963
    r = 7.6 + 1.6 * (k % 5) / 5
    about = np.stack([r * np.sin(th + 0.01 * f[:, None]), 8.6 + 0.92 * r * np.cos(th + 0.01 * f[:, None]), np.full((n + 1, g.SMALL), 2.2)], 2)
    about[:, :, 1] = np.maximum(about[:, :, 1], g.SIZE[SMALL] + 0.05)
    out = smooth(THROUGH - 4, THROUGH + 5, f) * (1 - smooth(THROUGH + 12, THROUGH + 40, f))  # something comes through, and they are put aside by it
    about += (np.stack([np.sin(th), 0.7 * np.cos(th), 0.9 + 0 * th], 1) * 3.0)[None] * out[:, None, None]
    a.go(SMALL, about, (30, 64), (SHUT - 8, 170), late=0.14 * k)
    a.light(who, 1.7, (52, 70), (118, 146), late=[0, 3, 6, 9, 12, 15])
    a.show(np.r_[who, 3], 0.0, (40, 66), (120, 150))
    a.wave((0, 8.6, 1.4), SHUT, 0.7, 0.10, speed=1.2, long=10.0)
    a.stiff(who, 1.4).stiff(SMALL, 1.5)
    a.mark(whole=[10], swap=[164], snd_dim=[2], snd_open=[40], snd_through=[THROUGH - 4], snd_shut=[SHUT], snd_glass=[156])
    return a


def everywhere():
    n = 132
    a = Throng('phase@2', n, stage=1, to=2)
    f = a.f
    a.shake(ALL, 0.10, held(f, 2, 20, 74, 84))
    hops = [(5, 10, (1.8, 2.6, 2.2)), (1, 20, (-1.6, -3.0, 3.4)), (0, 29, (-4.6, -4.2, 3.6)), (4, 37, (1.2, 5.4, -2.4)), (2, 44, (1.4, -2.2, 3.8)), (6, 50, (5.2, 1.4, -1.0)), (3, 56, (-0.6, 3.6, 2.0)), (5, 61, (-2.2, 5.0, 0.4)), (1, 66, (0.8, 3.2, -1.8)), (0, 70, (3.4, -3.6, 2.6))]
    for k, at, by in hops:  # one is here and is there, and then another, and there is less and less time between
        a.S[:, k] *= 1.0 - np.exp(-(((f - at) / 2.6) ** 4))
        a.P[:, k] += np.where((f >= at) & (f < 80), 1.0, 0.0)[:, None] * np.asarray(by, float)
        a.show(k, 0.0, (at - 3, at + 1), (82, 100))
        a.light(k, 1.5, (at, at + 2), (at + 4, at + 16))
    k = np.arange(g.SMALL)
    a.S[:, SMALL] *= 1.0 - np.exp(-(((f[:, None] - 14 - 58 * ((k * 0.618) % 1)) / 3.0) ** 4))
    d = np.stack([np.sin(k * 2.4), 0.5 * np.cos(k * 1.3), np.cos(k * 2.4)], 1) * 2.4
    a.P[:, SMALL] += np.where((f[:, None] >= 14 + 58 * ((k * 0.618) % 1)) & (f[:, None] < 80), 1.0, 0.0)[:, :, None] * d
    a.S *= (1.0 - np.exp(-((f - 80) / 5.0) ** 6))[:, None]  # all of him gone, and all of him back
    a.S[:, MID] = 1.0 + 1.2 * held(f, 74, 78, 82, 88)
    a.light(MID, 2.0, (74, 78), (84, 96))
    a.light(ALL, 1.6, (80, 84), (86, 112))
    a.wave((0, 7, 1), 85, 1.1, 0.12, speed=1.3, long=12.0)
    a.P[:, SMALL, 1] = np.maximum(a.P[:, SMALL, 1], g.SIZE[SMALL] + 0.04)
    a.stiff(ALL, HOPS)
    a.mark(whole=[10], swap=[80], snd_hop=[10, 29, 44, 56, 66], snd_gone=[76], snd_out=[84], snd_glass=[100, 118])
    return a


def death():
    n = 80
    a = Throng('death', n, stage=2, home=False)
    f = a.f
    a.wave((0, 5, 8), 1, 0.7, 0.10, speed=1.3, long=9.0)
    k = np.arange(g.SMALL)
    when = np.empty(g.COUNT)
    when[SMALL] = 6 + 46 * ((k * 0.618) % 1)
    when[[6, 4, 1, 0, 5, 2, 3]] = [12, 21, 30, 38, 45, 52, 60]
    when[MID] = 200
    t = f[:, None] - when[None]
    a.L += 0.8 * np.exp(-((t + 2) / 3.0) ** 2) - 0.9 * smooth(-1, 5, t)
    a.S *= 1.0 - smooth(-2, 9, t) ** 1.4
    to = a.P + (a.P[:, MID:MID + 1] - a.P) * 0.5
    a.P += (to - a.P) * smooth(-4, 10, t)[:, :, None]
    fall = smooth(20, 70, f)
    a.P[:, MID] += np.array([0.0, -2.6, 1.4]) * fall[:, None]
    a.S[:, MID] = 1.0 + 0.7 * smooth(30, 60, f) - 1.55 * smooth(66, 80, f)
    a.L[:, MID] = 1.0 + 1.0 * smooth(20, 60, f)
    a.E[:, MID] = 1 - smooth(10, 40, f)
    a.stiff(ALL, 2.2)
    a.mark(snd_knock=[1], snd_glass=[12, 21, 30, 38, 45, 52], snd_dim=[60], snd_last=[74])
    return a


def clips():
    return [a.clip() for a in (arrive(), opened(), everywhere(), death())]
