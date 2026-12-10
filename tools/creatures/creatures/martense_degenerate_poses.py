"""
The Martense degenerate's poses, which more than one of its clips key (docs/creature_models/martense_degenerate.md): the carried pose with
every channel a clip may move named in it, down on all four as it scurries ("a daemon, rat-like scurrying"; "a heavy arm or fore leg"),
the fangs bared, and the body turned about where it stands. Its left is +x, it faces +z.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from biped_blow import held, point


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR'), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,))
    return {k: np.asarray(v, float) for k, v in out.items()}


def bared(keys, jaw, snout=0.0):
    """`keys` with the jaw dropped `jaw` degrees from the yellow fangs and the snout thrust `snout` degrees forward of the neck."""
    out = dict(keys, jaw=(jaw, 0.0, 0.0))
    h = np.asarray(keys.get('head', (0.0, 0.0, 0.0)), float)
    out['head'] = h + [snout, 0.0, 0.0]
    return out


def four(b, low=0.0, head=0.0, wide=0.0):
    """Down on all four as a rat goes: the trunk pitched forward over the forelimbs, the heavy arms planted under the shoulders on their
    knuckles and talons, the bowed hind legs gathered under the haunches, the head held up to look ahead.
    `low`: the trunk lower still by that much; `head`: the head lifted by that many degrees; `wide`: the hands further apart."""
    k = rest(b)
    k.update(hips=(0.0, -0.16 - low, -0.04), hips_rot=(22.0, 0.0, 0.0), spine=(6.0, 0.0, 0.0), chest=(4.0, 0.0, 0.0),
             neck=(-26.0 - head * 0.4, 0.0, 0.0), head=(-24.0 - head * 0.6, 0.0, 0.0),
             kneeL=(0.8, 0.0, 0.7), kneeR=(-0.8, 0.0, 0.7),
             handL=(0.38 + wide, 0.14 - low * 0.5, 0.58), handR=(-0.38 - wide, 0.14 - low * 0.5, 0.58), elbowL=(1.0, 0.2, -0.5),
             elbowR=(-1.0, 0.2, -0.5), wristL=(6.0, 0.0, 0.0), wristR=(6.0, 0.0, 0.0), curlL=(40.0,), curlR=(40.0,),
             thumbL=(10.0,), thumbR=(10.0,))
    return {n: np.asarray(v, float) for n, v in k.items()}


def spun(v, yaw):
    a = radians(yaw)
    v = np.asarray(v, float)
    return np.array([v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a)])


def yawed(f, ch):
    """A clip's layer: its hands and elbows, keyed in the trunk's own turn, carried round by `root_rot`."""
    a = float(ch.v('root_rot')[1])
    if a:
        for n in ('handL', 'handR', 'elbowL', 'elbowR'):
            ch[n] = spun(ch.v(n), a)


def way(a, b, t=0.5, hands=(0.36, 0.42, 0.4)):
    """Between standing and all four (either way): every channel `t` of the way from `a` to `b`, but the paws out before it and wide
    of the knees, so that they come round the legs and not through them."""
    out = {}
    for n in set(a) | set(b):
        va, vb = np.asarray(a.get(n, b.get(n)), float), np.asarray(b.get(n, a.get(n)), float)
        out[n] = va + (vb - va) * t
    out['handL'], out['handR'] = np.array(hands, float), np.array(hands, float) * [-1.0, 1.0, 1.0]
    out['elbowL'], out['elbowR'] = np.array([1.0, 0.2, -0.4]), np.array([-1.0, 0.2, -0.4])
    return out


def turned(keys, yaw, sink=0.0):
    """`keys` with the whole body turned `yaw` degrees to its left about where it stands (its feet and the way its knees point turned
    with it; its hands by `yawed`), and lowered `sink` (its feet and hands go down with it)."""
    out = dict(keys)
    for n in ('footL', 'footR', 'kneeL', 'kneeR'):
        out[n] = spun(keys[n], yaw)
    for n in ('handL', 'handR', 'footL', 'footR'):
        out[n] = out[n] - [0.0, sink, 0.0]
    for n in ('footL_rot', 'footR_rot'):
        out[n] = np.asarray(keys[n], float) + [0.0, yaw, 0.0]
    out['root_rot'] = np.asarray(keys.get('root_rot', (0.0, 0.0, 0.0)), float) + [0.0, yaw, 0.0]
    out['hips'] = np.asarray(keys['hips'], float) - [0.0, sink, 0.0]
    return out


def raised(keys, up, ahead=0.0):
    """`keys` with the whole body `up` off the ground (a spring: its feet and its hands with it) and `ahead`."""
    out = dict(keys)
    for n in ('hips', 'handL', 'handR', 'footL', 'footR'):
        out[n] = np.asarray(keys[n], float) + [0.0, up, ahead]
    return out


def carried_to(mod, sk, keys, anchor, target, hands=True):
    """`keys` with the hips moved so that `anchor` is on `target` (the body carried whole from its planted feet; its hands with it,
    unless `hands` is False and they keep where they are)."""
    miss = np.asarray(target, float) - point(mod, sk, keys, anchor)
    out = dict(keys)
    for n in ('hips', 'handL', 'handR') if hands else ('hips',):
        out[n] = np.asarray(keys[n], float) + miss
    return out
