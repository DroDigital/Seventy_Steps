"""
The Blind Albino Penguin's carried clips (docs/CREATURE_MODELS.md §8; docs/creature_models/albino_penguin.md). Harmless (`attacks: []`):
at rest it stands tall and blind, its heavy chest breathing slowly while its eyeless head cocks side to side listening in the dark
("going toward the sound of its own feet"); it walks in a heavy side-to-side penguin waddle on its two broad webbed feet, flippers held
clear for balance; it flees in a frantic panic waddle-run, leaning forward with flippers flapping awkwardly and beak open; it shuffles
round on the spot to turn; and it flinches when struck. Stagger and heavy side-tumble death are in albino_penguin_fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip
from motion import wander
from rig import euler, qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['albino_penguin']


def flippers(out=6.0, fore=0.0, flex=0.0, right=None):
    """Both flippers: `out` raises them from the flanks (+ outward), `fore` swings forward (+ forward), `flex` bends mid/tip."""
    def one(o, fo, fl, s):
        m = 1.0 if s == 'L' else -1.0
        return {
            'flipperUpper' + s: (-fo, 0.0, m * o),
            'flipperMid' + s: (-fo * 0.25, 0.0, m * (-2.0 + fl)),
            'flipperTip' + s: (0.0, 0.0, m * (fl * 0.6)),
        }
    r = right if right is not None else (out, fore, flex)
    return {**one(out, fore, flex, 'L'), **one(*r, 'R')}


def carried(b):
    """Every channel a one-shot clip keys, at the carried upright pose."""
    out = {n: (0.0, 0.0, 0.0) for n in ('hips_rot', 'belly', 'spine', 'chest', 'neck', 'head', 'jaw', 'tail0', 'tail1', 'toeL', 'toeR')}
    out['hips'] = np.asarray(b['hips'], float)
    out.update(flippers())
    for s in 'LR':
        out['foot' + s] = np.asarray(b['foot' + s], float)
        out['foot' + s + '_rot'] = np.asarray(b['foot' + s + '_rot'], float)
    return out


def step(u, duty, half, lift):
    """One foot's cycle phase `u` -> (dz, dy, swing 0..1): planted for `duty` moving from +half to -half, then lifted in an arc."""
    u = u % 1.0
    if u < duty:
        return half * (1.0 - 2.0 * u / duty), 0.0, 0.0
    s = (u - duty) / (1.0 - duty)
    return -half * cos(pi * s), lift * sin(pi * s), s


def reachable(mod, sk):
    """Layer keeping both planted webbed feet within the short legs' reach by dipping `hips` cleanly if needed."""
    lm = mod.limbs(sk)
    lim = {s: lm.length['thigh' + s] + lm.length['shin' + s] - 0.005 for s in 'LR'}
    hips0 = sk.head[sk.index('hips')]
    off = {s: sk.offset(sk.index('thigh' + s)) for s in 'LR'}

    def fix(f, ch):
        h = ch.v('hips')
        q = euler(*ch.v('hips_rot'))
        drop = 0.0
        for s in 'LR':
            hip = hips0 + h + qrot(q, off[s])
            foot = ch.v('foot' + s)
            d = hip - foot
            r = float(np.linalg.norm(d))
            if r > lim[s]:
                horiz = float(d[0] * d[0] + d[2] * d[2])
                avail = np.sqrt(max(lim[s] * lim[s] - horiz, 1e-6))
                need = max(0.0, d[1] - avail)
                drop = max(drop, need)
        if drop > 0.0:
            ch['hips'] = h + [0.0, -drop, 0.0]
    return fix


def idle(sk, mod):
    n = 240
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    rest = dict(head=(0.0, 0.0, 0.0), neck=(0.0, 0.0, 0.0), jaw=(0.0, 0.0, 0.0), **flippers())
    # Blind listening head-cocks: turning an ear slowly toward sounds in the dark
    c.key(0, **rest)
    c.key(42, ease='smooth', **dict(rest, neck=(2.0, 9.0, 3.0), head=(3.0, 18.0, 8.0)))
    c.key(82, ease='smooth', **dict(rest, neck=(2.0, 9.0, 3.0), head=(3.0, 18.0, 8.0), jaw=(7.0, 0.0, 0.0)))
    c.key(112, ease='smooth', **dict(rest, neck=(0.0, 2.0, 0.0), head=(-2.0, 3.0, 0.0), jaw=(0.0, 0.0, 0.0)))
    c.key(156, ease='smooth', **dict(rest, neck=(3.0, -10.0, -3.0), head=(4.0, -20.0, -9.0), **flippers(out=9.0, fore=4.0)))
    c.key(196, ease='smooth', **dict(rest, neck=(2.0, -8.0, -2.0), head=(2.0, -16.0, -6.0), **flippers(out=7.5)))
    c.key(n, ease='smooth', **rest)

    def life(f, ch):
        u = f / n
        breath = sin(tau * 3 * u)
        sway = wander(u, 3, seed=1.7)
        ch.add('hips', (0.005 * sway, 0.003 * breath, 0.0))
        ch.add('belly', (1.0 * breath, 0.0, 0.8 * sway))
        ch.add('chest', (-1.8 * breath, 0.0, 0.6 * sway))
        ch.add('tail0', (1.2 * breath, 0.0, 0.0))
        shift = 1.8 * wander(u, 5, seed=0.6)
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add('flipperUpper' + s, (0.0, 0.0, m * shift))
            ch.add('flipperTip' + s, (1.5 * sin(tau * 4 * u + (0.0 if s == 'L' else 1.2)), 0.0, 0.0))
    c.layer(life)
    c.layer(reachable(mod, sk))
    c.plant('footL', 0, n)
    c.plant('footR', 0, n)
    return c


def walk(sk, mod):
    """Heavy side-to-side king-penguin waddle on two broad webbed feet, flippers held clear for balance."""
    frames, stride, duty = 48, 0.42, 0.62
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('walk', frames, loop=True, stride=stride, base=b)

    def waddle(f, ch):
        u = f / frames
        a = tau * u
        for s, phase, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            dz, dy, sw = step(u - phase, duty, half, 0.048)
            out_x = 0.014 * sin(pi * sw) * m
            ch['foot' + s] = np.asarray(b['foot' + s], float) + [out_x, dy, dz]
            ch['foot' + s + '_rot'] = (-10.0 * sin(pi * sw), m * 5.0 * sin(pi * sw), 0.0)
            ch['toe' + s] = (8.0 * sin(pi * sw), 0.0, 0.0)
        # Side-to-side penguin waddle: weight shifts over stance foot (L planted near u=0.31 -> cos(a) ~ -0.37, sin(a) ~ +0.93)
        roll = sin(a)  # +1 on left stance, -1 on right stance
        ch['hips'] = np.array([0.036 * roll, -0.018 + 0.008 * cos(2 * a), 0.0])
        ch['hips_rot'] = (2.5, -5.0 * cos(a), -6.5 * roll)
        ch['belly'] = (1.0, 2.0 * cos(a), -2.5 * roll)
        ch['spine'] = (1.5 + 1.0 * cos(2 * a), 2.5 * cos(a), -2.0 * roll)
        ch['chest'] = (1.0, 2.5 * cos(a), 3.0 * roll)
        ch['neck'] = (-1.5, -2.0 * cos(a), 3.5 * roll)
        ch['head'] = (-2.0, -3.5 * cos(a), 4.5 * roll)  # blind head stabilizes gently over the waddling body
        ch['tail0'] = (3.0 + 2.0 * cos(2 * a), 5.0 * roll, 0.0)
        ch['tail1'] = (2.0, 4.0 * roll, 0.0)
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch['flipperUpper' + s] = (-6.0 * cos(a) * m, 0.0, m * (16.0 + 5.0 * roll * m))
            ch['flipperMid' + s] = (0.0, 0.0, m * (2.0 + 3.0 * roll * m))
            ch['flipperTip' + s] = (3.0 * sin(a) * m, 0.0, 0.0)
    c.layer(waddle)
    c.layer(reachable(mod, sk))
    c.plant('footL', 1, int(duty * frames) - 1)
    c.plant('footR', int(0.5 * frames) + 1, int((0.5 + duty) * frames) - 1)
    c.mark(footL=0, footR=frames // 2)
    return c


def run(sk, mod):
    """Frantic panic waddle-flee: pitched forward, beak gaping, flippers raised and flapping awkwardly out to the sides."""
    frames, stride, duty = 28, 0.64, 0.46
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('run', frames, loop=True, stride=stride, base=b)

    def panic(f, ch):
        u = f / frames
        a = tau * u
        for s, phase, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            dz, dy, sw = step(u - phase, duty, half, 0.072)
            out_x = 0.022 * sin(pi * sw) * m
            ch['foot' + s] = np.asarray(b['foot' + s], float) + [out_x, dy, dz]
            ch['foot' + s + '_rot'] = (-16.0 * sin(pi * sw), m * 8.0 * sin(pi * sw), 0.0)
            ch['toe' + s] = (14.0 * sin(pi * sw), 0.0, 0.0)
        roll = sin(a)
        flap = sin(2 * a)
        ch['hips'] = np.array([0.044 * roll, -0.032 + 0.016 * cos(2 * a), 0.02])
        ch['hips_rot'] = (10.0 + 2.0 * cos(2 * a), -7.0 * cos(a), -8.5 * roll)
        ch['belly'] = (4.0, 2.0 * cos(a), -2.5 * roll)
        ch['spine'] = (5.0 + 1.5 * cos(2 * a), 3.0 * cos(a), -2.0 * roll)
        ch['chest'] = (4.0, 3.0 * cos(a), 3.5 * roll)
        ch['neck'] = (-7.0, -2.0 * cos(a), 4.0 * roll)
        ch['head'] = (-9.0 + 3.0 * flap, -4.0 * cos(a), 5.0 * roll)
        ch['jaw'] = (16.0 + 6.0 * sin(a + 0.4), 0.0, 0.0)  # beak open squawking in panic
        ch['tail0'] = (-8.0 + 4.0 * cos(2 * a), 7.0 * roll, 0.0)
        ch['tail1'] = (-5.0, 6.0 * roll, 0.0)
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch['flipperUpper' + s] = (-14.0 - 12.0 * flap, 0.0, m * (38.0 + 22.0 * flap))
            ch['flipperMid' + s] = (-5.0, 0.0, m * (8.0 + 12.0 * sin(2 * a - 0.5)))
            ch['flipperTip' + s] = (0.0, 0.0, m * (10.0 * sin(2 * a - 1.0)))
    c.layer(panic)
    c.layer(reachable(mod, sk))
    c.plant('footL', 1, int(duty * frames) - 1)
    c.plant('footR', int(0.5 * frames) + 1, int((0.5 + duty) * frames) - 1)
    c.mark(footL=0, footR=frames // 2)
    return c


def turn(sk, mod):
    """Waddling shuffle round on the spot to its left (0.75 rad a cycle; reversed by the game for right turns)."""
    frames, stride, duty = 40, 0.75, 0.60
    half = stride * duty / 2
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=stride, base=b)

    def shuffle(f, ch):
        u = f / frames
        a = tau * u
        for s, phase, m in (('L', 0.0, 1.0), ('R', 0.5, -1.0)):
            ang, dy, sw = step(u - phase, duty, half, 0.042)
            p = np.asarray(b['foot' + s], float)
            ch['foot' + s] = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1] + dy, -p[0] * sin(ang) + p[2] * cos(ang)])
            ch['foot' + s + '_rot'] = (-8.0 * sin(pi * sw), np.degrees(ang), 0.0)
        roll = sin(a)
        ch['hips'] = np.array([0.028 * roll, -0.015, 0.0])
        ch['hips_rot'] = (0.0, 4.0, -5.0 * roll)
        ch['chest'] = (0.0, 6.0, 2.5 * roll)
        ch['neck'] = (0.0, 8.0, 2.0 * roll)
        ch['head'] = (0.0, 12.0, 3.0 * roll)
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch['flipperUpper' + s] = (0.0, 0.0, m * (14.0 + 4.0 * roll * m))
    c.layer(shuffle)
    c.layer(reachable(mod, sk))
    c.mark(footL=0, footR=frames // 2)
    return c


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side, starting and ending on the carried pose with both webbed feet planted."""
    def make(sk, mod):
        b = mod.base(sk)
        rest = carried(b)
        c = Clip(name, frames, base=b)
        c.key(0, **rest)
        hit = dict(rest, **at_peak)
        c.key(peak, ease='out', **hit)
        rebound = dict(rest)
        for k, v in at_peak.items():
            if k.startswith('flipper'):
                continue  # keep flippers clear of the barrel flanks on rebound
            base_v = np.asarray(rest[k], float)
            rebound[k] = base_v - 0.18 * (np.asarray(v, float) - base_v)
        c.key(int(peak + (frames - peak) * 0.48), ease='smooth', **rebound)
        c.key(frames, ease='smooth', **rest)
        c.plant('footL', 0, frames)
        c.plant('footR', 0, frames)
        return c.layer(reachable(mod, sk))
    return make


hurt_front = _flinch(
    'hurt_front', 20, 4,
    hips=(0.0, -0.02, -0.04), hips_rot=(-8, 0, 0), belly=(-4, 0, 0), chest=(-6, 0, 0), neck=(-8, 0, 0), head=(-12, 0, 0), jaw=(16, 0, 0),
    **flippers(out=26, fore=-10, flex=6),
)
hurt_back = _flinch(
    'hurt_back', 20, 4,
    hips=(0.0, -0.02, 0.04), hips_rot=(8, 0, 0), belly=(4, 0, 0), chest=(7, 0, 0), neck=(6, 0, 0), head=(8, 0, 0), jaw=(12, 0, 0),
    **flippers(out=24, fore=14, flex=4),
)
hurt_left = _flinch(
    'hurt_left', 20, 4,
    hips=(-0.035, -0.015, 0.0), hips_rot=(0, -6, 9), chest=(0, -6, 6), neck=(-3, -10, 6), head=(-4, -14, 8), jaw=(12, 0, 0),
    **flippers(out=30, fore=4, flex=6, right=(14, -6, 0)),
)
hurt_right = _flinch(
    'hurt_right', 20, 4,
    hips=(0.035, -0.015, 0.0), hips_rot=(0, 6, -9), chest=(0, 6, -6), neck=(-3, 10, -6), head=(-4, 14, -8), jaw=(12, 0, 0),
    **flippers(out=14, fore=-6, flex=0, right=(30, 4, 6)),
)


def clips(sk, mod):
    import albino_penguin_fall as fall
    return [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, fall.stagger, fall.death)]
