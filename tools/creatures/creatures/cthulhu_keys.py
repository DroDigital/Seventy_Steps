"""
What Cthulhu's clips are keyed with (cthulhu_clips.py and its kin): his trunk bent, turned and leaned as one, a hand set on the stones by
its claws or held in the air, a foot that steps, his wings from one carriage to another; and how low he is in the last phase of his fight,
sunk to the breast. What is given for a hand or a wing is the left's, and the right's is its mirror. Metres, degrees, frames; his left is
+x, he faces +z.
"""

from __future__ import annotations

import json
import os

import numpy as np

import cthulhu_fold as fold
import cthulhu_pose as pose
import cthulhu_source as source
from hose_keys import ramp, smooth
from keykit import Clip
from rig import qmul, qrot, quat

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['cthulhu']
MOVES = GAME['moves']
MIRROR = {'L': np.array([1.0, 1.0, 1.0]), 'R': np.array([-1.0, 1.0, 1.0])}
FEET = ('heelL', 'ballL', 'heelR', 'ballR')
SHARES = (0.34, 0.20, 0.22, 0.24)  # of a bend, a turn or a lean of the trunk: the hips', the spine's two, the chest's


def begun(name, frames, stage=0, plain=False, **more):
    """A clip of phase `stage`, from how he is carried in it (`plain`: one no other phase has, under its own name: cthulhu.py's STAGES)."""
    c = Clip(name + (f'@{stage}' if stage and not plain else ''), frames, base=pose.base(stage), **more)
    c.stage = stage
    return c


def bump(f, at, before, after):
    """Nought, up to one at frame `at` over `before` frames, and back over `after`."""
    return smooth((f - at + before) / before) * (1.0 - smooth((f - at) / after))


# --- the trunk ---

def trunk(stage=0, hips=(0.0, 0.0, 0.0), bend=0.0, turn=0.0, lean=0.0, neck=(0.0, 0.0, 0.0), head=(0.0, 0.0, 0.0)):
    """The trunk's keys: the hips moved, the whole of it bent forward, turned to his left and leaned over it; the neck's and the head's own.
    Sunk to the breast he moves as much of himself as is out of the ground."""
    x, y, z = hips
    if stage == 2:
        x, y, z, bend = 0.6 * x, 0.18 * y - pose.SUNK, 0.5 * z, 0.50 * bend
    out = {'hips': (x, y, z)}
    for name, k in zip(('hips_rot', 'spine1', 'spine2', 'chest'), SHARES):
        out[name] = (bend * k, turn * k, -lean * k)
    out['neck'], out['head'] = tuple(neck), tuple(head)
    return out


# --- the hands ---

def _tips(curl, spread, thumb):
    """Where his left hand's claws end, from its knuckles, as made and closed so."""
    hinges = pose._hinges()
    out = []
    for i, digit in enumerate(source.DIGITS):
        h, about = hinges[f'{i}L']
        k = curl * (1.0 + 0.10 * np.sin(2.3 * i)) if i else curl * 0.7 + thumb
        q = qmul(quat(about, (i - 2.5) * spread if i else -spread), quat(h, k))
        a, b, c = (source.sided(v, 'L') for v in digit)
        out.append(a - source.sided(pose.KNUCKLES, 'L') + qrot(q, b - a) + qrot(qmul(q, quat(h, 0.75 * k)), c - b))
    return np.array(out)


def held(s, at, way, palm, curl=0.0, spread=0.0, thumb=0.0):
    """A hand in the air: its knuckles `at`, its fingers going `way`, its palm facing `palm`."""
    m = MIRROR[s]
    return {'hand' + s: np.asarray(at, float) * m, 'way' + s: np.asarray(way, float) * m, 'palm' + s: np.asarray(palm, float) * m,
            'curl' + s: (curl,), 'spread' + s: (spread,), 'thumb' + s: (thumb,)}


def faced(pitch, yaw):
    """The way fingers go `pitch` degrees down and `yaw` out from ahead, and the palm that faces the ground with them."""
    p, a = np.radians(pitch), np.radians(yaw)
    ahead = np.array([np.sin(a), 0.0, np.cos(a)])
    return ahead * np.cos(p) - [0.0, np.sin(p), 0.0], -ahead * np.sin(p) - [0.0, np.cos(p), 0.0]


def claws(s, x, z, pitch=12.0, yaw=8.0, curl=3.0, spread=2.0, high=0.0, thumb=0.0):
    """A hand arched on its claws: their tips' middle `x` out on its own side and `z` ahead, the lowest of them `high` over the stones."""
    way, palm = faced(pitch, yaw)
    q = pose.hand_turn('L', way, palm)
    tips = np.array([qrot(q, v) for v in _tips(curl, spread, thumb)])
    middle = tips[1:].mean(0)
    return held(s, (x - middle[0], high + 0.06 - tips[1:, 1].min(), z - middle[2]), way, palm, curl, spread, thumb)


def hung(s, stage=0, off=(0.0, 0.0, 0.0), curl=0.0, spread=0.0):
    """A hand as he is carried, moved `off` (out, up, ahead)."""
    b = pose.base(stage)
    return held(s, b['handL'] + np.asarray(off, float), b['wayL'], b['palmL'], float(b['curlL'][0]) + curl, float(b['spreadL'][0]) + spread, float(b['thumbL'][0]))


def elbows(l=(0.45, -0.15, -0.90), r=None):
    """The way each elbow points."""
    return {'elbowL': np.asarray(l, float), 'elbowR': np.asarray(l if r is None else r, float) * MIRROR['R']}


# --- the wings ---

def wing(p, q=None, k=0.0, s='LR', **own):
    """Both wings' keys in the carriage `p`, or `k` of the way from it to `q`; a channel's own value by its name (`at`, `fan`...), added."""
    out = {}
    for name, v in p.items():
        a = np.asarray(v, float)
        if q is not None:
            a = a + (np.asarray(q[name], float) - a) * k
        a = a + np.asarray(own.get(name, 0.0), float)
        for side in s:
            out[f'wing{side}_{name}'] = a
    return out


def carried_wings(stage):
    return pose.WINGS[stage]


# --- the feet ---

class Feet:
    """His feet through a clip in which he steps: where each stands (first as he is carried), a `step` that lifts one and sets it down
    elsewhere, and, the clip keyed, each held to the ground through every span it stands (`planted`: keykit's check)."""

    def __init__(self, c):
        b = self.b = c.base
        self.c, self.under = c, c.stage == 2
        self.home = {s: np.asarray(b['foot' + s], float) for s in 'LR'}
        self.at = {s: self.home[s].copy() for s in 'LR'}
        self.yaw = {'L': 0.0, 'R': 0.0}
        self.since = {'L': 0, 'R': 0}
        self.stood = {'L': [], 'R': []}
        for s in 'LR':
            c.key(0, **{'foot' + s: self.at[s], 'foot' + s + '_rot': (0.0, 0.0, 0.0), 'toe' + s: (0.0,)})

    def step(self, s, f0, f1, to=(0.0, 0.0), lift=1.6, yaw=0.0, stamp=False):
        """Foot `s` lifted at frame `f0` and set down at `f1`, `to` (out on its side, ahead) from where it stands as carried, turned `yaw`
        degrees out; `stamp`: held up longer and let fall."""
        if self.under:
            return self
        c, a, m = self.c, self.at[s], MIRROR[s][0]
        goal = self.home[s] + [to[0] * m, 0.0, to[1]]
        y0, y1 = self.yaw[s], yaw * m
        mid = f0 + (f1 - f0) * (0.62 if stamp else 0.48)
        c.key(f0, ease='linear', **{'foot' + s: a, 'foot' + s + '_rot': (0.0, y0, 0.0), 'toe' + s: (0.0,)})
        c.key(mid, ease='smooth', **{'foot' + s: a + (goal - a) * 0.55 + [0.0, lift, 0.0], 'foot' + s + '_rot': (13.0, (y0 + y1) / 2, 0.0), 'toe' + s: (8.0,)})
        c.key(f1, ease='in', **{'foot' + s: goal, 'foot' + s + '_rot': (0.0, y1, 0.0), 'toe' + s: (0.0,)})
        self.stood[s].append((self.since[s], f0))
        self.at[s], self.yaw[s], self.since[s] = goal, y1, f1
        return self

    def planted(self):
        c = self.c
        if self.under:
            return c
        for s in 'LR':
            c.key(c.frames, ease='linear', **{'foot' + s: self.at[s], 'foot' + s + '_rot': (0.0, self.yaw[s], 0.0), 'toe' + s: (0.0,)})
            for start, end in (*self.stood[s], (self.since[s], c.frames)):
                if end - start > 2:
                    for a in ('heel', 'ball'):
                        c.plant(a + s, start + (1 if start else 0), end - (1 if end < c.frames else 0))
        return c


def carried(stage):
    """Every key of how he is carried in a phase but his feet's: what a blow leaves from and comes back to."""
    b = pose.base(stage)
    return {k: v for k, v in b.items() if not k.startswith(('foot', 'toe', 'knee', 'scale_', 'feeler', 'petal', 'lid')) and not k.endswith(('_off',)) and k not in ('weed_drag', 'feel_drag', 'burst')}


__all__ = ['FEET', 'GAME', 'MOVES', 'MIRROR', 'Feet', 'begun', 'bump', 'carried', 'carried_wings', 'claws', 'elbows', 'faced', 'fold', 'held', 'hung', 'ramp', 'smooth', 'trunk', 'wing']
