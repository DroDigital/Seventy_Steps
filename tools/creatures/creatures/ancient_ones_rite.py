"""
How one of the Ancient Ones moves, whatever it does (docs/creature_models/ancient_ones.md: "a slight, curious swaying", "chanted and nodded"). It is
not angry, and never looks it: it is at a rite. What is keyed is of the whole of it: `lean` (its trunk), `nod` (its hood), `go`; the seat takes that
first, each joint of the spine later, the hood after them and the mitre last of all; what hangs is later still, and the hem hardly knows. In the
second half it sleeps: it is let down in itself until the mitre's point hangs over its knees, it breathes, and what it does the sceptre does.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import ancient_ones_rig as rig_
from acts import Act, ring, smooth  # noqa: F401 (what a clip is written with)

HEMS = rig_.HEMS
SHARE = np.array([0.13, 0.15, 0.17, 0.18, 0.19, 0.18])  # of a lean, up the spine
ASLEEP = {'spine': (-7.0, 5.0, 13.0, 18.0, 21.0, 20.0), 'head': 55.0}  # how far each joint has let go, pitched forward
SWAY = 118.0  # frames a sway takes: the rhythm all of them keep (src/data/keepingTime.ts has the eight behind it do the same)


class Rite(Act):
    ZERO = {'lean': np.zeros(3), 'nod': np.zeros(3), 'go': np.zeros(3), 'grip': np.zeros(3), 'rod': np.zeros(3), 'slide': np.zeros(1), 'free': np.zeros(1),
            'stone': np.zeros(3), 'stone_rot': np.zeros(3), 'flare': np.zeros(1), 'light': np.zeros(1), 'swell': np.zeros(1), 'still': np.zeros(1), 'knees': np.zeros(6)}

    def __init__(self, *a, sway=1.0, **more):
        super().__init__(*a, **more)
        self.sway = sway

    def carried(self, stage):
        spine = np.zeros((6, 3))
        if stage:
            spine[:, 0] = ASLEEP['spine']
            spine[:, 2] = (1.0, 1.0, 2.0, 2.0, 2.0, 1.0)
        return {'stone': np.zeros(3), 'stone_rot': np.zeros(3), 'seat': np.array([0.0, -0.05, -0.04]) * stage, 'seat_rot': np.zeros(3), 'spine': spine,
                'head': np.array([ASLEEP['head'], 6.0, 5.0]) * stage, 'mitre': np.array([[3.0, 0, 0], [4.0, 0, 0]]) * stage, 'tall': np.ones(1),
                'grip': np.array([0.03, -0.10, 0.03]) * stage, 'goes': np.array([0.55 - 0.33 * stage]), 'free': np.zeros(1), 'rod': np.zeros(3), 'slide': np.zeros(1),
                'drape': np.zeros((3, 2, 2)), 'cape': np.array([0.0, 0.0, 0.0, 0.0]), 'knee': np.zeros((2, 3)), 'hem': np.zeros((HEMS, 2, 2)), 'halo': np.zeros(3),
                'light': np.array([1.0 - stage])}

    def change(self, f):
        return smooth(0.16, 0.70, f / self.frames)

    def pose(self, ch, f, env):
        asleep = float(1.0 - ch['light'][0]) if self.to == self.stage else self.change(f)
        still = env * (1.0 - float(self.read('still', f)[0]))
        n = self.frames
        # the sway: over and back, a little round with it, and a nod in every third
        beat = self.sway * still * (1.0 - 0.72 * asleep)

        def over(lag):
            return self.beat(f - lag, SWAY, 0.4), self.beat(f - lag, 0.5 * SWAY, 1.3), self.beat(f - lag, 1.5 * SWAY, 2.2)
        for i in range(6):
            lag = 5.0 * i
            a, b, c = over(lag)
            sway = beat * np.array([0.6 * b + 0.6 * c, 0.9 * c, 1.9 * a])
            ch['spine'][i] += SHARE[i] * self.late('lean', f, lag) + sway
        breath = self.beat(f, 210.0 if asleep > 0.5 else 170.0, 0.6) * env * (0.7 + 0.8 * asleep) + 3.0 * float(self.late('swell', f, 0)[0])
        a, b, c = over(34.0)
        ch['head'] += self.late('nod', f, 5) + beat * np.array([2.4 * max(0.0, c) + 1.0 * b, 1.5 * c, -3.0 * a]) + np.array([1.6, 0.0, 0.0]) * breath * asleep
        slow = (self.late('lean', f, 34) - self.late('lean', f, 22)) * 0.35 + (self.late('nod', f, 15) - self.late('nod', f, 5)) * 0.30
        a2, b2, _ = over(46.0)
        ch['mitre'][0] += np.clip(0.6 * slow, -9.0, 9.0) + beat * np.array([0.5 * b2, 0.0, 0.8 * a2])
        ch['mitre'][1] += np.clip(slow, -12.0, 12.0) + beat * np.array([0.8 * b2, 0.0, 1.1 * a2])
        ch['seat'] += self.late('go', f, 0) + beat * np.array([0.010 * over(-6.0)[0], 0.0, 0.0]) + np.array([0.0, 0.006, 0.0]) * breath
        for i, s in enumerate((0.0, 0.010, 0.020, 0.026, 0.020, 0.010)):
            v = s * breath
            ch['scale_' + rig_.SPINE[i]] = np.array([1.0 + v, 1.0 + 0.3 * v, 1.0 + 1.3 * v])
        ch['stone'] += self.read('stone', f)
        ch['stone_rot'] += self.read('stone_rot', f)
        # the fold and what it holds
        for k in ('grip', 'rod', 'slide', 'free'):
            ch[k] += self.read(k, f)
        ch['grip'] += beat * np.array([0.010 * a, 0.012 * b, 0.010 * c]) + np.array([0.0, 0.010, 0.004]) * breath
        for i, name in enumerate(('L', 'R')):  # what is where knees might be is moved, now one and now the other
            t = self.beat(f, 260.0 + 60.0 * i, 1.9 * i + 0.3)
            ch['knee'][i] += self.late('knees', f, 4.0 * i)[3 * i:3 * i + 3] + env * np.array([0.020 * t, 0.012 * self.beat(f, 190.0, 0.7 + i), 0.016 * self.beat(f, 230.0, 2.0 * i)])
        # what hangs
        g = self.read('grip', f) + 0.004 * self.late('lean', f, 15)[[2, 1, 0]] * [-1, 0, 1]
        g0 = self.late('grip', f, 7) + 0.004 * self.late('lean', f, 22)[[2, 1, 0]] * [-1, 0, 1]
        g1 = self.late('grip', f, 15) + 0.004 * self.late('lean', f, 30)[[2, 1, 0]] * [-1, 0, 1]
        flare = float(self.late('flare', f, 5)[0])
        for k in range(3):
            for j, d in enumerate((g - g0, g0 - g1)):
                ch['drape'][k, j] += np.clip(np.array([d[2], -d[0]]) * (110.0 + 30.0 * j) + np.array([-22.0 * d[1], 0.0]), -26.0, 26.0)
                ch['drape'][k, j] += env * (1.6 + 1.2 * j) * np.array([self.beat(f, 150.0 + 14 * k, 1.1 * k - 0.9 * j), self.beat(f, 190.0 - 11 * k, 2.3 * k - 0.8 * j)]) + [0.0, 3.0 * flare]
        wag = self.late('lean', f, 26) - self.late('lean', f, 36)
        for i, (way, bearing) in enumerate(((np.array([0, 1.0]), 0.0), (np.array([1.0, 0]), 90.0), (np.array([0, -1.0]), 180.0), (np.array([-1.0, 0]), 270.0))):
            ch['cape'][i] += np.clip(0.8 * float(np.array([wag[2], -wag[0]]) @ way), -9.0, 9.0) + 9.0 * flare + env * (1.2 + 1.4 * self.beat(f, 140.0 + 9 * i, 1.7 * i))
        swing = self.late('lean', f, 18) - self.late('lean', f, 34)
        round_ = float((self.late('lean', f, 14) - self.late('lean', f, 30))[1])
        for k in range(HEMS):
            b = tau * k / HEMS
            out = np.clip(-0.16 * (sin(b) * -swing[2] + np.cos(b) * swing[0]), -4.0, 6.0)
            run = 0.9 * self.beat(f, 230.0, 0.0 + b) * env  # (a slow wave goes round it: it is a great deal of cloth)
            ch['hem'][k, 0] += [max(-1.0, out + 0.6 * run) + 6.0 * flare, -0.12 * round_ + 0.8 * run]
            ch['hem'][k, 1] += [max(-1.5, 1.6 * out + 0.7 + 1.1 * self.beat(f - 14.0, 230.0, 0.0 + b) * env) + 10.0 * flare, -0.20 * round_ + 1.1 * run]
        # the light
        light = max(0.0, float(ch['light'][0]) + float(self.read('light', f)[0]))
        s = light * (1.0 + 0.045 * self.beat(f, 96.0, 0.9) * env)
        ch['scale_nimbus'] = np.array([s, s, 1.0]) if s > 0.012 else np.array([0.012, 0.012, 1.0])
        ch['halo'] = ch['halo'] + [0.0, 0.0, 20.0 * self.beat(f, 300.0, 0.5) * env]


def stone_beats(a, at, hard=1.0):
    """The sceptre let down on the stone at `at`: the stone takes it, and so does all that is on it."""
    n = a.frames

    def takes(f, ch):
        j = hard * ring(f - at, 13.0, 6.0) * (1.0 - smooth(n - 10, n, f))
        ch['stone'] = ch['stone'] - [0.0, 0.010 * j, 0.0]
        for i in range(6):
            ch['spine'][i] += [0.9 * hard * ring(f - at - 2.0 * i, 26.0, 10.0) * (1.0 - smooth(n - 14, n, f)), 0.0, 0.0]
        for k in range(HEMS):
            ch['hem'][k, 1] += [2.6 * hard * max(0.0, ring(f - at - 2.0 - 0.7 * min(k, HEMS - k), 22.0, 9.0)) * (1.0 - smooth(n - 12, n, f)), 0.0]
    return a.layer(takes)
