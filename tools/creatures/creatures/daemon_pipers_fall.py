"""
The Daemon Pipers found, fallen into step, and stopped (docs/creature_models/daemon_pipers.md). Found, there is one, low in its heap, with a paw on a
flute; then "the dance has not stopped. It is not going to", and the second stands up out of the first. At half their strength the second, that has
been late all the while, catches the first up: a stumble, a swallowed note, and they are on it together, and the two necks wind once about each
other. Nothing opens and nothing bleeds. Killed, they ripple thin as a plucked string does, and it snaps; the flutes fall last, and one rolls.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import daemon_pipers_rig as rig_
from acts import held, ring, smooth
from daemon_pipers_tune import Tune

RISES = 190  # its scene bids it at 0.1 s: the second stands up at 3.2


def small(ch, names, k):
    for b in names:
        ch['scale_' + b] = np.ones(3) * k * ch.get('scale_' + b, np.ones(3))


def arrive():
    n = 400
    a = Tune('arrive', n)
    a.note('a', 62, 118, 170, 236, 330).note('b', 292, 352)
    a.keys('slump', (0, 1.0), (150, 0.9), (RISES + 20, 1.1), (RISES + 62, -0.4), (320, 0.0))
    a.keys('rear_a', (0, -1.7), (130, -1.4), (RISES, -1.8), (270, 0.6), (330, 0.0))
    a.keys('sway_a', (0, (26, 6, -4)), (90, (18, -6, 5)), (150, (28, 4, -6)), (RISES + 6, (34, 10, 8)), (272, (-12, -6, 6)), (340, (0, 0, 0)))
    a.keys('dip_a', (0, (-20, 0, 0)), (150, (-14, 5, 0)), (RISES + 10, (-24, -6, 0)), (280, (6, 0, 0)), (340, (0, 0, 0)))
    a.keys('lean', (0, (4, 0, -6)), (150, (5, 0, -4)), (RISES + 16, (3, 0, -15)), (RISES + 66, (-3, 0, 6)), (300, (0, 0, 0)))
    a.keys('sway_b', (0, (0, 0, 0)), (RISES + 30, (26, 0, 0)), (RISES + 78, (-26, 9, 6)), (300, (13, -5, -4)), (350, (0, 0, 0)))
    a.keys('dip_b', (0, (0, 0, 0)), (RISES + 60, (24, 0, 0)), (RISES + 92, (-16, 0, 0)), (312, (5, 0, 0)), (350, (0, 0, 0)))

    def second(f, ch):
        k = 1.0 - smooth(RISES, RISES + 74, f) + 0.07 * ring(f - RISES - 66, 34.0, 18.0)
        ch['sunk_b'] = np.array([max(0.0, k)])
        if k > 0.0:
            small(ch, [*rig_.neck_bones('b'), 'lip_b'], 1.0 - 0.5 * k)
        flute = smooth(RISES + 14, RISES + 46, f)
        if flute < 1.0:
            small(ch, ['flute_b'], 0.02 + 0.98 * flute)
        limbs = smooth(RISES + 34, RISES + 86, f)
        if limbs < 1.0:
            for v in ('b1', 'b2'):
                small(ch, rig_.arm_bones(v), 0.05 + 0.95 * limbs)
                ch['into_' + v] = np.array([1.0 - limbs])
        w = held(f, RISES - 30, RISES + 10, RISES + 30, RISES + 80)  # (something is coming up inside the heap)
        ch['heap_go'][2] += [0.05 * w, 0.06 * w, 0.0]
        ch['scale_heap3'] = ch['scale_heap3'] * (1.0 + 0.16 * w)
        ch['scale_heap2'] = ch['scale_heap2'] * (1.0 + 0.08 * held(f, RISES - 50, RISES - 14, RISES, RISES + 40))
    a.layer(second)
    a.mark(snd_pipe=[58, 166], snd_pipe2=[288], snd_wet=[RISES - 30, RISES + 24], snd_stand=[RISES + 2], snd_breath=[RISES + 60], rises=[0], whole=[20])
    return a


def phase():
    """Into step. Two seconds and a little."""
    n = 144
    a = Tune('phase', n, stage=0, to=1)
    a.note('a', 22, 112, hard=1.2).note('b', 34, hard=0.9).note('b', 112, hard=1.2)
    a.keys('sway_a', (18, (-12, 0, 6)), (36, (12, -8, -8)), (52, (-6, 6, 3)), (92, (-8, 0, 0)), (114, (12, 0, 0)), (130, (-3, 0, 0)))
    a.keys('sway_b', (24, (-8, 6, -6)), (40, (22, -14, 14), 'in'), (50, (-22, 10, -8), 'out'), (66, (8, 0, 0)), (92, (-8, 0, 0)), (114, (12, 0, 0)), (130, (-3, 0, 0)))  # (the stumble is the second's)
    a.keys('dip_b', (36, (0, 0, 0)), (43, (26, -10, 0), 'in'), (56, (-14, 5, 0)), (74, (0, 0, 0)))
    a.keys('dip_a', (40, (0, 0, 0)), (52, (8, 6, 0)), (74, (0, 0, 0)))
    a.keys('slump', (44, 0.7, 'in'), (60, 0.2), (88, -0.9), (112, 0.4, 'in'), (128, -0.1))
    a.keys('swell', (44, -0.9), (92, 2.3), (112, -0.7, 'in'), (130, 0.2))
    a.keys('lean', (40, (4, 0, 7)), (62, (-3, 0, -8)), (84, (-4, 0, 5)), (112, (7, 0, 0), 'in'), (130, (-1, 0, 0)))
    a.keys('rear_a', (52, -0.4), (88, 0.7), (112, 0.0))
    a.keys('rear_b', (46, -0.9), (88, 0.7), (112, 0.0))

    def follows(f, ch):  # what is wound is drawn round with it, and lets go, and settles
        w = held(f, 40, 70, 84, 116)
        for i in range(3):
            ch['heap'][i] += [0.0, 13.0 * w * (i + 1) / 3 - 5.0 * ring(f - 104, 26.0, 11.0) * (1 - smooth(130, n, f)), 0.0]
        for j, v in enumerate(rig_.ARMS):  # each paw loses its flute, and finds it again
            u = held(f, 50 + 5 * j, 66 + 5 * j, 84 + 4 * j, 108 + 4 * j)
            ch['lift_' + v] = ch['lift_' + v] + 0.13 * u
    a.layer(follows)
    a.mark(swap=[120], snd_swallow=[41], snd_wind=[52], snd_wet=[86], snd_breath=[88], snd_pipe=[110], snd_pipe2=[110])
    return a


def death():
    """A long wrong note; and it snaps."""
    n = 80
    snap = 46
    a = Tune('death', n, stage=1, home=False)
    a.keys('still', (6, 0.0), (20, 1.0), (n, 1.0))
    a.keys('paws', (4, 1.0), (14, 0.0), (n, 0.0))
    for s, k in (('a', -1.0), ('b', 1.0)):
        a.keys('sway_' + s, (8, (24, 9 * k, 0), 'out'), (30, (-12, 0, 0)), (snap, (-14, 0, 0)), (n, (0, 0, 0)))
        a.keys('dip_' + s, (8, (22, 12 * k, 0), 'out'), (30, (-34, 0, 0)), (snap, (-38, 0, 0)), (n, (-38, 0, 0)))
        a.keys('rear_' + s, (8, -0.6), (34, 1.8), (snap, 2.0), (n, 0.0))

    flat = {'a': (np.array([-0.20, 0.0, 0.98]), np.array([-0.30, 0.062, 0.12])), 'b': (np.array([0.88, 0.0, 0.47]), np.array([-0.06, 0.062, 0.42]))}

    def string(f, ch):
        thin = smooth(10, 38, f)
        ripple = held(f, 8, 26, snap - 2, snap)
        gone = smooth(snap, snap + 13, f)
        ch['apart'], ch['deep'] = np.array([0.185 - 0.125 * thin]), np.array([0.03])
        lean = 1.0 - 0.66 * thin
        for i in range(3):
            ch['heap_go'][i] += [0.0, 0.16 * thin * (1.0 - gone) - 0.19 * gone, 0.0]
            j = ripple * sin(tau * (f / 5.0 - 0.16 * i)) * (0.5 + 0.5 * f / snap)
            ch['heap_go'][i] += [0.05 * j, 0.0, 0.02 * j]
        for b in [*rig_.HEAPS, 'fold0', 'fold1', 'fold2', 'fold3']:
            v = np.array([lean, 1.0 + 0.20 * thin, lean]) * (1.0 - gone) + np.array([1.25, 0.16, 1.25]) * gone
            if b.startswith('heap'):
                ch['scale_' + b] = ch['scale_' + b] * v
        for k in range(rig_.LOBES):
            ch['lobe'][k] += [-0.27 * thin * (1.0 - gone) + 0.16 * gone, -0.03 * gone + 0.02 * ripple * sin(tau * f / 5.0 + k), 0.0]
            v = np.array([1.0 - 0.45 * thin, 1.0 + 0.25 * thin, 1.0 - 0.45 * thin]) * (1.0 - gone) + np.array([1.30, 0.42, 1.30]) * gone
            ch[f'scale_lobe{k}'] = ch[f'scale_lobe{k}'] * v
        for k in range(4):
            ch['fold'][k] += [0.30 * gone, -0.22 * thin * (1.0 - gone) + 0.10 * gone]
        for s in rig_.SIDES:
            ch['sunk_' + s] = np.array([0.98 * smooth(snap, snap + 10, f)])
            for i in range(rig_.NECK):
                j = ripple * sin(tau * (f / 5.0 - 0.21 * i)) * (0.4 + 0.6 * f / snap)
                ch['neck_' + s][i] += [3.0 * j, 0.0, 9.0 * j]
                ch[f'scale_neck_{s}{i + 1}'] = ch[f'scale_neck_{s}{i + 1}'] * np.array([lean, 1.0 + 0.12 * thin, lean]) * (1.0 - 0.90 * gone)
            ch[f'scale_lip_{s}'] = ch[f'scale_lip_{s}'] * (1.0 - 0.45 * thin) * (1.0 - 0.8 * gone)
        for v in rig_.ARMS:
            small(ch, rig_.arm_bones(v), (1.0 - 0.40 * thin) * (1.0 - 0.98 * smooth(snap - 2, snap + 9, f)))
            ch['lift_' + v] = ch['lift_' + v] + 0.10 * smooth(snap - 4, snap + 2, f)
            ch['into_' + v] = np.array([smooth(snap - 1, snap + 8, f)])
        # the flutes: they are where they were for a moment, with nothing holding them
        t = max(0.0, (f - snap - 2) / 16.0)
        fell = min(1.0, t * t)
        ch['lies'] = np.array([fell if f > snap else 0.0])
        for s in rig_.SIDES:
            to, at = flat[s]
            roll = 0.0 if s == 'a' else 300.0 * smooth(63, 79, f)
            hop = 0.09 * abs(sin(np.pi * min(1.0, max(0.0, (f - 64) / 9.0)))) * (1.0 if s == 'a' else 0.5)
            ch['lie_' + s] = at + [0.30 * smooth(63, 79, f) if s == 'b' else 0.0, hop, 0.0]
            ch['lie_way_' + s] = to / np.linalg.norm(to)
            ch['lie_roll_' + s] = np.array([roll])
    a.layer(string)
    return a.mark(snd_crack=[3], snd_breath=[10], snd_snap=[snap], snd_wet=[snap + 5], snd_flute=[64])


def clips():
    return [c for a in (arrive(), phase(), death()) for c in a.clips()]
