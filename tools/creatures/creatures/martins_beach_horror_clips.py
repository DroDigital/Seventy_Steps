"""
The Horror at Martin's Beach: its carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data
(tools/creatures/export_data.mjs -> build/game.json). The tale shows nothing of the adult's motion; what it shows is the sea's: "a sort of
stealthy, deliberate, menacing ripple", "Slowly the tide advanced". So every pose and timing here is invented, fitting (the sheet): it
breathes slowly, reared on its forelegs, the gills opening and closing, the head moving little and the single eye held on what is
before it; it heaves itself on through the shallows on the forelegs, one and then the other, the trunk rolling under the flood behind,
and surges when it hurries; struck, so great a fore-body gives a little and comes on. Its gait has no planted foot the game reads (its
silhouette is footless: tests/creatureModels.test.ts). `speak` is its jaw to its cry and its laugh. Its blows are in _blows.py, its
stagger, fall, coming and phase in _fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['martins_beach_horror']
TRUNK = ('spine2', 'spine3', 'spine4', 'spine5', 'spine6')


def pose(b, **add):
    """The carried pose `b` with each channel given turned on by so much (degrees) or moved (metres, `root_at`)."""
    out = {k: np.asarray(v, float) for k, v in b.items()}
    for k, v in add.items():
        out[k] = out.get(k, np.zeros(len(np.atleast_1d(v)))) + np.asarray(v, float)
    return out


def turned(mod, b, x=0.0, y=0.0, lift=(0.0, 0.0, 0.0), at=None):
    """`b` with the whole body turned `x` more (forward + is nose down) and `y` to its left about its pivot, and moved by `lift`."""
    r, off = mod.about(float(b['root'][0]) + x, float(b['root'][1]) + y, mod.PIVOT if at is None else at)
    return dict(b, root=np.array(r), root_at=np.array(off) + lift)


def channels(b):
    """Every channel a clip keys, as it is carried: its first key and its last."""
    return {k: np.asarray(v, float) for k, v in b.items()}


def breathe(f, ch, frames, beats, k=1.0):
    """The slow breath: the gills opening on the draw, the fore-body lifting a little; a whole number of beats in the loop."""
    u = f / frames
    draw = 0.5 - 0.5 * cos(tau * beats * u)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ch.add('gill' + s, (0.0, sx * 16.0 * k * draw, 0.0))
    ch.add('spine1', (-1.5 * k * draw, 0.0, 0.0))
    ch.add('jaw', (3.0 * k * draw, 0.0, 0.0))


def idle(sk, mod):
    b = mod.base(sk)
    c = Clip('idle', 480, loop=True, base=b)

    def life(f, ch):
        breathe(f, ch, 480.0, 4)
        u = f / 480.0
        ch.add('head', (1.5 * wander(u, 2, seed=4.1), 4.0 * wander(u, 2, seed=1.3), 0.0))
        for i, n in enumerate(TRUNK):  # the trunk rolling slowly under the flood
            ch.add(n, (0.0, 3.0 * sin(tau * u + 0.7 * i), 0.0))
    c.key(0, spine1=b['spine1'])
    c.key(160, ease='smooth', spine1=b['spine1'] + [0, 5, 0])  # it turns its regard to one side, slowly, and back
    c.key(260, ease='smooth', spine1=b['spine1'] + [0, 5, 0])
    c.key(380, ease='smooth', spine1=b['spine1'] + [0, -4, 0])
    c.key(480, ease='smooth', spine1=b['spine1'])
    c.layer(life)
    return c


def heave(name, frames, stride, swing, roll):
    """Its gait: the forelegs drawn through the shallows one and then the other (a whole cycle, the left first), the fore-body rolled over
    each, the trunk swung under the flood behind; `swing` degrees each leg goes fore and aft, `roll` the body's roll over them."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)

        def gait(f, ch):
            a = tau * f / frames
            for s, ph in (('L', 0.0), ('R', 0.5 * tau)):
                p = a + ph
                ch.add('foreleg' + s, (swing * cos(p), 0.0, 0.0))  # (forward while it is lifted, back as it pulls)
                lift = max(0.0, sin(p))
                ch.add('shin' + s, (30.0 * lift, 0.0, 0.0))
                ch.add('foot' + s, (-20.0 * lift, 0.0, 0.0))
            ch.add('root_at', (0.0, 0.08 * cos(2 * a), 0.0))
            ch.add('spine1', (1.5 * cos(2 * a), 3.0 * sin(a), roll * sin(a)))
            ch.add('head', (-1.0 * cos(2 * a), -2.5 * sin(a), -0.5 * roll * sin(a)))
            for i, n in enumerate(TRUNK):
                ch.add(n, (0.0, 4.0 * sin(a - 0.8 * (i + 1)), 0.0))
            breathe(f, ch, frames, 1, 0.5)
        c.layer(gait)
        return c
    return make


walk = heave('walk', 96, 3.2, 16.0, 4.0)  # 2 m/s: its own speed
run = heave('run', 66, 3.6, 22.0, 6.0)  # (a surge: 3.3 m/s)


def turn(sk, mod):
    """Its turn on the spot: the forelegs stepping round and the fore-body leading (stride: radians a cycle)."""
    b = mod.base(sk)
    c = Clip('turn', 80, loop=True, stride=0.5, base=b)

    def step(f, ch):
        a = tau * f / 80.0
        for s, ph, k in (('L', 0.0, 1.0), ('R', 0.5 * tau, -1.0)):
            lift = max(0.0, sin(a + ph))
            ch.add('foreleg' + s, (8.0 * cos(a + ph), 0.0, 6.0 * k * cos(a + ph)))
            ch.add('shin' + s, (24.0 * lift, 0.0, 0.0))
            ch.add('foot' + s, (-16.0 * lift, 0.0, 0.0))
        ch.add('spine1', (0.0, 6.0, 1.5 * sin(a)))
        ch.add('head', (0.0, 5.0, 0.0))  # the head leads the turn
        breathe(f, ch, 80.0, 1, 0.5)
    c.layer(step)
    return c


def flinch(name, frames, peak, **at_peak):
    """A wound's flinch laid over whatever plays: out of its carriage to `at_peak` (degrees on) by `peak`, a little past, home."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, base=b)
        at = lambda k, share: np.asarray(b[k], float) + share * np.asarray(at_peak[k], float)  # noqa: E731
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.2) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        return c
    return make


hurt_front = flinch('hurt_front', 30, 6, spine1=(-6, 0, 0), head=(-8, 0, 0), jaw=(10, 0, 0), gillL=(0, 20, 0), gillR=(0, -20, 0))
hurt_back = flinch('hurt_back', 30, 6, spine1=(5, 0, 0), head=(6, 0, 0), spine2=(4, 0, 0), jaw=(6, 0, 0))
hurt_left = flinch('hurt_left', 30, 6, spine1=(0, -6, 5), head=(0, -8, 4), jaw=(8, 0, 0), gillL=(0, 24, 0))
hurt_right = flinch('hurt_right', 30, 6, spine1=(0, 6, -5), head=(0, 8, -4), jaw=(8, 0, 0), gillR=(0, -24, 0))


def speak(sk, mod):
    """Its jaw to its sounds (a loop laid over whatever plays while it cries out or laughs): the vast jaw working, the gills with it."""
    b = mod.base(sk)
    c = Clip('speak', 72, loop=True, base=b)
    for f, gape in ((0, 0), (12, 18), (24, 6), (36, 22), (50, 8), (62, 16), (72, 0)):
        c.key(f, ease='smooth', jaw=b['jaw'] + [gape, 0, 0], head=b['head'] + [-0.3 * gape, 0, 0],
              gillL=b['gillL'] + [0, 0.8 * gape, 0], gillR=b['gillR'] + [0, -0.8 * gape, 0])
    return c


def clips(sk, mod):
    carried = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import martins_beach_horror_blows as blows
    import martins_beach_horror_fall as fall
    more = [make(sk, mod) for make in (*fall.made(), *blows.blows())]
    return carried + more + [speak(sk, mod)]
