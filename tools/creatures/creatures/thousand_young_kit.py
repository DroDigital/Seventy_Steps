"""
What the Thousand Young's clips share: the game's frames (build/game.json), its carried pose, its tentacles posed and writhing, a part
carried to a point by searching the bones that carry it (biped_blow.point measures them), and a layer that keeps each hoof within its
leg's reach on every frame. Channels are jointed.py's; the jaw and the tentacles are keyed by their bones' names.
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

import numpy as np

from biped_blow import point
from motion import wander
from rig import qrot

HERE = os.path.dirname(os.path.abspath(__file__))
LIMBS = ('handL', 'handR', 'footL', 'footR')
SINK = 0.12  # metres: the most the bulk sinks to keep a hoof where it stands
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['thousand_young']

TENTACLES = ('tentL', 'tentR', 'curlL', 'curlR')
SIDE = {'tentL': 1.0, 'curlL': 1.0, 'tentR': -1.0, 'curlR': -1.0}


def zero(*names):
    return {n: (0.0, 0.0, 0.0) for n in names}


def base(sk, mod):
    return mod.limbs(sk).rest()


def tents(**each):
    """The tentacles' keys: each named one as (lift, swing, curl, roll) for its side (the right's mirrored), the rest held as made.
    `lift` raises it from its root (- lowers it), `swing` carries it forward (- back), `curl` closes it on itself (- opens it straight),
    `roll` turns it about its own root."""
    out = {}
    for t in TENTACLES:
        lift, swing, curl, roll = (list(each.get(t, ())) + [0.0, 0.0, 0.0, 0.0])[:4]
        m = SIDE[t]
        if t.startswith('tent'):  # out over the flank: it lifts about the body's length, swings about the up axis
            out[t + '1'] = (0.0, -m * swing, m * lift)
            out[t + '2'] = (0.0, 0.0, m * (lift * 0.3 - curl * 0.3))
            out[t + '3'] = (0.0, 0.0, -m * curl * 0.5)
            out[t + '4'] = (roll, 0.0, -m * curl * 0.6)
        else:  # up and hooked forward: it lifts back about the across axis, swings out to its side
            out[t + '1'] = (-lift, m * roll, -m * swing * 0.4)
            out[t + '2'] = (curl * 0.25, 0.0, 0.0)
            out[t + '3'] = (curl * 0.5, 0.0, 0.0)
            out[t + '4'] = (curl * 0.6, 0.0, 0.0)
    return out


def all_tents(lift=0.0, swing=0.0, curl=0.0):
    return tents(**{t: (lift, swing, curl) for t in TENTACLES})


def writhe(ch, u, amount, seed=0.0, cycles=2):
    """The tentacles' own life: each a slow wave along it from the root, no two together."""
    for j, t in enumerate(TENTACLES):
        ph = seed + 1.7 * j
        for k in range(1, 5):
            a = amount * (0.4 + 0.3 * k) * sin(tau * cycles * u + ph - 0.9 * k)
            b = amount * 0.6 * (0.3 + 0.25 * k) * wander(u, 3 + j, seed=ph + k * 0.37)
            ch.add(f'{t}{k}', (b, 0.0, a) if t.startswith('tent') else (0.5 * a - 0.25 * amount, b, 0.0))  # (a hook writhes back more than on, clear of its brow)


def carried(b, *more):
    """Every channel a blow keys, as the body is carried: its first key and its last."""
    out = dict(zero('hips', 'hips_rot', 'spine', 'chest', 'head', 'jaw', 'clavL', 'clavR'), **all_tents())
    for k in ('handL', 'handR', 'footL', 'footR', 'metaL', 'metaR', *more):
        out[k] = np.asarray(b[k], float)
    out['handL_rot'] = out['handR_rot'] = out['footL_rot'] = out['footR_rot'] = (0.0, 0.0, 0.0)
    return out


def search(mod, sk, keys, anchor, target, chans, lim=80.0, steps=(16.0, 8.0, 4.0, 2.0, 1.0)):
    """`keys` with the channels `chans` ({name: (axes, share)}) turned so that `anchor` is at `target`, as near as they go: one search
    over a turn shared out among the channels by their shares."""
    out = {k: (np.asarray(v, float).copy() if not isinstance(v, (int, float)) else v) for k, v in keys.items()}
    start = {n: np.asarray(out.get(n, (0.0, 0.0, 0.0)), float).copy() for n in chans}
    t = np.zeros(3)

    def trial(t):
        return dict(out, **{n: start[n] + t * np.asarray(ax, float) * share for n, (ax, share) in chans.items()})

    def miss(t):
        return float(np.linalg.norm(point(mod, sk, trial(t), anchor) - target))
    best = miss(t)
    for step in steps:
        better = True
        while better:
            better = False
            for i in range(3):
                for d in (-step, step):
                    u = t.copy()
                    u[i] = np.clip(u[i] + d, -lim, lim)
                    e = miss(u)
                    if e < best - 1e-5:
                        best, t, better = e, u, True
    return trial(t)


def maw(mod, sk, keys, target):
    """`keys` with the front turned and the trunk lifted so that its maw is at `target`."""
    return search(mod, sk, keys, 'mouth', target, {'chest': ((1, 1, 0), 0.6), 'head': ((1, 1, 0), 0.9), 'spine': ((1, 0, 0), 0.3)})


def lash(mod, sk, keys, t, anchor, target, lim=120.0):
    """`keys` with the tentacle `t` turned out from its root and straightened so that `anchor` is at `target`, by at most `lim` degrees."""
    return search(mod, sk, keys, anchor, target, {t + '1': ((1, 1, 1), 1.0), t + '2': ((0, 1, 1), 0.5)}, lim=lim)


def _joints(mod, sk, ch):
    rot, pos, _ = mod.limbs(sk).solve(sk, ch)
    return sk.world(rot, pos)


def _gap(mod, sk, ch, limb, wq, wp):
    """The leg's root, where its hoof asks it to reach (the hock, for a hind leg) and the most it reaches."""
    lim = mod.limbs(sk)
    s = limb[-1]
    target = np.asarray(ch.v(limb), float)
    if limb.startswith('hand'):
        clav, upper, lower, _ = lim.arms[s]
        c = sk.index(clav)
        root = wp[c] + qrot(wq[c], sk.offset(sk.index(upper)))
        most = (lim.length[upper] + lim.length[lower]) * 0.995
        at = target
    else:
        chain = lim.legs[s]
        h = sk.index('hips')
        root = wp[h] + qrot(wq[h], sk.offset(sk.index(chain[0])))
        most = (lim.length[chain[0]] + lim.length[chain[1]]) * 0.995
        lean = np.radians(float(ch.v('meta' + s, (40.0,))[0]))
        rise = lim.length[chain[2]] * np.array([0.0, np.cos(lean), -np.sin(lean)])
        at = target + rise
    return root, at, most, target


def _reach(mod, sk, ch, limb, wq, wp):
    root, at, most, target = _gap(mod, sk, ch, limb, wq, wp)
    gap = at - root
    d = float(np.linalg.norm(gap))
    if d <= most:
        return target
    return target + (root + gap * most / d - at)


def _sink(mod, sk, ch, wq, wp):
    """How far the bulk must sink for every hoof to reach where it is set (its legs stand all but straight as made)."""
    most_sink = 0.0
    for limb in LIMBS:
        root, at, most, _ = _gap(mod, sk, ch, limb, wq, wp)
        gap = at - root
        if float(np.linalg.norm(gap)) <= most or gap[1] >= 0.0:
            continue
        level = most * most - gap[0] ** 2 - gap[2] ** 2
        need = (-np.sqrt(level) - gap[1]) if level > 0.0 else -gap[1]
        most_sink = max(most_sink, float(need))
    return min(most_sink, SINK)


def reachable(mod, sk):
    """A clip's layer: the bulk sunk on its legs as far as a hoof needs to stand where it is set (a hoof planted stays planted, the
    hips give), then each hoof kept within its leg's reach on every frame (a pose that asks more is met as near as the leg goes)."""
    def layer(f, ch):
        for _ in range(2):
            wq, wp = _joints(mod, sk, ch)
            sink = _sink(mod, sk, ch, wq, wp)
            if sink <= 1e-5:
                break
            ch['hips'] = np.asarray(ch.v('hips'), float) - [0.0, sink * 1.02, 0.0]
        wq, wp = _joints(mod, sk, ch)
        for limb in LIMBS:
            ch[limb] = _reach(mod, sk, ch, limb, wq, wp)
    return layer


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A hoof through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.4, s
