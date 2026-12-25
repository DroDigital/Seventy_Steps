"""
The winged hybrid's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json). The tale gives its going and nothing else: "there flopped rhythmically a horde of tame, trained, hybrid winged
things"; "They flopped limply along, half with their webbed feet and half with their membraneous wings"; and its rest: "two of the
beasts were patiently standing by". So it stands patient, the long neck low and the head turning, the wings half closed and hanging;
it goes on its feet with the wings flopped down at each step, their fingers' ends brushing the ground, limp, the body lurching from
foot to foot; hurried, it flops and hops, the wings beaten down hard and heavily, never quite flying (every pose and timing here
invented, fitting: the sheet). Its blows are in _blows.py, its stagger and fall in _fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

import biped_gait as gaitkit
from biped_blow import point
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['winged_hybrid']
FEET = ('heelL', 'ballL', 'heelR', 'ballR')
NECK = ('chest', 'neck1', 'neck2', 'head')


def wings(spread=0.0, back=0.0, fan=0.0, fold=0.0, fore=0.0, right=None):
    """Both wings, each as the left is given (the right mirrored, or as `right` gives it): `spread` lifts the arm out from the side (-
    closes it in), `back` sweeps it back (- forward), `fold` bends the wrist in toward the body, `fan` spreads the fingers apart, `fore`
    swings the hanging fingers forward."""
    def one(spread, back, fan, fold, fore, s):
        m = 1.0 if s == 'L' else -1.0
        return {f'wing{s}1': (back, 0.0, m * spread), f'wing{s}2': (0.0, 0.0, m * (0.4 * spread - fold)),
                f'finger{s}1': (-fore, 0.0, m * fan), f'finger{s}2': (-fore * 0.8, 0.0, m * fan * 0.4), f'finger{s}3': (-fore * 0.6, 0.0, -m * fan * 0.3)}
    r = right or (spread, back, fan, fold, fore)
    return {**one(spread, back, fan, fold, fore, 'L'), **one(*r, 'R')}


def carried(b, *more):
    """Every channel a blow keys, as the body is carried: its first key and its last."""
    out = {n: (0.0, 0.0, 0.0) for n in ('hips', 'hips_rot', 'spine', 'chest', 'neck1', 'neck2', 'head', 'jaw')}
    out.update(wings())
    for k in ('footL', 'footR', 'metaL', 'metaR', 'footL_rot', 'footR_rot', *more):
        out[k] = np.asarray(b[k], float)
    return out


def reach(mod, sk, keys, anchor, target, chans, step=8.0, rounds=4, limit=70.0):
    """`keys` with the channels `chans` {name: weight} turned, a little at a time, until `anchor` is as near `target` as they bring it."""
    out = {k: np.asarray(v, float).copy() for k, v in keys.items()}
    target = np.asarray(target, float)
    best = float(np.linalg.norm(point(mod, sk, out, anchor) - target))
    for r in range(rounds):
        st = step / (2 ** r)
        for name, wgt in chans.items():
            for i in range(3):
                for d in (-st * wgt, st * wgt):
                    trial = dict(out)
                    v = np.asarray(out.get(name, (0.0, 0.0, 0.0)), float).copy()
                    v[i] = np.clip(v[i] + d, -limit, limit)
                    trial[name] = v
                    e = float(np.linalg.norm(point(mod, sk, trial, anchor) - target))
                    if e < best - 1e-4:
                        best, out = e, trial
    return out


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))

    def life(f, ch):  # a slow breath; the wings' membranes stir a little, never still
        u = f / 360.0
        draw = max(0.0, wander(u, 4, seed=3.1)) ** 1.5
        ch.add('chest', (-1.5 * draw, 0.0, 0.0))
        ch.add('hips', (0.0, 0.003 * draw, 0.0))
        stir = sin(tau * u * 6) * 1.5
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add(f'wing{s}1', (0.0, 0.0, m * (2.0 * draw + 0.5 * stir)))
            ch.add(f'finger{s}3', (stir, 0.0, 0.0))
    c.key(0, neck2=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))
    c.key(70, ease='smooth', neck2=(0, 10, 0), head=(-4, 18, 6), jaw=(0, 0, 0))  # the head turned aside, a bird's quick look, held
    c.key(76, ease='out', neck2=(0, 12, 0), head=(-4, 26, 8), jaw=(0, 0, 0))
    c.key(150, ease='smooth', neck2=(0, 12, 0), head=(-4, 26, 8), jaw=(4, 0, 0))
    c.key(160, ease='smooth', neck2=(0, 0, 0), head=(2, 0, 0), jaw=(0, 0, 0))
    c.key(240, ease='smooth', neck2=(0, -8, 0), head=(-2, -20, -4), jaw=(0, 0, 0))
    c.key(300, ease='smooth', neck2=(0, -8, 0), head=(-2, -20, -4), jaw=(0, 0, 0))
    c.key(360, ease='smooth', neck2=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))
    c.layer(life)
    for a in FEET:
        c.plant(a, 0, 360)
    return c


def _flop(u, ch, k, beats=2, low=0.0):
    """The wings flopped down at each step and lifted limp again (`beats` a cycle), `k` how far."""
    a = tau * u * beats
    up = 0.5 + 0.5 * cos(a)
    for s, m in (('L', 1.0), ('R', -1.0)):
        ch.add(f'wing{s}1', (-4.0 * k * up, 0.0, m * (low + 22.0 * k * up)))
        ch.add(f'wing{s}2', (0.0, 0.0, m * 8.0 * k * up))
        ch.add(f'finger{s}1', (-6.0 * k * (1 - up), 0.0, m * 6.0 * k * up))
        ch.add(f'finger{s}3', (8.0 * k * sin(a), 0.0, 0.0))


WALK = 1.0  # metres a cycle


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.03 * sin(a), -0.03 + 0.02 * cos(2 * a), 0.0))  # it lurches from foot to foot
    ch.add('hips_rot', (2.0, -5.0 * cos(a), 7.0 * sin(a)))
    ch.add('spine', (0.0, 3.0 * cos(a), -3.0 * sin(a)))
    ch.add('chest', (1.5 * cos(2 * a), 3.0 * cos(a), -3.0 * sin(a)))
    ch.add('neck1', (3.0 * cos(2 * a - 0.6), 0.0, 0.0))
    ch.add('neck2', (-3.0 * cos(2 * a - 0.6), -2.0 * cos(a), 0.0))
    ch.add('head', (0.0, -3.0 * cos(a), 2.0 * sin(a)))  # a bird's head held level and still on the bobbing neck
    _flop(u, ch, 1.0)


walk = gaitkit.gait('walk', 60, WALK, {'L': gaitkit.Foot(0.0, 0.62, lift=0.08, strike=12, push=24, flat=0.12, rise=0.6, yaw=6),
                                       'R': gaitkit.Foot(0.5, 0.62, lift=0.08, strike=12, push=24, flat=0.12, rise=0.6, yaw=6)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.03 * sin(a), -0.09 + 0.04 * cos(2 * a), 0.02))
    ch.add('hips_rot', (12.0, -5.0 * cos(a), 6.0 * sin(a)))
    ch.add('spine', (5.0, 2.0 * cos(a), -2.0 * sin(a)))
    ch.add('chest', (6.0 + 2.0 * cos(2 * a), 2.0 * cos(a), -2.0 * sin(a)))
    ch.add('neck1', (-6.0, 0.0, 0.0))
    ch.add('neck2', (-8.0 + 3.0 * cos(2 * a), 0.0, 0.0))  # the neck stretched out ahead
    ch.add('head', (-6.0, 0.0, 0.0))
    _flop(u, ch, 1.7, beats=2, low=6.0)


run = gaitkit.gait('run', 40, 1.7, {'L': gaitkit.Foot(0.0, 0.42, lift=0.12, strike=14, push=30, flat=0.12, rise=0.56, yaw=6),
                                    'R': gaitkit.Foot(0.5, 0.42, lift=0.12, strike=14, push=30, flat=0.12, rise=0.56, yaw=6)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.02 * sin(a), -0.01 + 0.01 * cos(2 * a), 0.0))
    ch.add('hips_rot', (0.0, 0.0, 4.0 * sin(a)))
    ch.add('neck2', (0.0, 8.0, 0.0))
    ch.add('head', (0.0, 14.0, 0.0))  # the head goes first where it turns
    _flop(u, ch, 0.5)


turn = gaitkit.turn('turn', 40, 0.9, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05, anchors=('ball', 'foot'))

# struck, it hunches and the wings jerk out, the neck snaking back
hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.0, -0.05), spine=(-5, 0, 0), chest=(-8, 0, 0), neck1=(-10, 0, 0), head=(-12, 0, 0), jaw=(14, 0, 0),
                            wingL1=(0, 0, 14), wingR1=(0, 0, -14))
hurt_back = gaitkit.flinch('hurt_back', 22, 5, hips=(0.0, -0.01, 0.05), spine=(6, 0, 0), chest=(8, 0, 0), neck1=(8, 0, 0), head=(8, 0, 0),
                           wingL1=(-10, 0, 10), wingR1=(-10, 0, -10))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.04, 0.0, 0.0), hips_rot=(0, -4, 5), chest=(0, -8, 6), neck2=(0, -10, 0), head=(0, -14, 6),
                           wingL1=(0, 0, 18))
hurt_right = gaitkit.flinch('hurt_right', 22, 4, hips=(0.04, 0.0, 0.0), hips_rot=(0, 4, -5), chest=(0, 8, -6), neck2=(0, 10, 0), head=(0, 14, -6),
                            wingR1=(0, 0, -18))


def clips(sk, mod):
    carried_ = [idle(sk, mod)] + [make(sk, mod) for make in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    import winged_hybrid_blows as blows
    import winged_hybrid_fall as fall
    return carried_ + [make(sk, mod) for make in (*fall.made(), *blows.blows())]
