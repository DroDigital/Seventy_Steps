"""
The shantak's shared helpers (shantak.py; its clips, blows and fall): the pose it is carried in, the heavy beat of its wings with all
that the beat does to the rest of it, and the finding of the turns that bring a point of its body to a place. The channels are
shantak_solve.py's. Every number invented, fitting: the sheet (docs/creature_models/shantak.md).
"""

from __future__ import annotations

import json
import os
from math import cos, radians, sin, tau

import numpy as np

from keykit import Channels
from motion import wander
from rig import qrot
from shantak_rig import NECK, SIDES, TAIL

GAME = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build', 'game.json')))['shantak']


def both(name, *value):
    """A channel of either side, the same on both."""
    return {name + s: np.array(value, float) for s in SIDES}


def wings(arm=-1.0, fore=0.0, hand=0.0, sweep=2.0, twist=0.0, turn=0.0, fold=0.2, cup=0.0, curl=0.0, fan=0.0, sides=SIDES):
    """Both wings (or one) as the channels shantak_solve.py turns: raised by `arm` (- beaten down), each part more by `fore` and
    `hand`; swept, twisted; folded in 0..1; the fingers cupped at the wrist, curled at their middles, fanned."""
    out = {}
    for s in sides:
        out.update({'flap' + s: np.array([arm, fore, hand], float), 'lie' + s: np.array([sweep, twist, turn], float),
                    'fold' + s: np.array([fold], float), 'web' + s: np.array([cup, curl, fan], float)})
    return out


def aloft():
    """The pose it is carried in, hung on its wings: the trunk half laid forward, the neck drawn up in a bow and the long head turned
    down on what is before it, a little to one side; the legs let down half drawn up, the toes closing; the tail out behind."""
    b = {'root': np.zeros(3), 'root_rot': np.zeros(3), 'hips': np.zeros(3), 'hips_rot': np.array([24.0, 0.0, 0.0]),
         'spine': np.array([2.0, 0.0, 0.0]), 'chest': np.array([-3.0, 0.0, 0.0]),
         'neck1': np.array([-15.0, 0.0, 0.0]), 'neck2': np.array([-11.0, 1.5, 0.0]), 'neck3': np.array([-2.0, 2.0, 0.0]),
         'neck4': np.array([8.0, 2.0, 2.0]), 'head': np.array([9.0, 1.0, 5.0]), 'gape': np.array([9.0])}
    b.update(wings())
    b.update(both('hip', 4.0, 4.0) | both('toes', 34.0, -6.0))
    b['legL'], b['footL_rot'] = np.array([-32.0, 8.0, 6.0]), np.array([52.0, 0.0, 0.0])
    b['legR'], b['footR_rot'] = np.array([-22.0, 4.0, 8.0]), np.array([56.0, 0.0, 0.0])
    b.update(both('leer', 7.0) | both('ear', 10.0, 0.0, 0.0) | both('scap', 0.0, 0.0, 0.0))
    for k, name in enumerate(TAIL):
        b[name] = np.array([(-10.0, -6.0, -3.0, 1.0, 3.0, 5.0)[k], 0.0, 0.0])
    return b


CARRIED = tuple(aloft())  # every channel a blow may key


def rest_of(*more):
    """Every channel as the body is carried: a blow's first key and its last."""
    b = aloft()
    return {k: b.get(k, np.zeros(3)) for k in (*CARRIED, *more)}


def pose(**turned):
    """The carried pose with some of its channels given anew."""
    b = aloft()
    b.update({k: np.asarray(v, float) for k, v in turned.items()})
    return b


def more(base, **added):
    """A pose with turns added to its own."""
    out = dict(base)
    for k, v in added.items():
        out[k] = np.asarray(out.get(k, 0.0), float) + np.asarray(v, float)
    return out


# --- the beat ---------------------------------------------------------------------------------------------------------------------------

def beat(a, size=1.0, reach=1.0, uneven=(0.0, 0.0)):
    """What one wing-beat adds at the angle `a` of it (radians: 0 with the wings at their height, pi with them at their depth), `size`
    of its full depth: down they are stretched and their webs bellied up by the air, the tips late after the arms; up they are
    half drawn in, `reach` of it. `uneven` puts the left and the right wing a little out of step (radians)."""
    out = {}
    for s, late in zip(SIDES, uneven):
        b = a + late
        up = max(0.0, 0.5 - 0.5 * sin(b)) ** 1.5
        out['flap' + s] = np.array([39.0 * cos(b), 9.0 * cos(b - 0.75), 14.0 * cos(b - 1.3)]) * size
        out['lie' + s] = np.array([-8.0 * cos(b - 0.4), 7.0 * sin(b), 9.0 * sin(b - 0.6)]) * size
        out['fold' + s] = np.array([(0.30 * up - 0.12) * reach * min(1.0, size)])
        out['web' + s] = np.array([-9.0 * sin(b - 0.5), -13.0 * sin(b - 0.9), 3.0 * sin(b)]) * size
        out['scap' + s] = np.array([4.0 * cos(b - 0.2), 2.0 * cos(b - 0.5), 0.0]) * size
    return out


def heave(a, size=1.0, legs=1.0, tail=1.0, neck=1.0):
    """What the beat does to the body it carries: thrown up by the downstroke and dropped by the up, the trunk rocking on it; the neck
    giving the other way, so that the head keeps its place; the legs swinging late, one after the other; the tail trailing after all."""
    out = {'root': np.array([0.0, -0.10 * cos(a - 0.6), 0.03 * sin(a - 0.4)]) * size,
           'hips_rot': np.array([3.6 * sin(a - 0.3), 0.0, 0.0]) * size, 'spine': np.array([1.3 * sin(a - 0.7), 0.0, 0.0]) * size,
           'chest': np.array([-1.6 * sin(a - 0.2), 0.0, 0.0]) * size}
    for k, name in enumerate(NECK):
        out[name] = np.array([-(1.7, 1.6, 1.3, 0.8)[k] * sin(a - 0.5 - 0.25 * k), 0.0, 0.0]) * size * neck
    out['head'] = np.array([2.6 * sin(a - 1.6), 0.0, 0.0]) * size * neck
    for s, late in (('L', 0.0), ('R', 0.55)):
        b = a - 1.5 - late
        out['leg' + s] = np.array([5.0 * sin(b), 6.0 * sin(b - 0.7), 5.0 * sin(b - 1.3)]) * size * legs
        out[f'foot{s}_rot'] = np.array([6.0 * sin(b - 1.8), 0.0, 0.0]) * size * legs
        out['toes' + s] = np.array([5.0 * sin(b - 2.2), 0.0]) * size * legs
    for k, name in enumerate(TAIL):
        out[name] = np.array([(1.8 + 0.8 * k) * sin(a - 1.1 - 0.5 * k), 0.0, 0.0]) * size * tail
    return out


def add(ch, chans, share=1.0):
    for k, v in chans.items():
        ch.add(k, np.asarray(v, float) * share)


def eased(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def window(f, a, b, ins=8, outs=8):
    """1 between frames a and b, eased in before and out after."""
    return eased((f - (a - ins)) / max(ins, 1e-6)) * eased(((b + outs) - f) / max(outs, 1e-6))


def hushed(f, spans):
    out = 1.0
    for a, b, share in spans:
        out *= 1.0 - share * window(f, a, b)
    return out


def shallow(a, b, share, ins=5, outs=5):
    """A beat's depth made less by `share` between two frames: the body is low there, and the ground near its wings' tips."""
    return lambda f: 1.0 - share * window(f, a, b, ins, outs)


def alive(n, beats, wings_=1.0, body=1.0, quiet=(), still=(), ins=8, outs=10, seed=0.0, phase=0.25):
    """A blow's layer of what never stops in the air, eased in from its first frame and out to its last: the beat (`beats` of it, or a
    turning given as a function of the frame; `wings_` and `body` its depth, or theirs), the body's heave on it, the head's small wandering, the ears, the tail's slow sway.
    `quiet` [(from, to, share)] stills the wings' beat while they do something of their own, `still` the body's heave. Where one blow
    runs on into the next, the first is given `outs` 0 and the next `ins` 0, and the beat goes on through the join."""
    turn = beats if callable(beats) else (lambda f: tau * (beats * f / n + phase))

    def life(f, ch):
        k = min(eased(f / ins) if ins else 1.0, eased((n - f) / outs) if outs else 1.0)
        a = turn(f)
        add(ch, beat(a, wings_(f) if callable(wings_) else wings_), k * hushed(f, quiet))
        add(ch, heave(a, body(f) if callable(body) else body), k * hushed(f, still))
        u = f / n
        k = eased(f / 8.0) * eased((n - f) / 8.0)
        for i, name in enumerate(TAIL):
            ch.add(name, np.array([0.0, (2.0 + 1.1 * i) * wander(u, 1, seed=seed + 0.8 + 0.33 * i), 0.0]) * k)
        flick(ch, f / 130.0, k, seed)
    return life


def flick(ch, u, k=1.0, seed=0.0):
    """The ears at `u` of the way round a loop, each on its own: they turn, and now and then one flicks."""
    for i, s in enumerate(SIDES):
        t = tau * u + seed + 1.9 * i
        snap = max(0.0, sin(3 * t)) ** 16
        ch.add('ear' + s, np.array([5.0 * sin(2 * t) + 18.0 * snap, 10.0 * sin(t + 0.6) + 10.0 * snap, 0.0]) * k)


def paced(*keys):
    """The beat's turning keyed by hand: (frame, beats gone: a whole number with the wings at their height, a half more at their depth)
    as a function of the frame, never running back, so that a blow falls where the wings drive it."""
    from scipy.interpolate import PchipInterpolator
    turn = PchipInterpolator([k[0] for k in keys], [tau * k[1] for k in keys])
    return lambda f: float(turn(f))


# --- places -----------------------------------------------------------------------------------------------------------------------------

def centre(mod, hit, f):
    """Where the game's hit sphere is on frame f, in the model's frame (the body drawn `HOVER` up): round its arc through the window."""
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    a = radians(a0 + (a1 - a0) * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0))))
    return np.array([-sin(a) * hit['reach'], hit['height'] - mod.HOVER, cos(a) * hit['reach']])


def world(mod, sk, keys):
    rot, pos, _ = mod.solve(sk, Channels({k: np.asarray(v, float) for k, v in keys.items()}))
    return sk.world(rot, pos)


def points(mod, sk, keys, anchors):
    """Where each of `anchors` is in the pose `keys` make (the model's frame, hung)."""
    wq, wp = world(mod, sk, keys)
    out = []
    for name in anchors:
        bone, at = mod.ANCHORS[name]
        b = sk.index(bone)
        out.append(wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b]))
    return np.array(out)


def reach(mod, sk, keys, goals, chans, rounds=14, stiff=0.03, near=0.004):
    """`keys` with some of its channels turned until each anchor of `goals` {anchor: place} is there, or as near as they bring it, and
    each from its own as little as may be: `chans` {channel: (how freely each of its values may move, the most it may)}. Damped least
    squares on what a small turn of each does."""
    out = {k: np.asarray(v, float).copy() for k, v in keys.items()}
    names, want = list(goals), np.concatenate([np.asarray(v, float) for v in goals.values()])
    first = {k: out.get(k, np.zeros(3)).copy() for k in chans}
    slots = [(k, i, free, most) for k, (frees, most) in chans.items() for i, free in enumerate(np.ravel(frees)) if free > 0]
    unit = lambda k: 0.01 if k in ('root', 'hips') else 1.0  # noqa: E731  (a place moves a hundredth of a metre for a degree)
    for k in chans:
        out.setdefault(k, np.zeros(3))
    for _ in range(rounds):
        at = points(mod, sk, out, names).ravel()
        miss = want - at
        if np.abs(miss).max() < near:
            break
        jac = np.zeros((len(want), len(slots)))
        for j, (k, i, free, _) in enumerate(slots):
            trial = dict(out)
            trial[k] = out[k].copy()
            trial[k][i] += 1.5 * unit(k)
            jac[:, j] = (points(mod, sk, trial, names).ravel() - at) / 1.5 * free
        step = jac.T @ np.linalg.solve(jac @ jac.T + stiff ** 2 * np.eye(len(want)) * 0.05, miss)
        step = np.clip(step, -14.0, 14.0)
        for (k, i, free, most), d in zip(slots, step):
            v = out[k][i] + d * free * unit(k)
            out[k][i] = np.clip(v, first[k][i] - most * unit(k), first[k][i] + most * unit(k))
    return out
