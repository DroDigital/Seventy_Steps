"""
The eldritch Deep One's poses, which more than one of its clips key (docs/creature_models/deep_one.md, "Its eldritch form"): squatting on all four as it is
carried, reared on its haunches with the paws free, spread in a leap; and where a paw is on the ground as the ground goes by. Its left is +x, it faces +z.
"""

from __future__ import annotations

from math import cos, pi, sin

import numpy as np

from biped_blow import held, point
from biped_gait import hermite
from hands_facing import facing, mirrored

FLARE = {'L': -1.0, 'R': 1.0}  # a gill's frill stood out from the neck: its yaw's sign
SIDE = {'L': np.array([1.0, 1.0, 1.0]), 'R': np.array([-1.0, 1.0, 1.0])}
AHEAD = facing((0.0, -0.35, 1.0), (0.18, 1.0, 0.25))  # a paw held up to threaten: the palm ahead, the claws up
CLUTCH = facing((-1.0, 0.0, 0.25), (-0.1, 0.25, 1.0))  # to seize: the palm in, the claws ahead
LAID, PAW = 0.13, 0.72  # a paw's wrist above the ground it lies flat on; the length from there to its claws' tips
OUT = (0.9, 0.6, 0.1)  # a propped arm's elbow turned out, clear of the thigh and the shin behind it
DOWN = facing((0.0, -1.0, 0.35), (0.12, 0.15, 1.0))  # to strike down or to land on: the palm down, the claws ahead


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    more = ('footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR', 'faceL', 'faceR')
    out = dict(held(b, *more), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,), gillL=(0, 0, 0), gillR=(0, 0, 0), throat=(0, 0, 0))
    for k in ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head'):
        out[k] = b[k]
    return {k: np.array(v, float) for k, v in out.items()}


def pair(name, left, right=None):
    """A channel of both sides, the right the left's mirror but for what `right` adds to it."""
    left = np.asarray(left, float)
    if name == 'face':
        return {'faceL': left, 'faceR': mirrored(left) if right is None else np.asarray(right, float)}
    if len(left) == 1:
        return {name + 'L': left, name + 'R': left if right is None else np.asarray(right, float)}
    if name.startswith('clav'):
        return {name + 'L': left, name + 'R': left * [1.0, -1.0, -1.0]}
    return {name + 'L': left, name + 'R': left * SIDE['R'] if right is None else np.asarray(right, float)}


def gills(keys, flare, throat=0.0):
    """`keys` with the frills stood out by `flare` degrees and the throat's pouch filled by `throat`."""
    return dict(keys, gillL=(0.0, FLARE['L'] * flare, 0.0), gillR=(0.0, FLARE['R'] * flare, 0.0), throat=(throat, 0.0, 0.0))


def _made(keys):
    return {k: np.asarray(v, float) for k, v in keys.items()}


def sunk(b, more=0.06):
    """The squat gathered lower and further back over its haunches: what it springs from."""
    r = rest(b)
    r.update(hips=r['hips'] + [0.0, -more, -0.05], hips_rot=(12.0, 0.0, 0.0), spine=(2.0, 0.0, 0.0), chest=(2.0, 0.0, 0.0), neck=(-6.0, 0.0, 0.0), head=(-9.0, 0.0, 0.0),
             **pair('elbow', (1.0, 0.25, -0.5)))
    return _made(r)


def reared(b, tall=1.0):
    """Up on its haunches, the belly hanging before it and both paws raised at its sides, the palms ahead: `tall` 0..1 from sitting back to its full height."""
    r = rest(b)
    r.update(hips=(0.0, -0.44 + 0.24 * tall, -0.12 + 0.02 * tall), hips_rot=(-6.0, 0.0, 0.0), spine=(-3.0, 0.0, 0.0), chest=(-5.0, 0.0, 0.0), neck=(2.0, 0.0, 0.0),
             head=(2.0, 0.0, 0.0), **pair('hand', (0.84, 1.18 + 0.24 * tall, 0.34)), **pair('elbow', (0.8, -0.8, -0.3)), **pair('face', AHEAD), **pair('curl', (6.0,)),
             **pair('thumb', (0.0,)), **pair('knee', (1.0, 0.35, 0.35 + 0.35 * tall)))
    return _made(r)


def leapt(b, up=0.16):
    """Off the ground, stretched out: the long arms thrust ahead with the palms down to land on, the hind legs trailing."""
    r = rest(b)
    r.update(hips=(0.0, -0.40 + up, 0.06), hips_rot=(34.0, 0.0, 0.0), spine=(2.0, 0.0, 0.0), chest=(-2.0, 0.0, 0.0), neck=(-16.0, 0.0, 0.0), head=(-20.0, 0.0, 0.0),
             **pair('hand', (0.50, 0.62 + up, 0.98)), **pair('elbow', (1.0, 0.1, -0.3)), **pair('face', DOWN), **pair('curl', (-20.0,)), **pair('thumb', (-14.0,)),
             **pair('foot', (0.40, 0.53 + up, -0.66)), **pair('knee', (0.9, -0.1, 0.8)), footL_rot=(30.0 + 100.0 * up, 0.0, 0.0), footR_rot=(30.0 + 100.0 * up, 0.0, 0.0))
    return _made(r)


def mixed(a, b, t):
    """Every channel `t` of the way from `a` to `b`."""
    return {n: np.asarray(a.get(n, b.get(n)), float) + (np.asarray(b.get(n, a.get(n)), float) - np.asarray(a.get(n, b.get(n)), float)) * t for n in set(a) | set(b)}


def added(keys, **more):
    """`keys` with these laid over them, channel by channel."""
    out = dict(keys)
    for n, v in more.items():
        out[n] = np.asarray(out.get(n, 0.0), float) + np.asarray(v, float)
    return out


def raised(keys, up, ahead=0.0):
    """`keys` with the whole body `up` off the ground and `ahead`: its feet and its paws with it."""
    return added(keys, **{n: (0.0, up, ahead) for n in ('hips', 'handL', 'handR', 'footL', 'footR')})


def carried_to(mod, sk, keys, anchor, target):
    """`keys` with the hips moved so that `anchor` is on `target`: its feet where they were."""
    miss = np.asarray(target, float) - point(mod, sk, keys, anchor)
    return added(keys, hips=miss)


def paw(home, u, phase, duty, stride, lift, roll=0.08):
    """Where a paw is at `u` of a cycle `stride` metres long, and its share of its swing (-1 on the ground, where it goes back with it, its wrist rolled up
    by `roll` over the claws before they leave)."""
    v = (u - phase) % 1.0
    half = stride * duty / 2
    if v < duty:
        t = max(0.0, (v / duty - 0.55) / 0.45)
        return home + [0.0, roll * t * t * (3 - 2 * t), half - 2 * half * v / duty], -1.0
    s = (v - duty) / (1.0 - duty)
    pace = -2 * half / duty * (1.0 - duty)
    return home + [0.0, lift * sin(pi * s) ** 1.2 + roll * (1.0 - s) ** 2, hermite(s, -half, half, pace, pace)], s


def turned_paw(home, u, phase, duty, angle, lift):
    """A paw's place as the body turns on the spot, `angle` radians a cycle (biped_gait.turn's feet), and its share of its swing."""
    v = (u - phase) % 1.0
    if v < duty:
        a, up, s = angle * (0.5 - v / duty) * duty, 0.0, -1.0
    else:
        s = (v - duty) / (1.0 - duty)
        a, up = angle * duty * (-0.5 + hermite(s, 0.0, 1.0, 0.0, 0.0)), lift * sin(pi * s)
    return np.array([home[0] * cos(a) + home[2] * sin(a), home[1] + up, -home[0] * sin(a) + home[2] * cos(a)]), s


def drooped(face, wrist, much):
    """A paw's facing as it is lifted: the wrist goes up first and the claws trail down after it, by `much` 0..1 but never into the ground the wrist is
    `wrist` metres above (a paw set flat has its wrist LAID up)."""
    f = np.asarray(face, float).copy()
    f[3:] /= np.linalg.norm(f[3:])
    f[4] -= min(0.85 * much, max(0.0, 0.7 * (float(wrist) - LAID) / PAW))
    return f
