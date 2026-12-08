"""
What a biped's blows are keyed with (docs/CREATURE_MODELS.md §8 to §10): where the game's hit sphere is on a frame (combat.ts
hitCentre), a point about the body by the game's bearing, and `place`, which keys a hand so that a point it carries (a knife's tip, the
knuckles it goes on) lands where it is asked, and a thing it holds points where it is asked. The kit's (biped.py) `reach` brings a
wrist toward a target; this lands what the hand holds there, solving the pose as the game will skin it. The blows stay each creature's
own (§8): this file only keeps what they strike with where the game wounds.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

import biped
from keykit import Channels
from rig import qrot


def polar(bearing, reach, height):
    """A point about the body: `bearing` degrees to its right of straight ahead (the game's arc), `reach` out, `height` up."""
    a = radians(bearing)
    return np.array([-sin(a) * reach, height, cos(a) * reach])


def ease(t):
    u = max(0.0, min(1.0, t))
    return u * u * (3 - 2 * u)


def centre(hit, f):
    """Where the game's hit sphere is on frame f: round its arc through the window (combat.ts hitCentre)."""
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    return polar(a0 + (a1 - a0) * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0))), hit['reach'], hit['height'])


def pose_of(mod, sk, keys):
    """The bones' world turns and places for a key laid over the creature's carried pose (its hands where the key sets them)."""
    ch = Channels({**mod.base(sk, hang=False), **{k: np.asarray(v, float) for k, v in keys.items()}})
    rot, pos, _ = mod.solve(sk, ch)
    return sk.world(rot, pos)


def point(mod, sk, keys, anchor):
    """Where the creature's `anchor` is in the pose `keys` make."""
    bone, at = mod.ANCHORS[anchor]
    wq, wp = pose_of(mod, sk, keys)
    b = sk.index(bone)
    return wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b])


def axis(mod, sk, keys, bone):
    """The way `bone` points (head to tail) in the pose `keys` make."""
    wq, _ = pose_of(mod, sk, keys)
    b = sk.index(bone)
    d = qrot(wq[b], sk.tail[bone] - sk.head[b])
    return d / np.linalg.norm(d)


def arm(mod):
    """How far the wrist can be from the shoulder: the upper arm and the forearm in a line."""
    J = {k: np.asarray(v, float) for k, v in mod.J.items() if k in ('shoulder', 'elbow', 'wrist')}
    return float(np.linalg.norm(J['elbow'] - J['shoulder']) + np.linalg.norm(J['wrist'] - J['elbow']))


def place(mod, sk, keys, s, anchor, target, toward=None, bone=None, rounds=5, lean=0.0, within=0.0):
    """`keys` with the `s` hand moved so that `anchor` (a point the hand carries) lands on `target`, and, given `toward`, its wrist bent
    so that `bone` (what the hand holds) points that way as near as the wrist allows. The hand is kept within the arm's reach of where the
    trunk carries its shoulder (biped.reach), so a target out of reach is met as near as it can be; given `lean`, a point still further
    than `within` from it carries the hips toward it (across the ground, up to `lean` metres), as a body leans into a blow."""
    out = dict(keys)
    w = 'wrist' + s
    if toward is not None:
        want = np.asarray(toward, float) / np.linalg.norm(toward)
        wr = np.asarray(out.get(w, mod.base(sk, hang=False)[w]), float)
        for step in (24.0, 12.0, 6.0, 3.0):  # the wrist's three turns searched a step at a time for the bone's way
            best = (-(axis(mod, sk, {**out, w: wr}, bone) @ want), wr)
            for i in range(3):
                for d in (-step, step):
                    trial = wr.copy()
                    trial[i] = np.clip(trial[i] + d, -80.0, 80.0)
                    score = -(axis(mod, sk, {**out, w: trial}, bone) @ want)
                    if score < best[0]:
                        best = (score, trial)
            wr = best[1]
        out[w] = wr
    for _ in range(rounds):
        miss = np.asarray(target, float) - point(mod, sk, out, anchor)
        if np.linalg.norm(miss) < 0.004:
            break
        out['hand' + s] = biped.reach(mod, sk, out, s, np.asarray(out['hand' + s], float) + miss, most=arm(mod) * 0.995, palm=0.0)
    miss = np.asarray(target, float) - point(mod, sk, out, anchor)
    gap = float(np.linalg.norm(miss))
    if lean > 0.0 and gap > within:
        go = miss * [1.0, 0.0, 1.0] * (gap - within) / gap
        go *= min(1.0, lean / max(float(np.linalg.norm(go)), 1e-6))
        out['hips'] = np.asarray(out.get('hips', (0.0, 0.0, 0.0)), float) + go
        return place(mod, sk, out, s, anchor, target, rounds=rounds)
    return out


def held(b, *more):
    """Every channel a blow keys, as the body is carried: a blow's first key and its last."""
    keys = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), clavL=(0, 0, 0), clavR=(0, 0, 0))
    for k in ('handL', 'handR', 'wristL', 'wristR', 'curlL', 'curlR', 'thumbL', 'thumbR', 'elbowL', 'elbowR', *more):
        keys[k] = b[k]
    return keys


def uncarried(mod, keys, share=1.0, hips=True):
    """A pose with its carriage (CARRY) taken back out by `share`: a body lying on its back lies flat, not hunched."""
    out = dict(keys)
    for name, v in mod.CARRY.items():
        if name == 'hips' and not hips:
            continue
        out[name] = np.asarray(out.get(name, (0.0, 0.0, 0.0)), float) - np.asarray(v, float) * share
    return out


def rested(mod, sk, base, keys, lift=0.004):
    """A lying pose's hips raised or lowered so that its lowest point rests on the ground."""
    ch = Channels({k: np.asarray(v, float) for k, v in {**base, **keys}.items()})
    low = biped.lowest(mod, sk, ch)
    out = dict(keys)
    out['hips'] = np.asarray(keys['hips'], float) + [0.0, lift - low, 0.0]
    return out


def reachable(mod, sk, slack=0.002):
    """A clip's layer (`Clip.layer`) that keeps every hand and foot it sets within its limb's length of the shoulder or the hip that
    carries it, on every frame: a target the key left past its reach (a body lifted to lie on the ground, a lunge that carries the hips
    from a planted foot) is met as near as the limb can, a heel lifted rather than a limb torn. It moves nothing the limb could reach."""
    from rig import euler, qmul
    rig = mod.rig(sk)
    length = rig.limbs.length

    def hip(ch, s):
        q, p = euler(*ch.v('root_rot')), sk.head[0].copy()
        for name in ('hips', 'thigh' + s):
            i = sk.index(name)
            p = p + qrot(q, sk.offset(i) + (ch.v('hips') if name == 'hips' else 0.0))
            if name == 'hips':
                q = qmul(q, euler(*ch.v('hips_rot')))
        return p

    def keep(at, target, most):
        to = np.asarray(target, float) - at
        d = float(np.linalg.norm(to))
        return target if d <= most else at + to * (most / d)

    def layer(f, ch):
        carried = Channels(ch)
        for name, v in mod.CARRY.items():
            carried.add(name, v)
        for s in 'LR':
            if 'hand' + s in ch and 'hang' + s not in ch:
                ch['hand' + s] = keep(rig.shoulder(sk, carried, s), ch.v('hand' + s), length['arm' + s] + length['fore' + s] - slack)
            if 'foot' + s in ch:
                ch['foot' + s] = keep(hip(carried, s), ch.v('foot' + s), length['thigh' + s] + length['shin' + s] - slack)
    return layer
