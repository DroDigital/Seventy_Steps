"""
Yog-Sothoth's blows (docs/creature_models/yog_sothoth.md; src/data/bossMovesLast.ts): none of them is a limb brought down. A globe fills with light
until its film goes white; all of him goes into the smallest and is here; they come out all at once; they swell until they touch. The frames are
the game's (tools/creatures/build/game.json). Metres.
"""

from __future__ import annotations

import numpy as np

import yog_sothoth_globes as g
from yog_sothoth_throng import G, MID, SMALL, TAU, Throng, after, held, smooth

ALL = np.arange(g.COUNT)
REST = np.setdiff1d(ALL, [MID])


def _round(n, r, y, z=0.0, turn=0.0, wide=1.0):
    a = turn + TAU * np.arange(n) / n
    return np.stack([wide * r * np.sin(a), np.full(n, y) if np.ndim(y) == 0 else y, z + r * np.cos(a)], 1)


def ray():
    """One globe comes to the front of the rest and fills with light, and they lean in behind it to look through."""
    a = Throng('yog_ray', 85)
    a.go(3, [(0.2, 8.4, 4.6)], (0, 26), (50, 78))
    a.go([0, 1, 2, 4, 5], [(0.2, 13.6, -1.0), (-3.4, 11.4, -1.6), (3.6, 11.3, -1.8), (-3.6, 4.6, -0.6), (3.6, 4.7, -0.8)], (4, 32), (52, 80), late=[0, 3, 5, 2, 6])
    halo = SMALL[np.r_[0:9, 27:43]]
    f = a.f
    ang = TAU * np.arange(len(halo)) / len(halo) + 0.0016 * np.minimum(f, 44)[:, None] ** 2 * 0.9
    rad = 5.4 - 1.9 * smooth(16, 42, f)
    ring = np.stack([0.2 + rad[:, None] * np.sin(ang), 8.4 + rad[:, None] * np.cos(ang), np.full(ang.shape, 6.0) + 1.6 * smooth(20, 43, f)[:, None]], 2)
    a.go(halo, ring, (6, 30), (45, 74), late=0.5 * (np.arange(len(halo)) % 5))
    a.light(3, 2.0, (8, 43), (46, 60))
    a.light(np.setdiff1d(REST, [3]), 0.45, (8, 40), (50, 74))
    a.swell(3, 1.12, (20, 43), (44, 52))
    a.add(3, (0, 0.1, -2.6), (44, 49), (52, 74))
    a.wave((0.2, 8.4, 6.0), 45, 0.5, 0.06, speed=1.3, long=8.0)
    a.light(3, 0.12, (47, 60), (62, 80))
    a.stiff(3, 1.5)
    a.mark(snd_glass=[4], snd_fill=[8], snd_light=[44])
    return a


def gate():
    """All of him goes into the smallest, the far ones first; and the smallest is somewhere else."""
    n = 45
    a = Throng('yog_gate', n, home=False)
    at = np.array([0.1, 4.2, 0.6])
    far = np.linalg.norm(a.P[0] - at, axis=1)
    late = 7.0 * (1.0 - far / far.max())
    a.go(REST, at, (0, 15), None, late=late[REST], arc=0.16)
    a.go(MID, at, (0, 12))
    a.swell(REST, 0.0, (4, 16), None, late=late[REST])
    a.swell(MID, 1.7, (6, 20))
    a.light(MID, 1.7, (8, 22), (26, 40))
    a.light(REST, 1.35, (3, 14))
    a.show(MID, 0.0, (18, 23), (27, 40))
    a.shake(MID, 0.10, smooth(16, 23, a.f) * (1 - 0.6 * smooth(26, 40, a.f)))
    a.swell(MID, 0.55, (30, 44))
    a.stiff(ALL, 3.0)
    a.mark(snd_draw=[1], snd_gone=[24])
    return a


def iris(start):
    """And they come out all at once."""
    n = 79
    a = Throng('yog_iris', n, start=start)
    at = np.array([0.1, 4.2, 0.6])
    inn = smooth(0, 1, 36.5 - a.f)  # held in the smallest till then
    burst = _round(6, 9.6, 3.4, turn=0.4)
    burst[:, 1] = [3.6, 3.3, 3.7, 3.5, 3.6, 3.4]
    f = a.f
    out = smooth(36, 41, f)
    back = smooth(46, 72, f)
    home = a.P.copy()
    size = a.S.copy()
    who = [1, 4, 6, 5, 2, 3]
    to = home.copy()
    for k, i in enumerate(who):
        to[:, i] = burst[k]
    to[:, 0] = (0.1, 11.5, 0.6)
    ang = TAU * np.arange(g.SMALL) * 0.381966
    r = 8.0 + 4.6 * ((np.arange(g.SMALL) * 7) % 10) / 10
    to[:, SMALL] = np.stack([r * np.sin(ang), 0.6 + 4.2 * ((np.arange(g.SMALL) * 3) % 7) / 7 + g.SIZE[SMALL], r * np.cos(ang)], 1)
    late = 0.8 * (ALL % 4)
    w = smooth(36, 41, f[:, None] - 0.4 * late)
    b = smooth(46, 72, f[:, None] - late)
    a.P = at + (to - at) * w[:, :, None] + (home - to) * b[:, :, None]
    a.S = size * smooth(35.5, 39.5, f[:, None] - 0.4 * late)
    a.S[:, MID] = 1.7 * 0.55 + (1.5 - 1.7 * 0.55) * smooth(10, 34, f) + (size[:, MID] - 1.5) * smooth(40, 60, f)
    a.P[:, MID] = at + (home[:, MID] - at) * smooth(44, 70, f)[:, None]
    a.shake(MID, 0.16, held(f, 8, 34, 36, 38))
    a.light(MID, 1.8, (12, 35), (40, 58))
    a.light(REST, 1.45, (34, 36), (40, 60))
    a.stiff(ALL, 4.0)
    a.mark(hit0=[37], hit1=[43], snd_fill=[8], snd_out=[37], snd_glass=[52, 62])
    return a


def spheres():
    """They swell, every one, until there is no room left between them, nor about them."""
    a = Throng('yog_spheres', 80)
    a.swell(ALL, 0.80, (2, 18), (22, 36), late=0.25 * (ALL % 7))
    to = np.array([(0.2, 17.0, -0.6), (-6.6, 12.8, -1.6), (6.8, 12.8, -1.8), (0.2, 11.4, 3.4), (-7.6, 6.2, 2.6), (7.6, 6.3, 2.2), (0.0, 5.0, 8.6)])
    a.go(G, to, (24, 39), (46, 72), late=[0, 1, 1, 0, 0, 0, 0])
    a.swell(G, [1.7, 1.75, 1.8, 1.5, 1.72, 1.7, 2.45], (25, 39), (45, 70), late=[0, 1, 2, 0, 1, 0, 0])
    d = a.P[0, SMALL] - [0.1, 6.0, 0.5]
    d /= np.linalg.norm(d, axis=1)[:, None]
    a.go(SMALL, a.P[0, SMALL] + d * [6.2, 4.0, 6.2], (24, 39), (46, 74), late=0.5 * (np.arange(g.SMALL) % 4))
    a.swell(SMALL, 1.9, (25, 39), (45, 70))
    a.shake(G, 0.10, held(a.f, 12, 34, 38, 46))
    a.light(ALL, 1.35, (30, 39), (44, 62))
    a.stiff(ALL, 1.9)
    a.mark(hit0=[38], hit1=[44], snd_draw=[2], snd_swell=[20], snd_glass=[40, 50, 58])
    return a


def quarters():
    """Four of them go out to the four quarters and are set down, and what they stand on is two moments."""
    a = Throng('yog_quarters', 97)
    who = [4, 1, 2, 5]
    spots = np.array([(-7.4, 3.9, 5.6), (-7.2, 3.8, -5.4), (7.2, 3.7, -5.6), (7.4, 4.0, 5.4)])
    up = spots + [0, 4.6, 0]
    f = a.f
    path = np.repeat(up[None], len(f), 0)
    path[:, :, 1] -= 4.6 * smooth(33, 46, f[:, None] - np.arange(4) * 0.0) ** 1.6
    a.go(who, path, (3, 32), (54, 86), late=[0, 3, 5, 2], arc=0.12)
    near = np.isin(g.HOST, who)
    for k, w in enumerate(who):
        mine = SMALL[g.HOST == w]
        ang = TAU * np.arange(len(mine)) / len(mine) + 0.5 * k
        rim = np.stack([spots[k, 0] + 4.4 * np.sin(ang), np.full(len(mine), 0.9), spots[k, 2] + 4.4 * np.cos(ang)], 1)
        a.go(mine, rim, (10, 44), (52, 86), late=np.arange(len(mine)) * 0.8)
    a.go(3, [(0.2, 9.6, 0.4)], (6, 34), (52, 84))
    a.go(6, [(0.0, 2.4, 1.2)], (6, 34), (52, 84))
    a.show(np.r_[who, SMALL[near]], 0.0, (24, 45), (56, 84))
    a.light(who, 1.5, (38, 46), (48, 66))
    a.wave((0, 0, 0), 47, 0.5, 0.05, speed=1.4)
    a.stiff(who, 1.7)
    a.mark(snd_glass=[4, 12, 20], snd_set=[46])
    return a


def storm():
    """They go up into a crown, and the light runs round in it from one to the next, faster, till it is let go."""
    a = Throng('yog_storm', 87)
    who = [1, 4, 6, 5, 2, 0]
    f = a.f
    spin = 0.006 * np.minimum(f, 46)[:, None] ** 1.25 * 1.1
    ang = 0.3 + TAU * np.arange(6)[None] / 6 + spin
    path = np.stack([5.0 * np.sin(ang), 14.0 + 0.8 * np.sin(ang * 2 + f[:, None] * 0.1), 5.0 * np.cos(ang)], 2)
    a.go(who, path, (2, 34), (48, 80), late=[2, 0, 1, 3, 4, 0], arc=0.1)
    a.go(3, [(0.2, 9.0, 0.3)], (4, 34), (48, 80))
    a.go(SMALL, a.P[0, SMALL] * [0.75, 0.8, 0.75] + [0, 5.2, 0], (4, 36), (46, 82), late=0.12 * (np.arange(g.SMALL) % 17))
    for k in range(7):
        i = [1, 4, 6, 5, 2, 0, 3][k]
        rate = 0.16 + 0.004 * np.minimum(f, 40)
        flick = np.maximum(np.sin(f * rate - k * 0.9), 0) ** 6
        a.L[:, i] += (0.9 * flick - 0.35) * held(f, 8, 24, 38, 41)
    a.light(ALL, 1.9, (38, 40), (41, 50))
    a.light(ALL, 0.35, (43, 50), (54, 78))
    a.wave((0, 14, 0), 41, 0.5, 0.05, speed=1.6)
    a.mark(snd_birds=[2], snd_glass=[14, 26], snd_bolt=[40])
    return a


def keeper():
    """The topmost draws up out of the rest and they go up after it; it hangs; and it comes down before him with all of them behind it."""
    n = 122
    a = Throng('yog_keeper', n)
    f = a.f
    high, down = np.array([0.0, 20.2, -1.5]), np.array([0.0, 1.95, 12.0])
    t = np.clip((f - 58) / (72 - 58), 0, 1)
    fall = t ** 2.3
    way = high + (down - high) * np.stack([fall, fall, t ** 1.25], 1) + np.stack([0 * f, 1.0 * np.sin(np.pi * np.clip((f - 44) / 16, 0, 1)), 0 * f], 1)
    a.go(0, way[:, None], (0, 40), (84, 112))
    a.swell(0, 1.55, (60, 71), (82, 104))
    tail = [1, 2, 3, 4, 5, 6]
    stand = np.array([(-2.6, 16.2, -2.4), (2.7, 15.8, -2.7), (0.2, 11.6, -1.2), (-3.2, 8.6, -0.6), (3.2, 8.4, -0.8), (0.0, 5.2, 1.6)])
    along = np.array([(-1.9, 4.4, 8.6), (2.0, 4.6, 8.2), (0.2, 5.4, 5.6), (-3.2, 4.4, 3.4), (3.3, 4.5, 3.0), (0.0, 2.6, 8.8)])
    for i, k in enumerate(tail):
        s = np.clip((f - 60 - 1.5 * i) / 14, 0, 1) ** 1.8
        a.go(k, (stand[i] + (along[i] - stand[i]) * s[:, None])[:, None], (6 + 3 * i, 42 + 2 * i), (84, 112), late=0.0)
    order = np.arange(g.SMALL)
    ang = order * 2.399963
    r = 0.6 + 2.0 * (order % 7) / 7
    col = np.stack([r * np.sin(ang), 5.0 + 14.0 * order / g.SMALL, r * np.cos(ang) - 1.4], 1)
    lay = np.stack([r * 1.25 * np.sin(ang), 1.2 + 5.6 * (1 - order / g.SMALL) + r * 0.4 * np.cos(ang), 1.5 + 9.6 * order / g.SMALL], 1)
    s = np.clip((f[:, None] - 61 - 0.12 * (g.SMALL - order)) / 12, 0, 1) ** 1.8
    a.go(SMALL, col + (lay - col) * s[:, :, None], (6, 44), (82, 114), late=0.14 * (g.SMALL - order))
    a.shake(0, 0.10, held(f, 40, 56, 57, 60))
    a.light(0, 1.75, (36, 58), (76, 96))
    a.light(np.r_[tail, SMALL], 0.6, (20, 56), (72, 100))
    a.wave((0, 1.0, 12.0), 73, 0.9, 0.12, speed=1.2, long=11.0)
    a.stiff(0, 3.2).stiff(tail, 2.0).stiff(SMALL, 1.6)
    a.mark(hit0=[72], hit1=[78], snd_glass=[4, 16, 28], snd_fill=[36], snd_fall=[72])
    return a


def _fan(k):
    """Where the sixth of a volley leaves (src/systems/projectiles.ts launch: a fan of 64 degrees)."""
    b = np.radians(-32 + 64 * k / 5)
    return np.array([np.sin(b), 0.0, np.cos(b)])


def volley():
    """Six small ones come out of the middle of him, stand before him in a row, and are let go."""
    a = Throng('yog_volley', 87)
    six = SMALL[[27, 45, 31, 36, 40, 33]]
    f = a.f
    start = np.array([0.1, 6.0, 4.0])
    to = np.array([_fan(k) * 8.6 + [0.0, 3.4 + 0.9 * np.sin(np.pi * k / 5), 0.0] for k in range(6)])
    away = np.array([_fan(k) * 13.5 + [0.0, 2.2, 0.0] for k in range(6)])
    path = start + (to - start) * smooth(10, 38, f[:, None] - np.arange(6) * 1.4)[:, :, None]
    path = path + (away - path) * (np.clip((f - 45) / 5, 0, 1) ** 1.5)[:, None, None]
    a.go(six, path, (0, 14), (51, 52))
    a.swell(six, 0.95 / g.SIZE[six], (8, 40), (52, 54))
    a.S[:, six] *= 1 - smooth(46, 50, f)[:, None] * (1 - smooth(56, 80, f[:, None] - np.arange(6) * 0.8))  # (gone with what they were let go as, and others come up)
    a.light(six, 1.6, (16, 44), (47, 52))
    a.go(3, [(0.2, 8.6, 0.2)], (4, 34), (48, 76))
    a.go(6, [(0.0, 2.3, 2.4)], (4, 32), (48, 76))
    a.add([1, 2, 4, 5], [(-0.9, 0.3, -0.5), (0.9, 0.3, -0.5), (-0.9, 0, -0.3), (0.9, 0, -0.3)], (6, 34), (46, 74), late=[0, 2, 4, 1])
    a.light(G, 0.6, (14, 42), (48, 72))
    a.wave((0, 5, 6), 46, 0.45, 0.05, speed=1.4)
    a.stiff(six, 2.6)
    a.mark(loose=[46], snd_glass=[10, 18, 26], snd_loose=[46])
    return a


def iris_sweep():
    """Four of them stand out of him in a cross, light is drawn from each to each through him, and the cross is turned."""
    a = Throng('yog_iris_sweep', 129)
    f = a.f
    who = [6, 5, 2, 4]  # before, to its left, behind, to its right
    turnin = 45.0 - 90.0 * np.clip((f - 50) / 44, 0, 1)
    ang = np.radians(turnin)[:, None] + TAU * np.arange(4)[None] / 4
    r = 7.6 + 0.35 * np.sin(0.22 * f)[:, None]
    y = np.array([2.7, 3.9, 3.7, 3.9])
    path = np.stack([r * np.sin(ang), np.broadcast_to(y, ang.shape), r * np.cos(ang)], 2)
    a.go(who, path, (2, 40), (96, 122), late=[0, 3, 6, 4], arc=0.1)
    a.go([0, 1, 3], [(0.1, 14.8, 0.2), (-1.7, 11.6, 0.0), (0.4, 8.6, 0.4)], (2, 40), (96, 122), late=[0, 3, 1])
    for k, w in enumerate(who):
        mine = SMALL[g.HOST == w]
        s = (np.arange(len(mine)) + 1) / (len(mine) + 1)
        line = np.stack([(1.4 + 9.6 * s) * np.sin(ang[:, k:k + 1]), np.full((len(f), len(mine)), 1.4) + 0.4 * np.sin(0.3 * f[:, None] + s * 9), (1.4 + 9.6 * s) * np.cos(ang[:, k:k + 1])], 2)
        a.go(mine, line, (8, 44), (95, 124), late=s * 3)
    a.light(who, 1.9, (24, 49), (92, 108))
    a.light([0, 1, 3], 0.4, (20, 48), (96, 120))
    a.shake(who, 0.06, held(f, 36, 49, 90, 96))
    a.stiff(who, 2.4).stiff(SMALL, 1.8)
    a.mark(snd_glass=[4, 12], snd_fill=[24], snd_sweep=[50])
    return a


def globes():
    """The small ones stream off him, two and two, all the way round: each as it goes is smaller, and behind it another comes up."""
    a = Throng('yog_globes', 156)
    f = a.f
    a.go(G, g.HOME[:7] * [0.8, 1.06, 0.8] + [0, 0.7, 0], (2, 34), (110, 146), late=[0, 2, 3, 1, 4, 5, 2])
    shots = [(38 + 6 * n, arm) for n in range(12) for arm in range(2)]
    for j, (t, arm) in enumerate(shots):
        i = SMALL[(j * 5 + 7) % g.SMALL]
        n = (t - 38) // 6
        b = arm * np.pi + np.radians(9.0 * n)
        d = np.array([np.sin(b), 0.0, np.cos(b)])
        wait = d * 6.6 + [0, 3.0 + 0.8 * (j % 3), 0]
        gone = d * 10.5 + [0, 1.4, 0]
        s = np.clip((f - (t - 7)) / 9, 0, 1) ** 1.6
        a.go(i, (wait + (gone - wait) * s[:, None])[:, None], (max(t - 34, 0), t - 6), (t + 7, t + 8))
        a.swell(i, 1.05 / g.SIZE[i], (max(t - 30, 0), t - 4), (t + 6, t + 8))
        a.S[:, i] *= 1 - smooth(t, t + 5, f) * (1 - smooth(min(t + 16, 128), min(t + 40, 148), f))
        a.light(i, 1.5, (t - 20, t - 3), (t + 4, t + 8))
        a.stiff(i, 3.0)
    w = held(f, 20, 40, 106, 128)
    ang = np.radians(9.0 / 6) * np.clip(f - 38, 0, 70) * w
    c, s = np.cos(ang)[:, None], np.sin(ang)[:, None]
    P = a.P[:, G].copy()
    a.P[:, G, 0], a.P[:, G, 2] = P[:, :, 0] * c + P[:, :, 2] * s, -P[:, :, 0] * s + P[:, :, 2] * c
    back = smooth(108, 138, f)[:, None, None]
    a.P[:, G] = a.P[:, G] * (1 - back) + P * back
    a.mark(snd_glass=[6, 18, 120], snd_stream=[38, 73])
    return a


def starfall():
    """They lie down and open, and there is a sky in them that is not this one; and it comes down."""
    a = Throng('yog_starfall', 95)
    flat = np.array([(0.2, 5.4, -0.6), (-6.2, 4.0, -3.4), (6.3, 3.9, -3.2), (0.2, 6.6, -0.8), (-6.6, 3.7, 3.2), (6.6, 3.8, 3.0), (0.0, 2.6, 6.6)])
    a.go(G, flat, (0, 34), (54, 86), late=[0, 3, 4, 1, 5, 6, 2])
    ang = np.arange(g.SMALL) * 2.399963
    r = 2.0 + 8.2 * np.sqrt(np.arange(g.SMALL) / g.SMALL)
    disc = np.stack([r * np.sin(ang), 8.4 + 0.10 * (r - 6) ** 2, r * np.cos(ang)], 1)
    f = a.f
    fly = disc[None] + np.stack([0 * f, 9.5 * np.clip((f - 40) / 14, 0, 1) ** 1.3, 0 * f], 1)[:, None]
    a.go(SMALL, fly, (4, 38), (60, 90), late=0.1 * np.arange(g.SMALL))
    a.show(ALL, 0.0, (10, 40), (56, 82), late=0.12 * ALL)
    a.light(G, 1.4, (30, 44), (46, 62))
    a.swell(G, 1.12, (20, 43), (46, 70))
    a.wave((0, 3, 0), 45, 0.6, 0.07, speed=1.5)
    a.mark(snd_glass=[4, 14], snd_open=[18], snd_loose=[44])
    return a


def maw():
    """He opens. The great ones stand round in a ring, and there is another place in it, and everything goes that way."""
    n = 87
    a = Throng('yog_maw', n, home=False)
    f = a.f
    who = [0, 2, 5, 6, 4, 1]
    turn = 0.010 * np.maximum(f - 10, 0)[:, None]
    ang = TAU * np.arange(6)[None] / 6 + turn
    ring = np.stack([0.1 + 6.0 * np.sin(ang), 9.0 + 6.0 * np.cos(ang), 2.0 + 0.5 * np.sin(2 * ang)], 2)
    ring[:, :, 1] = np.maximum(ring[:, :, 1], g.SIZE[who] * 0.86 + 0.3)
    a.go(who, ring, (0, 24), None, late=[0, 1, 2, 3, 2, 1], arc=0.1)
    a.swell(who, np.clip(2.35 / g.SIZE[who], 0, 1.25), (4, 26))
    a.go(3, [(0.1, 9.0, -1.6)], (0, 20))
    a.swell(3, 0.35, (2, 22))
    a.R[:] = 4.7 * smooth(12, 30, f) * (1 + 0.03 * np.sin(0.35 * f))
    a.ring_at[:] = (0.1, 9.0, 1.8)
    k = np.arange(g.SMALL)
    cyc = 34.0
    age = ((f[:, None] + k * cyc * 0.381966) % cyc) / cyc  # (in at the rim and gone in the middle, over and over)
    r = 11.0 * (1 - age) ** 0.8
    th = k * 2.399963 + 5.0 * age ** 1.5
    spiral = np.stack([0.1 + r * np.sin(th), 9.0 + r * np.cos(th) * 0.8, 2.4 + 5.0 * (1 - age) ** 2], 2)
    spiral[:, :, 1] = np.maximum(spiral[:, :, 1], g.SIZE[SMALL] + 0.05)
    a.go(SMALL, spiral, (6, 26))
    fade = np.minimum(smooth(0, 0.14, age), 1 - smooth(0.86, 1.0, age))
    a.S[:, SMALL] *= 1 + (fade - 1) * smooth(16, 28, f)[:, None]
    a.show(np.r_[who, 3], 0.0, (10, 30))
    a.light(who, 1.25, (12, 30))
    a.stiff(SMALL, 8.0).stiff(who, 1.4)
    a.mark(snd_open=[4], snd_pull=[26], snd_glass=[2, 12])
    return a


def maw_burst(start):
    """The ring draws wide, and is shut."""
    n = 74
    a = Throng('yog_maw_burst', n, start=start)
    f = a.f
    P0, S0 = start
    who = np.array([0, 2, 5, 6, 4, 1])
    c = np.array([0.1, 9.0, 2.0])
    home, size = a.P.copy(), a.S.copy()
    wide = c + (P0[who] - c) * 1.22
    shut = c * [1, 0.72, 1] + (P0[who] - c) * 0.16 + [0, 0, 1.6]
    path = P0[who] + (wide - P0[who]) * smooth(2, 19, f)[:, None, None]
    path = path + (shut - path) * (np.clip((f - 19) / 6, 0, 1) ** 2)[:, None, None]
    path[:, :, 1] = np.maximum(path[:, :, 1], 1.8)
    a.P[:, who] = path + (home[:, who] - path) * smooth(36, 66, f)[:, None, None]
    a.S[:, who] = S0[who] + (size[:, who] - S0[who]) * smooth(26, 34, f)[:, None]
    a.P[:, 3] = P0[3] + (home[:, 3] - P0[3]) * smooth(30, 60, f)[:, None]
    a.S[:, 3] = S0[3] + (size[:, 3] - S0[3]) * smooth(26, 40, f)
    a.R[:] = 4.7 * (1 + 0.03 * np.sin(0.35 * 87)) * (1 + 0.14 * smooth(2, 19, f)) * (1 - np.clip((f - 19) / 6, 0, 1) ** 2)
    a.ring_at[:] = (0.1, 9.0, 1.8)
    ang = np.arange(g.SMALL) * 2.399963
    far = np.stack([(9.5 + 4.0 * (np.arange(g.SMALL) % 5) / 5) * np.sin(ang), 1.0 + 3.4 * (np.arange(g.SMALL) % 7) / 7, (9.5 + 4.0 * (np.arange(g.SMALL) % 5) / 5) * np.cos(ang)], 1)
    mid = c * [1, 0.72, 1]
    gone = smooth(0, 12, f)
    out = smooth(24, 30, f)
    a.P[:, SMALL] = P0[SMALL] + (mid - P0[SMALL]) * gone[:, None, None]
    a.P[:, SMALL] += (far - a.P[:, SMALL]) * out[:, None, None]
    a.P[:, SMALL] += (home[:, SMALL] - a.P[:, SMALL]) * smooth(36, 68, f[:, None] - 0.8 * (np.arange(g.SMALL) % 5))[:, :, None]
    a.S[:, SMALL] = S0[SMALL] * (1 - gone)[:, None] + size[:, SMALL] * smooth(23, 27, f)[:, None]
    a.P[:, MID] = P0[MID] + (home[:, MID] - P0[MID]) * smooth(30, 60, f)[:, None]
    a.E[:, np.r_[who, 3]] = smooth(26, 50, f)[:, None]
    a.L[:, who] = 1.25 + 0.55 * held(f, 14, 23, 28, 44)[:, None] - 0.25 * smooth(44, 60, f)[:, None]
    a.stiff(ALL, 4.0)
    a.mark(hit0=[24], hit1=[30], snd_shut=[24], snd_glass=[40, 52])
    return a


def clips():
    a, m = gate(), maw()
    acts = [ray(), a, iris(after(a)), spheres(), quarters(), storm(), keeper(), volley(), iris_sweep(), globes(), starfall(), m, maw_burst(after(m))]
    return [c.clip() for c in acts]
