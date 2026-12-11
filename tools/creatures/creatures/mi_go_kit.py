"""
What the Mi-Go's clips share: the game's frames (build/game.json), its carried pose (six claws on the ground, each knee up and out as a
crab's), its wings posed as one (an arm, a forearm and four ribs, the right a mirror of the left), its feelers' quiver, a part carried to
a point by searching the bones that carry it (biped_blow.point measures them), a claw's step, and a layer that keeps each claw within its
leg's reach on every frame. Channels are jointed.py's, a leg's side naming the leg too (footNL is the left nipper-limb's pad, kneeHR the
right hindmost knee); the wings, the feelers and the hind end are keyed by their bones' names.
"""

from __future__ import annotations

import json
import os
from math import pi, sin, tau

import numpy as np

from biped_blow import point
from motion import wander
from rig import qrot, quat

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['mi_go']

SIDES = ('NL', 'NR', 'ML', 'MR', 'HL', 'HR')
CONTACT = {'N': 'fore', 'M': 'foot', 'H': 'hind'}  # each leg's claw on the ground (mi_go.ANCHORS): the nipper-limbs' are fores
DROP = {'N': 0.07, 'M': 0.0, 'H': 0.08}  # how far each pad is set below where Tripo held it, for its claw to stand on the ground
SINK = 0.12  # metres: the most the under-body sinks to keep a claw where it stands
WING = ('Arm', 'Fore', 'F1', 'F2', 'F3', 'F4')


def contact(side):
    """The anchor a leg stands on: foreL, footR, hindL..."""
    return CONTACT[side[0]] + side[1]


def zero(*names):
    return {n: (0.0, 0.0, 0.0) for n in names}


_BASE = {}


def base(sk, mod):
    """The carried pose: each pad set down for its claw to stand on the ground, each knee bending the way it was made (up and out)."""
    import mi_go as body
    if id(sk) not in _BASE:
        out = body.limbs(sk).rest()
        for side in SIDES:
            f = body.side(side[1])
            hip, knee, pad, _ = (np.asarray(f(q), float) for q in body.J[side[0]])
            out['foot' + side] = pad - [0.0, DROP[side[0]], 0.0]
            axis = (pad - hip) / np.linalg.norm(pad - hip)
            bend = (knee - hip) - axis * ((knee - hip) @ axis)
            out['knee' + side] = bend / np.linalg.norm(bend)
        _BASE[id(sk)] = out
    return dict(_BASE[id(sk)])


def wings(spread=0.0, sweep=0.0, fold=0.0, pitch=0.0, twist=0.0, right=None):
    """Both wings, each as the left is given (the right mirrored, or as `right` gives it): `spread` lays the arm out to its side and
    down (- draws it in over the back), `sweep` carries the web back (- forward), `fold` closes the ribs down along the forearm (100
    lays them along it; - spreads them), `pitch` tips the whole wing forward (- back), `twist` turns the web's face."""
    def one(spread, sweep, fold, pitch, twist, s):
        m = 1.0 if s == 'L' else -1.0
        out = {f'wingArm{s}': (pitch, m * sweep, -m * spread), f'wingFore{s}': (pitch * 0.3, m * sweep * 0.3, -m * (spread * 0.25 + twist))}
        axis, shares = _folds()[s]
        for k, share in enumerate(shares):
            out[f'wingF{k + 1}{s}'] = yxz(quat(axis, fold * share))
        return out
    r = right or (spread, sweep, fold, pitch, twist)
    return {**one(spread, sweep, fold, pitch, twist, 'L'), **one(*r, 'R')}


_FOLDS = {}


def _folds():
    """Each wing's fold: the ribs close in the plane of their own web, about its normal, toward the forearm, each by its share of `fold`
    (the Hound's way, the_hound_kit)."""
    if not _FOLDS:
        import mi_go as body
        for s in 'LR':
            f, w = body.side(s), body.J['wing']
            wrist, elbow = np.asarray(f(w['wrist'])), np.asarray(f(w['elbow']))
            tips = [np.asarray(f(t)) - wrist for t in w['tips']]
            n = np.cross(tips[0], tips[3])
            n /= np.linalg.norm(n)
            back = (elbow - wrist) / np.linalg.norm(elbow - wrist)
            shares = [np.degrees(np.arccos(np.clip(t @ back / np.linalg.norm(t), -1, 1))) / 100.0 for t in tips]
            _FOLDS[s] = (n, shares)
    return _FOLDS


def yxz(q):
    """The game's 'YXZ' angles (rig.euler) of the turn `q`, in degrees."""
    from rig import qmat
    m = qmat(q)
    x = np.degrees(np.arcsin(np.clip(-m[1, 2], -1.0, 1.0)))
    return (x, float(np.degrees(np.arctan2(m[0, 2], m[2, 2]))), float(np.degrees(np.arctan2(m[1, 0], m[1, 1]))))


def quiver(ch, u, amount, seed=0.0, cycles=3):
    """The feelers' own life: each tuft twitching to its own wander, no two together (the CHAINS sway them on top)."""
    for k in range(6):
        m = amount * (0.35 if k >= 4 else 1.0)  # (the rear tufts, under the wings' roots, twitch least)
        a = m * wander(u, cycles + k, seed=seed + 0.61 * k)
        b = m * 0.7 * sin(tau * (cycles + 1) * u + seed + 1.3 * k)
        ch.add(f'feeler{k}', (a, b, 0.5 * a))


def carried(b, *more):
    """Every channel a blow keys, as the body is carried: its first key and its last."""
    out = dict(zero('hips', 'hips_rot', 'head', 'abdomen', *[f'feeler{k}' for k in range(6)]), **wings())
    for side in SIDES:
        out['foot' + side] = np.asarray(b['foot' + side], float)
        out['foot' + side + '_rot'] = (0.0, 0.0, 0.0)
    for k in more:
        out[k] = np.asarray(b[k], float)
    return out


def search(mod, sk, keys, anchor, target, chans, lim=80.0, steps=(16.0, 8.0, 4.0, 2.0, 1.0)):
    """`keys` with the channels `chans` ({name: (axes, share)}) turned so that `anchor` is at `target`, as near as they go: one search
    over a turn shared out among the channels by their shares (thousand_young_kit's)."""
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


def reach_to(mod, sk, keys, side, anchor, target, steps=(0.08, 0.04, 0.02, 0.01, 0.005)):
    """`keys` with the pad of leg `side` moved so that `anchor` (on its claw) is at `target`: a search over the pad's place."""
    out = dict(keys)
    pad = np.asarray(out['foot' + side], float).copy()
    best = float(np.linalg.norm(point(mod, sk, out, anchor) - target))
    for step in steps:
        better = True
        while better:
            better = False
            for i in range(3):
                for d in (-step, step):
                    q = pad.copy()
                    q[i] += d
                    e = float(np.linalg.norm(point(mod, sk, dict(out, **{'foot' + side: q}), anchor) - target))
                    if e < best - 1e-5:
                        best, pad, better = e, q, True
    out['foot' + side] = pad
    return out


def _joints(mod, sk, ch):
    rot, pos, _ = mod.limbs(sk).solve(sk, ch)
    return sk.world(rot, pos)


def _gap(mod, sk, ch, side, wq, wp):
    """The leg's hip, where its pad is set and the most the leg reaches."""
    lim = mod.limbs(sk)
    chain = lim.legs[side]
    h = sk.index('thorax')
    root = wp[h] + qrot(wq[h], sk.offset(sk.index(chain[0])))
    most = (lim.length[chain[0]] + lim.length[chain[1]]) * 0.995
    return root, np.asarray(ch.v('foot' + side), float), most


def _sink(mod, sk, ch, wq, wp):
    """How far the under-body must sink for every claw to reach where it is set."""
    most_sink = 0.0
    for side in SIDES:
        root, at, most = _gap(mod, sk, ch, side, wq, wp)
        gap = at - root
        if float(np.linalg.norm(gap)) <= most or gap[1] >= 0.0:
            continue
        level = most * most - gap[0] ** 2 - gap[2] ** 2
        need = (-np.sqrt(level) - gap[1]) if level > 0.0 else -gap[1]
        most_sink = max(most_sink, float(need))
    return min(most_sink, SINK)


def reachable(mod, sk):
    """A clip's layer: the under-body sunk on its legs as far as a claw needs to stand where it is set, then each pad kept within its
    leg's reach on every frame (a pose that asks more is met as near as the leg goes)."""
    def layer(f, ch):
        for _ in range(2):
            wq, wp = _joints(mod, sk, ch)
            sink = _sink(mod, sk, ch, wq, wp)
            if sink <= 1e-5:
                break
            ch['hips'] = np.asarray(ch.v('hips'), float) - [0.0, sink * 1.02, 0.0]
        wq, wp = _joints(mod, sk, ch)
        for side in SIDES:
            root, at, most = _gap(mod, sk, ch, side, wq, wp)
            gap = at - root
            d = float(np.linalg.norm(gap))
            if d > most:
                ch['foot' + side] = root + gap * most / d
    return layer


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A claw through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.4, s


def planted(c, f, every=SIDES):
    """Every claw in `every` planted through the whole clip."""
    for side in every:
        c.plant(contact(side), 0, f)
