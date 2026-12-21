"""
The night-gaunt's shared helpers (night_gaunt.py; its clips, blows and fall): the carried pose, its wings' poses, its tail's lash that
never stops, and the finding of where a point of its body is in a pose. Invented, fitting: the sheet (docs/creature_models/night_gaunt.md).
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Channels
from motion import wander

SIDES = 'LR'


def carried(sk):
    """The carried pose's channels: the legs let down and a little apart, the knees forward, the toes pointed; the paws a little forward
    and half closed; all else as made."""
    import night_gaunt as body
    b = body.limbs(sk).rest()
    b['footL'] = np.array([0.075, 0.2, 0.0])
    b['footR'] = np.array([-0.075, 0.22, 0.06])
    for s, m in (('L', 1.0), ('R', -1.0)):
        b['knee' + s] = np.array([0.15 * m, 0.0, 1.0])
        b[f'foot{s}_rot'] = np.array([40.0, 0.0, 0.0])
        b['hand' + s] = np.asarray(body.J[s]['wrist'], float) + [0.0, 0.03, 0.08]
        b['elbow' + s] = np.array([0.5 * m, 0.0, -0.8])
        b['curl' + s] = np.array([25.0])
    return b


def wings(flap=0.0, sweep=0.0, bend=0.0, fold=0.0, cup=0.0, right=None):
    """Both wings, each as the left is given (the right mirrored, or as `right` gives it): `flap` raises the arm out of the shoulder (-
    beats it down), `sweep` carries it back (- forward), `bend` closes the forearm in on the arm at the elbow, `fold` closes the fingers
    in on one another along the forearm (- spreads them), `cup` turns the web's trailing edge down under it."""
    def one(flap, sweep, bend, fold, cup, s):
        m = 1.0 if s == 'L' else -1.0
        return {f'wing{s}1': (cup * 0.3, m * sweep, m * flap), f'wing{s}2': (cup * 0.4, m * bend * 0.6, m * (0.35 * flap - bend * 0.5)),
                f'web{s}1': (cup * 0.2, m * fold * 0.15, -m * fold * 0.2), f'web{s}2': (cup * 0.4, m * fold * 0.5, -m * fold * 0.3),
                f'web{s}3': (cup * 0.5, m * fold * 0.9, -m * fold * 0.4)}
    r = right or (flap, sweep, bend, fold, cup)
    return {**one(flap, sweep, bend, fold, cup, 'L'), **one(*r, 'R')}


def beat(u, beats=1, rise=22.0, fall=30.0, phase=0.0):
    """A silent wing-beat at `u` of the way round a loop of `beats` beats: the wings sweep down and forward open, then rise half
    folded, back; with the body's lift (thrown up by each downstroke, sinking on the up). Returns (wing channels, lift in metres)."""
    a = tau * (beats * u + phase)
    down = sin(a)  # 1 at the bottom of the stroke
    w = wings(flap=(rise - fall) / 2 - (rise + fall) / 2 * down, sweep=-6.0 * sin(a - 0.7), bend=5.0 - 6.0 * down,
              fold=5.0 - 10.0 * down, cup=6.0 * sin(a + 0.9))  # (half folded on the up, no more: further, the web's root crowds the arm)
    return w, 0.04 * sin(a - 1.3)


def lash(u, beats=2, size=1.0, seed=0.0):
    """The tail's lash at `u` of the way round a loop: a wave running down it to the barb, side to side and up and down, never in
    time with anything else ("barbed tails that lashed needlessly and disquietingly")."""
    out = {}
    for k in range(6):
        a = tau * beats * u - 0.9 * k + seed
        sway = size * (6.0 + 3.0 * k) * wander(u, beats, seed=seed + 0.37 * k)
        out[f'tail{k + 1}'] = (size * (3.0 + k) * sin(a * 0.5 + 1.1 + seed) + 2.0 * size * sin(a + 0.4), sway, size * 4.0 * sin(a + 0.8))
    return out


def knead(u, beats=3, depth=1.0, seed=0.0):
    """The paws flexing, never still: each closes and opens on its own beat."""
    return {'curl' + s: (depth * (12.0 * wander(u, beats, seed=seed + (0.0 if s == 'L' else 1.9))),) for s in SIDES}


def add(ch, chans):
    for k, v in chans.items():
        ch.add(k, v)


def pose_of(mod, sk, keys):
    """The bones' world turns and places for a key laid over the carried pose."""
    ch = Channels({**mod.base(sk), **{k: np.asarray(v, float) for k, v in keys.items()}})
    rot, pos, _ = mod.solve(sk, ch)
    return sk.world(rot, pos)


def point(mod, sk, keys, anchor):
    """Where `anchor` is in the pose `keys` make (the model's frame, hung)."""
    from rig import qrot
    bone, at = mod.ANCHORS[anchor]
    wq, wp = pose_of(mod, sk, keys)
    b = sk.index(bone)
    return wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b])


def chest_turn(mod, sk, keys):
    """The chest's world turn in the pose `keys` make (a paw's channel rides it)."""
    wq, _ = pose_of(mod, sk, keys)
    return wq[sk.index('chest')]


def place(mod, sk, keys, s, anchor, target, rounds=6):
    """`keys` with the `s` paw moved (its wrist, `hand<s>`, as the chest carries it) until `anchor` is on `target` or as near as the arm
    brings it."""
    from rig import qinv, qrot
    out = {k: np.asarray(v, float).copy() for k, v in keys.items()}
    b = mod.base(sk)
    for _ in range(rounds):
        miss = np.asarray(target, float) - point(mod, sk, out, anchor)
        if np.linalg.norm(miss) < 0.004:
            break
        q = chest_turn(mod, sk, out)
        out['hand' + s] = np.asarray(out.get('hand' + s, b['hand' + s]), float) + qrot(qinv(q), miss)
    return out


def reach(mod, sk, keys, anchor, target, chans, step=8.0, rounds=4, limit=80.0):
    """`keys` with the channels `chans` {name: weight} turned (or moved, a hundredth of a metre a degree), a little at a time, until
    `anchor` is as near `target` as they bring it."""
    out = {k: np.asarray(v, float).copy() for k, v in keys.items()}
    target = np.asarray(target, float)
    best = float(np.linalg.norm(point(mod, sk, out, anchor) - target))
    for r in range(rounds):
        st = step / (2 ** r)
        for name, wgt in chans.items():
            unit = 0.01 if name == 'hips' else 1.0
            for i in range(3):
                for d in (-st * wgt, st * wgt):
                    trial = dict(out)
                    v = np.asarray(out.get(name, (0.0, 0.0, 0.0)), float).copy()
                    v[i] = np.clip(v[i] + d * unit, -limit * unit, limit * unit)
                    trial[name] = v
                    e = float(np.linalg.norm(point(mod, sk, trial, anchor) - target))
                    if e < best - 1e-4:
                        best, out = e, trial
    return out


def rest_of(b, *more):
    """Every channel a blow keys, as the body is carried: its first key and its last."""
    out = {n: np.zeros(3) for n in ('hips', 'hips_rot', 'root_rot', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'handL_rot', 'handR_rot')}
    out.update({k: np.asarray(v, float) for k, v in wings().items()})
    for k in ('handL', 'handR', 'elbowL', 'elbowR', 'curlL', 'curlR', 'footL', 'footR', 'kneeL', 'kneeR', 'footL_rot', 'footR_rot', *more):
        out[k] = np.asarray(b.get(k, (0.0, 0.0, 0.0)), float)
    return out
