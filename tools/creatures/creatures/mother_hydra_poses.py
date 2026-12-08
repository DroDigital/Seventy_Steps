"""
Mother Hydra's poses, which more than one of her clips key (docs/creature_models/mother_hydra.md), at a man's measure (mother_hydra.py
`Unit`): the carried pose with every channel a clip of hers may move named in it, down on all four ("They hopped irregularly, sometimes on
two legs and sometimes on four"), and the body turned about where it stands. Her left is +x, she faces +z.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from biped_blow import held, point

FLARE = {'L': -1.0, 'R': 1.0}  # a gill's frill stood out from the neck: its yaw's sign
SPLAY = np.array([0.08, 0.0, 0.06])  # on all four the feet a little wider and further on: the heels clear of the haunches


def rest(b):
    """Every channel her clips key, as she is carried: a clip's first key and its last."""
    out = dict(held(b, 'footL', 'footR', 'footL_rot', 'footR_rot', 'kneeL', 'kneeR'), root_rot=(0, 0, 0), toeL=(0.0,), toeR=(0.0,),
               gillL=(0, 0, 0), gillR=(0, 0, 0), throat=(0, 0, 0))
    return {k: np.asarray(v, float) for k, v in out.items()}


def gills(keys, flare, throat=0.0):
    """`keys` with the frills stood out by `flare` degrees and the throat's pouch filled by `throat`."""
    return dict(keys, gillL=(0.0, FLARE['L'] * flare, 0.0), gillR=(0.0, FLARE['R'] * flare, 0.0), throat=(throat, 0.0, 0.0))


def four(b, low=0.0, head=0.0, wide=0.0):
    """Down on all four as a frog sits: the haunches back and low between the splayed knees, the long arms propped straight before the
    feet, the palms flat and wide apart (each webbed paw is as long as a man is tall), and the head low before her (where the game opens
    it: systems/hurt.ts, a stooped colossus's head zone).
    `low`: the haunches lower still by that much; `head`: the head lifted by that many degrees; `wide`: the hands further apart."""
    k = rest(b)
    k.update(hips=(0.0, -0.32 - low, -0.24), hips_rot=(32.0, 0.0, 0.0), spine=(10.0, 0.0, 0.0), chest=(10.0, 0.0, 0.0),
             neck=(-26.0 - head * 0.4, 0.0, 0.0), head=(-26.0 - head * 0.6, 0.0, 0.0),
             kneeL=(1.0, 0.0, 0.45), kneeR=(-1.0, 0.0, 0.45), footL=k['footL'] + SPLAY, footR=k['footR'] + SPLAY * [-1.0, 1.0, 1.0],
             handL=(0.5 + wide, 0.095, 0.5), handR=(-0.5 - wide, 0.095, 0.5), elbowL=(0.4, 0.0, -1.0), elbowR=(-0.4, 0.0, -1.0),
             wristL=(-18.0, 0.0, 0.0), wristR=(-18.0, 0.0, 0.0), curlL=(4.0,), curlR=(4.0,), thumbL=(4.0,), thumbR=(4.0,))
    return {n: np.asarray(v, float) for n, v in k.items()}


def spun(v, yaw):
    a = radians(yaw)
    v = np.asarray(v, float)
    return np.array([v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a)])


def yawed(f, ch):
    """A clip's layer: its hands and elbows, keyed in the trunk's own turn, carried round by `root_rot` (so an arm goes with the body
    between two keys a wide turn apart, not through it)."""
    a = float(ch.v('root_rot')[1])
    if a:
        for n in ('handL', 'handR', 'elbowL', 'elbowR'):
            ch[n] = spun(ch.v(n), a)


def way(a, b, t=0.5, hands=(0.62, 0.52, 0.44)):
    """Between standing and all four (either way): every channel `t` of the way from `a` to `b`, but the paws out before her and
    wide of the knees, so that they come round the legs and not through them."""
    out = {}
    for n in set(a) | set(b):
        va, vb = np.asarray(a.get(n, b.get(n)), float), np.asarray(b.get(n, a.get(n)), float)
        out[n] = va + (vb - va) * t
    out['handL'], out['handR'] = np.array(hands, float), np.array(hands, float) * [-1.0, 1.0, 1.0]
    out['elbowL'], out['elbowR'] = np.array([1.0, 0.2, -0.4]), np.array([-1.0, 0.2, -0.4])
    return out


def turned(keys, yaw, sink=0.0):
    """`keys` with the whole body turned `yaw` degrees to its left about where it stands (its feet and the way its knees point turned
    with it; its hands by `yawed`), and lowered `sink` (a body going under: its feet and hands go down with it)."""
    a = radians(yaw)

    def spin(v):
        v = np.asarray(v, float)
        return np.array([v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a)])
    out = dict(keys)
    for n in ('footL', 'footR', 'kneeL', 'kneeR'):  # (her hands and elbows are keyed in the trunk's own turn: `yawed`)
        out[n] = spin(keys[n])
    for n in ('handL', 'handR', 'footL', 'footR'):
        out[n] = out[n] - [0.0, sink, 0.0]
    for n in ('footL_rot', 'footR_rot'):
        out[n] = np.asarray(keys[n], float) + [0.0, yaw, 0.0]
    out['root_rot'] = np.asarray(keys.get('root_rot', (0.0, 0.0, 0.0)), float) + [0.0, yaw, 0.0]
    out['hips'] = np.asarray(keys['hips'], float) - [0.0, sink, 0.0]
    return out


def raised(keys, up, ahead=0.0):
    """`keys` with the whole body `up` off the ground (a leap: its feet and its hands with it) and `ahead`."""
    out = dict(keys)
    for n in ('hips', 'handL', 'handR', 'footL', 'footR'):
        out[n] = np.asarray(keys[n], float) + [0.0, up, ahead]
    return out


def carried_to(mod, sk, keys, anchor, target):
    """`keys` with the hips moved so that `anchor` is on `target` (the body carried whole from its planted feet: its hands with it)."""
    miss = np.asarray(target, float) - point(mod, sk, keys, anchor)
    out = dict(keys)
    for n in ('hips', 'handL', 'handR'):
        out[n] = np.asarray(keys[n], float) + miss
    return out
