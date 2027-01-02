"""
What the eldritch serpent man's clips are keyed with (docs/creature_models/serpent_man.md, "Its eldritch form"): his carried pose, the ways his arms are held,
and `struck`, which finds how the trunk must bend, sink and lean out of its coil so that what he strikes with is where the game wounds.

His hands are keyed as they are when he stands upright and go with his chest wherever it goes (serpent_man_eldritch.py, `hold`), so that an arm held up in a
threat is held up as he leans, too. Each hand is given its facing with its place: the way its palm faces and the way its claws point (hands_facing.py).
His left is +x, he faces +z; metres and degrees.
"""

from __future__ import annotations

import functools
import json
import os
from math import cos, pi, sin

import numpy as np

from hands_facing import facing, mirrored
from rig import euler, qmul, qrot

HERE = os.path.dirname(os.path.abspath(__file__))


@functools.cache
def moves():
    """His blows as the game has them (export_data.mjs): asked for as they are made, for a dressing (wear.py) reads this file and not them."""
    with open(os.path.join(os.path.dirname(HERE), 'build', 'game.json'), encoding='utf-8') as f:
        return json.load(f)['serpent_man_eldritch']['moves']


BEND = ('hips_rot', 'spine', 'chest', 'neck', 'nape', 'head')  # the trunk's own channels, from the cloth up
EASY = np.array([14.0, 14.0, 12.0, 12.0, 12.0, 12.0])  # how readily each gives of its pitch, degrees
TURN = (0.24, 0.24, 0.20, 0.14, 0.10, 0.08)  # how a turn to the side is shared up it
ARMS = {  # (the wrist, the way the elbow points, the palm's way and the claws', how far the digits are closed, and how far apart)
    'hang': ((0.34, 1.00, 0.33), (0.8, -0.55, -0.45), (-0.55, -0.80, 0.10), (-0.25, -0.55, 0.85), 8.0, 0.0),
    'swept': ((0.54, 1.02, -0.32), (0.7, 0.35, -0.6), (-0.85, -0.35, 0.15), (0.35, -0.50, -0.80), 6.0, 0.0),  # thrown back past the hips as the head darts
    'raised': ((0.47, 1.53, 0.27), (0.95, -0.30, -0.35), (-0.10, -0.25, 1.0), (0.15, 0.90, 0.30), 16.0, 8.0),  # up at either side, the claws over the prey
    'slammed': ((0.36, 0.98, 0.46), (0.85, 0.10, -0.4), (0.0, -1.0, 0.15), (0.12, -0.25, 1.0), 4.0, 6.0),  # brought down flat before him
    'low': ((0.52, 0.93, 0.18), (0.8, 0.0, -0.6), (-0.25, -0.35, 0.90), (0.50, -0.78, 0.22), 4.0, 9.0),  # held low and wide, open
    'warding': ((0.25, 1.36, 0.50), (0.75, -0.65, -0.1), (0.0, 0.05, 1.0), (0.05, 0.98, 0.10), -4.0, 9.0),  # one palm held out at the prey
    'clutched': ((0.20, 1.16, 0.34), (0.85, -0.45, -0.3), (-0.45, -0.1, -0.85), (-0.80, 0.55, 0.1), 26.0, 0.0),  # drawn in to the breast
}
SIDES = {'L': 1.0, 'R': -1.0}


def arm(s, name, move=(0.0, 0.0, 0.0), curl=None):
    """The `s` arm's channels, held as `name` says, its wrist moved by `move` (out from him, up, ahead)."""
    at, elbow, palm, fingers, closed, apart = ARMS[name]
    flip = np.array([SIDES[s], 1.0, 1.0])
    face = facing(palm, fingers)
    return {'hand' + s: (np.asarray(at) + move) * flip, 'elbow' + s: np.asarray(elbow) * flip, 'face' + s: face if s == 'L' else mirrored(face),
            'curl' + s: np.array([closed if curl is None else curl]), 'spread' + s: np.array([apart])}


def arms(name, right=None, move=(0.0, 0.0, 0.0), curl=None):
    return {**arm('L', name, move, curl), **arm('R', right or name, move, curl)}


def rest(mod, sk):
    """Every channel his clips key, as he is carried: a clip's first key and its last."""
    b = mod.base(sk)
    names = ('hips', *BEND, 'jaw', 'tongue', 'flick', 'coil', 'wave', 'trail', 'tip', 'hold', 'clavL', 'clavR', *[k + s for s in 'LR' for k in ('hand', 'elbow', 'face', 'curl', 'spread')])
    return {n: np.asarray(b.get(n, (0.0, 0.0, 0.0)), float).copy() for n in names}


def added(keys, **more):
    """`keys` with each named channel moved by so much."""
    out = dict(keys)
    for n, v in more.items():
        out[n] = np.asarray(out[n], float) + np.asarray(v, float)
    return out


def mixed(a, b, t):
    """The pose `t` of the way from one to another."""
    return {n: np.asarray(a[n], float) + (np.asarray(b[n], float) - np.asarray(a[n], float)) * t for n in a}


def turned(keys, yaw, roll=0.0):
    """The trunk turned `yaw` to his left along its length, and leant `roll`."""
    return added(keys, **{n: (0.0, yaw * w, roll * w) for n, w in zip(BEND, TURN)})


def bump(f, start, top, end):
    """0 up to `start`, 1 at `top`, 0 again from `end` on, smooth between."""
    if f <= start or f >= end:
        return 0.0
    t = (f - start) / (top - start) if f < top else (end - f) / (end - top)
    return 0.5 - 0.5 * cos(pi * min(1.0, max(0.0, t)))


def flick(c, start, long=26, dips=2, out=0.062):
    """The forked tongue run out between the shut lips and in again within `long` frames, its tips dipped and raised `dips` times on the way."""
    def layer(f, ch):
        t = (f - start) / long
        if 0.0 < t < 1.0:
            much = bump(f, start, start + long * 0.35, start + long)
            ch.add('flick', (out * much, 0.0, 0.0))
            ch.add('tongue', (13.0 * much * sin(2.0 * pi * dips * t), 0.0, 0.0))
            ch.add('jaw', (1.6 * much, 0.0, 0.0))
    c.layer(layer)
    return c


def alive(c, seed=0.0, much=1.0):
    """What never holds still through a blow, let in after its first frame and out before its last: the breath, the claws' working, the tail's end."""
    from motion import wander
    n = c.frames

    def layer(f, ch):
        u = f / n
        hold = much * min(1.0, 6.0 * u, 6.0 * (1.0 - u))
        beats = max(1, round(n / 34))
        ch.add('chest', (0.9 * hold * wander(u, beats, seed), 0.0, 0.0))
        for s, k in (('L', 0.0), ('R', 1.9)):
            ch.add('curl' + s, (5.0 * hold * wander(u, beats + 1, seed + k),))
            ch.add('hand' + s, 0.008 * hold * np.array([wander(u, beats, seed + k), wander(u, beats + 1, seed + k + 1.0), 0.0]))
        ch.add('tip', (0.025 * hold * (1.0 + wander(u, beats, seed + 2.0)), 0.07 * hold * wander(u, beats, seed + 3.0)))
    c.layer(layer)
    return c


def head_of(sk, keys, bone, at):
    """Where a point `at` on `bone` (a place in the rest pose) is, and how the bone is turned, in the pose `keys` make: his trunk alone."""
    q, p = np.array([0.0, 0.0, 0.0, 1.0]), sk.head[0].copy()
    for name in ('hips', 'spine', 'chest', 'neck', 'nape', 'head', 'jaw'):
        off = sk.offset(sk.index(name))
        if name == 'jaw' and bone != 'jaw':
            break
        p = p + qrot(q, off + (np.asarray(keys['hips'], float) if name == 'hips' else 0.0))
        q = qmul(q, euler(*np.asarray(keys['hips_rot' if name == 'hips' else name], float)))
        if name == bone:
            break
    return p + qrot(q, np.asarray(at, float) - sk.head[sk.index(bone)]), q


def struck(mod, sk, like, anchor, target, aim, low=-0.32, ahead=0.42):
    """`like` bent, sunk and carried forward as little as brings `anchor` onto `target`, his snout `aim` degrees down from level. The hips go no lower than
    `low` from where he carries them and no further than `ahead` before."""
    from scipy.optimize import least_squares
    bone, at = mod.ANCHORS[anchor]
    target = np.asarray(target, float)
    start = np.concatenate([np.asarray(like['hips'], float), [like[n][0] for n in BEND]])

    def posed(v):
        out = dict(like, hips=v[:3])
        for k, n in enumerate(BEND):
            out[n] = np.array([v[3 + k], like[n][1], like[n][2]])
        return out

    def cost(v):
        keys = posed(v)
        p, _ = head_of(sk, keys, bone, at)
        _, q = head_of(sk, keys, 'head', sk.head[sk.index('head')])
        nose = qrot(q, np.array([0.0, 0.0, 1.0]))
        down = np.degrees(np.arcsin(np.clip(-nose[1], -1.0, 1.0)))
        return np.concatenate([(p - target) / 0.012, [(down - aim) / 7.0], (v[:3] - start[:3]) / 0.16, (v[3:] - start[3:]) / EASY])

    lo = np.concatenate([[-0.35, low, -0.25], np.full(6, -75.0)])
    hi = np.concatenate([[0.35, 0.22, ahead], np.full(6, 75.0)])
    got = least_squares(cost, np.clip(start, lo + 1e-3, hi - 1e-3), bounds=(lo, hi), diff_step=1e-4)
    return posed(got.x)
