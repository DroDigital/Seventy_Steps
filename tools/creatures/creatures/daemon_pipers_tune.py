"""
How the Daemon Pipers move, whatever they do (docs/creature_models/daemon_pipers.md: "the two never look at each other and never breathe together. The
first plays; the second is late, and higher"). What is keyed is of the whole: the heap leans (`lean`), goes (`go`), turns (`spin`); each neck is
led (`sway_a`), stood up or let down (`rear_a`); each flute is dipped (`dip_a`). A note is breath: it swells low in the heap, goes up the neck as a
lump goes down a throat, and leaves at the flute's crack (`note`). Under all of it the heap is never of one outline: its lobes creep and its
skin wells up in one place and falls in at another (`MORPHS`). In the second half the necks are wound once about each other, the flutes stand out of
the top side by side, and they keep one time.
"""

from __future__ import annotations

from math import exp, sin, tau

import numpy as np

import daemon_pipers_rig as rig_
from acts import Act, ring, smooth

SIDES = ('a', 'b')
ARMS = tuple(rig_.ARMS)
LATE = {'a': 0.0, 'b': 19.0}  # frames the second is behind the first, in the first half
WELLS = 6
WOUND = {'neck': np.array([[2, 0, 0], [3, 0, 0], [3, 0, 0], [-1, 0, 0], [-7, 0, 0], [-12, 0, 0], [-14, 0, 0], [-12, 0, 0]], float), 'out': 5.0}  # each joint's turn when they are wound: the lips brought up

NEARER = {'a1': 0.0, 'a2': -0.12, 'a3': -0.24, 'b1': 0.0, 'b2': -0.16}  # wound, a flute is higher: each paw holds it nearer the lips

COIL = {'a1': 0.0, 'a2': 0.0, 'a3': 0.0, 'b1': 0.0, 'b2': 0.0}  # wound, how far round itself each arm goes to its paw (degrees)


class Tune(Act):
    ZERO = {'lean': np.zeros(3), 'go': np.zeros(3), 'spin': np.zeros(1), 'swell': np.zeros(1), 'slump': np.zeros(1), 'still': np.zeros(1),
            **{f'{k}_{s}': np.zeros(3) for k in ('sway', 'lips', 'dip', 'slid') for s in SIDES}, **{f'{k}_{s}': np.zeros(1) for k in ('rear', 'aim') for s in SIDES},
            **{f'lift_{a}': np.zeros(1) for a in ARMS}, **{f'slip_{a}': np.zeros(1) for a in ARMS}, 'paws': np.ones(1)}

    def __init__(self, *a, **more):
        super().__init__(*a, **more)
        self.breaths = {'a': [], 'b': []}  # (the frame a note leaves on, how hard)

    def note(self, side, *at, hard=1.0):
        self.breaths[side] += [(float(f), hard) for f in at]
        return self

    def aim(self, side, way, *keys):
        """Its flute laid along `way` (left, up, ahead) as far as the keys say."""
        way = np.array(way, float) / np.linalg.norm(way)
        self.keys('aim_' + side, *keys)
        return self.layer(lambda f, ch: ch.update({'aim_way_' + side: way}))

    def carried(self, stage):
        w = float(stage)
        ch = {'mass': np.zeros(3), 'mass_rot': np.zeros(3), 'heap': np.zeros((3, 3)), 'heap_go': np.array([[0, -0.02, 0], [0, -0.04, 0], [0, -0.05, 0]]) * w,
              'lobe': np.zeros((rig_.LOBES, 3)), 'fold': np.zeros((4, 2)), 'wind': np.array([360.0 * w]), 'gather': np.array([w]), 'apart': np.array([0.185]), 'deep': np.array([0.56]), 'sunk_a': np.zeros(1), 'sunk_b': np.zeros(1), 'lies': np.zeros(1), 'together': np.array([w])}
        for side, s in rig_.SIDES.items():
            ch['neck_' + side] = (WOUND['neck'] + np.array([0.0, WOUND['out'] * s * 0.2, 0.0])) * w
            ch['lip_' + side] = np.array([-4.0, 13.0 * s, 0.0]) * w
            ch['flute_' + side] = np.array([(-20.0 if side == 'a' else -13.0), 20.0 * s, 0.0]) * w
            ch['slid_' + side], ch['aim_' + side], ch['aim_way_' + side] = np.zeros(3), np.zeros(1), np.array([0.0, 0.0, 1.0])
            ch['lie_' + side], ch['lie_way_' + side], ch['lie_roll_' + side] = np.zeros(3), np.array([0.0, 0.0, 1.0]), np.zeros(1)
        for a in ARMS:
            for k, n in (('slip', 1), ('lift', 1), ('roll', 1), ('into', 1)):
                ch[f'{k}_{a}'] = np.zeros(n)
            ch['slip_' + a] = np.array([NEARER[a] * w])
            ch['coil_' + a] = np.array([COIL[a] * w])
        return ch

    def change(self, f):
        return smooth(0.20, 0.80, f / self.frames)

    def _breath(self, side, f, u):
        """How swollen a neck is `u` of the way up it (0..1) by the notes on their way."""
        out = 0.0
        for at, hard in self.breaths[side]:
            for f0 in ((at, at - self.frames, at + self.frames) if self.loop else (at,)):
                x = f - (f0 - 5.0 - 17.0 * (1.0 - u))
                out += hard * exp(-0.5 * (x / 4.6) ** 2)
        return out * self.env(f)

    def _blown(self, side, f):
        """The note as it leaves: a kick, and what is left of it."""
        out = 0.0
        for at, hard in self.breaths[side]:
            for f0 in ((at, at - self.frames) if self.loop else (at,)):
                out += hard * ring(f - f0 + 2.0, 15.0, 7.0)
        return out * self.env(f)

    def pose(self, ch, f, env):
        go = env * (1.0 - float(self.read('still', f)[0]))
        both = float(ch['together'][0])
        lean = [self.late('lean', f, 3.0 * i) for i in range(16)]
        # the heap
        low = 0.5 * (self._breath('a', f, -0.25) + self._breath('b', f, -0.25))  # (a note is drawn from here)
        swell = float(self.late('swell', f, 0)[0]) + 0.75 * low
        breath = self.beat(f, 150.0, 0.3) * go
        slump = float(self.read('slump', f)[0])
        ch['mass'] += self.read('go', f)
        ch['mass_rot'] += [0.0, float(self.read('spin', f)[0]), 0.0]
        for i in range(3):
            ch['heap'][i] += lean[i] * 0.16 + go * np.array([1.6 * self.beat(f - 9 * i, 170.0, 0.9), 1.4 * self.beat(f - 9 * i, 260.0, 2.2), 1.9 * self.beat(f - 9 * i, 210.0, 1.7)])
            ch['heap_go'][i] += [0.0, 0.020 * swell + 0.008 * breath - 0.075 * slump, 0.0]
            s = (0.030 + 0.012 * i) * (breath + 2.2 * swell) + 0.10 * slump
            ch[f'scale_heap{i + 1}'] = np.array([1.0 + s, 1.0 + 0.35 * s - 0.12 * slump, 1.0 + s])
        for k in range(rig_.LOBES):
            t = self.beat(f, 130.0 + 23.0 * (k * 5 % 7), 1.3 * k)
            u = self.beat(f, 180.0 + 19.0 * (k * 3 % 5), 0.7 * k + 2.0)
            b = tau * k / rig_.LOBES
            into = 0.0022 * float(lean[1] @ [np.cos(b), 0.0, -np.sin(b)])  # (it is squeezed out on the side it leans to)
            ch['lobe'][k] += go * np.array([0.030 * t, 0.018 * u, 0.020 * self.beat(f, 240.0, 1.9 * k)]) + [0.022 * swell + into + 0.10 * slump, -0.01 * swell - 0.02 * slump, 0.0]
            s = 0.06 * go * u + 0.05 * swell
            ch[f'scale_lobe{k}'] = np.array([1.0 + s, 1.0 + 0.8 * s, 1.0 + s])
        for k in range(4):
            ch['fold'][k] += go * np.array([0.022 * self.beat(f, 200.0 + 21.0 * k, 2.1 * k), 0.020 * self.beat(f, 160.0 + 17.0 * k, 1.1 * k)]) + [0.03 * slump, 0.02 * swell]
        for k in range(WELLS):
            ch[f'morph_well{k}'] = np.array([(0.55 * self.beat(f, 210.0 + 31.0 * k, 1.7 * k) + 0.25 * self.beat(f, 95.0 + 13.0 * k, 0.9 * k)) * (0.35 + 0.65 * go) + (0.25 if k % 2 else -0.1) * swell])
        # the necks
        for side, s in rig_.SIDES.items():
            late = LATE[side] * (1.0 - both)
            sway, rear = [self.late('sway_' + side, f, 1.8 * i) for i in range(rig_.NECK)], [float(self.late('rear_' + side, f, 1.5 * i)[0]) for i in range(rig_.NECK)]
            blown = self._blown(side, f)
            ch[f'scale_lip_{side}'] = np.ones(3) * (1.0 + 0.16 * self._breath(side, f, 1.12))
            for i in range(rig_.NECK):
                seed = (0.0 if side == 'a' else 2.4) * (1.0 - both)
                g, h = f - late - 5.0 * i, f - late * 1.3 - 6.0 * i
                own = np.array([1.5 * self.beat(g, 128.0, 0.4 + seed), 1.3 * self.beat(h, 190.0, 1.5 + seed), 1.7 * self.beat(g, 160.0, 2.6 + seed)]) * go * (1.0 - 0.35 * both)
                up = np.array([-7.0, -5.0, -3.0, 4.0, 5.0, 3.0, 1.0, 0.0])[i] * rear[i]  # (stood up: its back straightens and its top bends over)
                ch['neck_' + side][i] += sway[i] / rig_.NECK + own + [up, 0.0, 0.0] + lean[min(15, 3 + i)] * 0.030 - np.array([0.55 * blown * (i > 3), 0.0, 0.0])
                n = f'scale_neck_{side}{i + 1}'
                v = 0.30 * self._breath(side, f, i / (rig_.NECK - 1)) + 0.02 * self.beat(g, 128.0, 1.0) * go
                ch[n] = np.array([1.0 + v, 1.0 + 0.5 * v, 1.0 + v])
            ch['lip_' + side] += self.late('lips_' + side, f, 14.0)
            ch['flute_' + side] += self.late('dip_' + side, f, 0.0) + np.array([-3.4 * blown, 0.9 * blown, 0.0]) + go * np.array([1.2 * self.beat(f - late, 105.0, 0.8 + s), 1.4 * self.beat(f - late, 175.0, 1.1 + s), 0.0])
            ch['slid_' + side] += self.read('slid_' + side, f)
            ch['aim_' + side] = self.read('aim_' + side, f)
        # the paws: laid on the holes, taken off them, never in time with what is heard
        much = float(self.read('paws', f)[0]) * env
        for j, a in enumerate(ARMS):
            t = self.beat(f - 7.0 * j, 74.0 + 11.0 * (j * 2 % 5), 1.9 * j)
            up = max(0.0, t - 0.35) / 0.65
            side = rig_.ARMS[a][0]
            ch['lift_' + a] += 0.045 * much * up + 0.02 * max(0.0, self._blown(side, f)) + self.late('lift_' + a, f, 0.0)
            ch['slip_' + a] += 0.030 * much * self.beat(f, 170.0 + 13.0 * j, 0.8 * j) + self.late('slip_' + a, f, 0.0)
            ch['roll_' + a] += 5.0 * much * self.beat(f, 120.0 + 9.0 * j, 1.2 * j)


def creep(a, much, cycle, way=(0.0, 1.0), lifts=0.05):
    """The heap goes on its lobes toward `way` (x, z), as a snail's foot goes: each reaches ahead, is stood on, and is left behind (planted for six
    tenths of the time). `much` (metres) is how far a lobe is carried; one goes round every `cycle` frames."""
    wx, wz = np.array(way, float) / np.hypot(*way)

    def goes(f, ch):
        e = a.env(f)
        for k in range(rig_.LOBES):
            b = tau * k / rig_.LOBES
            ahead = np.sin(b) * wx + np.cos(b) * wz
            t = (f / cycle + 0.30 * ahead + 0.11 * (k % 3)) % 1.0
            if t < 0.6:
                d, up = 0.5 - t / 0.6, 0.0
            else:
                u = (t - 0.6) / 0.4
                d, up = -0.5 + smooth(0.0, 1.0, u), sin(np.pi * u)
            dx, dz = wx * d * much * e, wz * d * much * e
            ch['lobe'][k] += [dx * np.sin(b) + dz * np.cos(b), lifts * up * e, dx * np.cos(b) - dz * np.sin(b)]
            s = 0.10 * up * e
            ch[f'scale_lobe{k}'] = ch[f'scale_lobe{k}'] * np.array([1.0 + s, 1.0 + s, 1.0 + s])
        for i in range(3):  # what is over it is dragged, and catches up twice a cycle
            u = tau * (f / cycle * 2.0 - 0.10 * i)
            ch['heap'][i] += e * np.array([-1.6 * sin(u) * wz, 0.0, 1.6 * sin(u) * wx])
            ch['heap_go'][i] += e * np.array([0.010 * wx * sin(u), 0.008 * sin(u + 1.0), 0.010 * wz * sin(u)])
    return a.layer(goes)
