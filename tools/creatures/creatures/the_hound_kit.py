"""
What the Hound's clips share: the game's frames (build/game.json), its carried pose, its wings posed as one (a bat's arm and fingers,
the right a mirror of the left), its jaws and its foreclaws carried to a point by searching the neck and the paw (biped_blow.point
measures them), and a layer that keeps each paw within its leg's reach on every frame (the solver says so where it is not).
Channels are jointed.py's; the wings, the jaw, the ears and the tail are keyed by their bones' names.
"""

from __future__ import annotations

import json
import os

import numpy as np

from biped_blow import point
from rig import qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['the_hound']

TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'jaw')
TAILS = tuple(f'tail{i}' for i in range(1, 7))


def zero(*names):
    return {n: (0.0, 0.0, 0.0) for n in names}


def base(sk, mod):
    return mod.limbs(sk).rest()


def carried(b, *more):
    """Every channel a blow keys, as the body is carried: its first key and its last."""
    out = dict(zero('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'jaw', 'earL', 'earR', 'tail1', 'tail2'), **wings())
    for k in ('handL', 'handR', 'footL', 'footR', 'metaL', 'metaR', *more):
        out[k] = np.asarray(b[k], float)
    out['handL_rot'] = out['handR_rot'] = out['footL_rot'] = out['footR_rot'] = (0.0, 0.0, 0.0)
    return out


def wings(lift=0.0, sweep=0.0, reach=0.0, fan=0.0, twist=0.0, right=None):
    """Both wings, each as the left is given (the right mirrored, or as `right` gives it): `lift` raises the arm over the back (- lowers
    it out to the side), `sweep` carries it back (- forward), `reach` turns its wrist forward and up, `fan` closes the fingers back
    along the arm (- spreads them), `twist` turns the web's face."""
    def one(lift, sweep, reach, fan, twist, s):
        m = 1.0 if s == 'L' else -1.0
        return {f'wing{s}1': (reach * 0.5, m * sweep, m * lift), f'wing{s}2': (reach * 0.5, m * sweep * 0.3, m * twist),
                f'wing{s}3': (0.0, m * fan * 0.6, 0.0), f'wing{s}4': (0.0, m * fan * 0.9, 0.0), f'wing{s}5': (0.0, m * fan * 1.1, 0.0)}
    r = right or (lift, sweep, reach, fan, twist)
    return {**one(lift, sweep, reach, fan, twist, 'L'), **one(*r, 'R')}


def bite(mod, sk, keys, target, head=0.4):
    """`keys` with the neck and the head turned so that its mouth is at `target` (as near as they go): the neck takes the most of it,
    the head `head` of what the neck does."""
    out = dict(keys)
    nk, hd = np.asarray(out.get('neck', (0, 0, 0)), float).copy(), np.asarray(out.get('head', (0, 0, 0)), float).copy()
    base_hd = hd.copy()

    def miss(n):
        trial = dict(out, neck=n, head=base_hd + n * head * [1, 1, 0])
        return float(np.linalg.norm(point(mod, sk, trial, 'mouth') - target))
    best = miss(nk)
    for step in (16.0, 8.0, 4.0, 2.0, 1.0):
        better = True
        while better:
            better = False
            for i in (0, 1):
                for d in (-step, step):
                    t = nk.copy()
                    t[i] = np.clip(t[i] + d, -80.0, 80.0)
                    e = miss(t)
                    if e < best - 1e-5:
                        best, nk, better = e, t, True
    out['neck'] = nk
    out['head'] = base_hd + nk * head * [1, 1, 0]
    return out


def claw(mod, sk, keys, s, target, anchor=None):
    """`keys` with the `s` forepaw moved so that its claws (or `anchor`) are at `target`, kept within the leg's reach."""
    out = dict(keys)
    name = anchor or 'claw' + s
    for _ in range(6):
        gap = np.asarray(target, float) - point(mod, sk, out, name)
        if np.linalg.norm(gap) < 0.004:
            break
        out['hand' + s] = np.asarray(out['hand' + s], float) + gap
        out['hand' + s] = held(mod, sk, out, 'hand' + s)
    return out


def tucked(mod, sk, keys, s, drop=0.12, ahead=0.22, out=0.07):
    """`keys` with the `s` forepaw folded and held up before its own shoulder, out a little to its side, wherever the trunk has carried
    the shoulder (a paw held off the ground, clear of the chest a reared body stands it against)."""
    from keykit import Channels
    ch = Channels({**base(sk, mod), **{k: np.asarray(v, float) for k, v in keys.items()}})
    wq, wp = _joints(mod, sk, ch)
    side = out if s == 'L' else -out
    return dict(keys, **{'hand' + s: np.asarray(wp[sk.index('arm' + s)], float) + [side, -drop, ahead], 'hand' + s + '_rot': (70.0, 0.0, 0.0)})


def _joints(mod, sk, ch):
    rot, pos, _ = mod.limbs(sk).solve(sk, ch)
    return sk.world(rot, pos)


def held(mod, sk, keys, limb):
    """Where `limb` (a paw's channel) may be in the pose `keys` make: its own place, or as near as its leg reaches."""
    from keykit import Channels
    ch = Channels({**base(sk, mod), **{k: np.asarray(v, float) for k, v in keys.items()}})
    return _reach(mod, sk, ch, limb, *_joints(mod, sk, ch))


def _reach(mod, sk, ch, limb, wq, wp):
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
    gap = at - root
    d = float(np.linalg.norm(gap))
    if d <= most:
        return target
    return target + (root + gap * most / d - at)


def reachable(mod, sk):
    """A clip's layer: each paw kept within its leg's reach on every frame (a pose that asks more is met as near as the leg goes)."""
    def layer(f, ch):
        wq, wp = _joints(mod, sk, ch)
        for limb in ('handL', 'handR', 'footL', 'footR'):
            ch[limb] = _reach(mod, sk, ch, limb, wq, wp)
    return layer
