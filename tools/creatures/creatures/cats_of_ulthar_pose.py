"""
What the old general's clips are keyed with (docs/creature_models/cats_of_ulthar.md): his pose at rest, the ways he carries his ears and his tail,
a paw's step, and a paw or his mouth brought to a place within what his short legs reach. The clips themselves are cats_of_ulthar_clips.py (what he
carries), cats_of_ulthar_blows.py and cats_of_ulthar_fall.py.

Channels are jointed.py's: `handL`/`handR` the wrists over the forepaws, `footL`/`footR` the hind paws' heels under the cannons (`metaL`/`metaR`
the cannon's lean back from upright), `curlL`/`curlR` the forepaws' toes closed; the tail's own two are the module's (`tailup`, `tailto`).
"""

from __future__ import annotations

import json
import os
from math import pi, sin

import numpy as np

from biped_blow import point
from keykit import Channels
from rig import euler, qmul, qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['cats_of_ulthar']
CONTACTS = ('handL', 'handR', 'footL', 'footR')
TURNS = ('hips', 'hips_rot', 'loin', 'spine', 'chest', 'neck', 'head', 'jaw', 'earL', 'earbL', 'earR', 'earbR', 'whiskL', 'whiskR', 'htoeL', 'htoeR')

# how he carries his tail: how far each of its seven bones points above the ground, and how far to his left of straight behind (180: ahead)
ERECT = ((50, 72, 84, 88, 88, 72, 28), (0, 0, 0, 0, 10, 38, 62))  # straight up, its tip bent: how he walks
ROUND = ((-30, -8, 0, 0, 0, 0, 4), (24, 62, 100, 134, 160, 186, 214))  # laid round his feet as he sits
LOW = ((-22, -18, -8, 0, 8, 10, 6), (0, 0, 0, 0, 0, 0, 0))  # low and straight out behind, as he stalks
LASHED = ((26, 14, 4, -4, -8, -4, 10), (0, 0, 0, 0, 0, 0, 0))  # carried out behind him in anger
STREAMS = ((16, 12, 8, 4, 2, 0, 0), (0, 0, 0, 0, 0, 0, 0))  # out behind him in the air


def tail(how, up=0.0, to=0.0, curl=0.0):
    """A way he carries his tail, raised by `up`, swung to his left by `to`, and bent more to the left the nearer its tip by `curl` (degrees)."""
    a, b = (np.asarray(v, float) for v in how)
    n = np.arange(7) / 6.0
    return {'tailup': a + up, 'tailto': b + to + curl * n}


def wave(ch, phase, sway, lift=0.0, late=0.75):
    """A wave run down the tail, each bone later and further than the last: `sway` degrees to the side, `lift` up and down."""
    n = np.arange(7)
    ch.add('tailto', sway * (0.15 + 0.142 * n) * np.sin(phase - late * n))
    ch.add('tailup', lift * (0.15 + 0.142 * n) * np.sin(phase - late * n + 1.1))


def lag(c, frames):
    """The tail follows: each bone of it does what was keyed `frames` later than the one before it (laid over the clip's own keys)."""
    ends = {k: list(c.keys.get(k, [])) for k in ('tailup', 'tailto')}

    def layer(f, ch):
        for name in ends:
            if len(ends[name]) < 2:
                continue
            from keykit import _sample
            keys = sorted(ends[name], key=lambda k: k[0])
            now = _sample(keys, f, c.frames if c.loop else 0)
            go = 1.0 if c.loop else min(1.0, (c.frames - f) / 10.0)
            late = np.array([_sample(keys, (f - frames * i) if c.loop else max(0.0, f - frames * i * go), c.frames if c.loop else 0)[i] for i in range(7)])
            ch.add(name, late - now)
    c.layers.insert(0, layer)
    return c


def ears(back=0.0, flat=0.0, turn=(0.0, 0.0)):
    """Both ears: `back` lays them back, `flat` out to the sides (the two together: flattened in anger), `turn` swivels each opening out and back
    (left, right). The tips go a little further than the roots."""
    return {'earL': (-back, turn[0], -flat), 'earbL': (-0.45 * back, 0.3 * turn[0], -0.4 * flat),
            'earR': (-back, -turn[1], flat), 'earbR': (-0.45 * back, -0.3 * turn[1], 0.4 * flat)}


def whiskers(on):
    """Both sides' whiskers brought forward (bristling) by `on` degrees, or laid back along his cheeks (negative)."""
    return {'whiskL': (0.0, -on, 0.0), 'whiskR': (0.0, on, 0.0)}


FLAT = dict(ears(back=38, flat=34), **whiskers(-14))  # the ears flat, the whiskers laid back: before a blow
KEEN = dict(ears(back=-8, flat=-4), **whiskers(16))  # pricked and bristling


def rest(mod, sk):
    """Every channel his clips key, as he is carried: a clip's first key and its last."""
    b = mod.base(sk)
    out = {k: (0.0, 0.0, 0.0) for k in TURNS}
    for limb in CONTACTS:
        out[limb] = b[limb]
        out[limb + '_rot'] = (0.0, 0.0, 0.0)
    for s in 'LR':
        out['clav' + s] = (0.0, 0.0, 0.0)
        out['curl' + s] = (0.0,)
        for k in ('elbow', 'knee', 'meta'):
            out[k + s] = b[k + s]
    out['morph_bristle'] = (0.0,)
    return {**{k: np.asarray(v, float) for k, v in out.items()}, **tail(ERECT)}


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A paw through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward: (along, up, how far
    through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.2, s


def _joints(mod, sk, ch):
    rot, pos, _ = mod.limbs(sk).solve(sk, ch)
    return sk.world(rot, pos)


def _reach(mod, sk, ch, limb, wq, wp):
    """Where `limb` may be: its own place, or as near as its leg reaches (a hind leg's reach is to its hock, set back up the cannon)."""
    lim, s = mod.limbs(sk), limb[-1]
    target = np.asarray(ch.v(limb), float)
    if limb.startswith('hand'):
        clav, upper, lower, _ = lim.arms[s]
        c = sk.index(clav)
        root = wp[c] + qrot(wq[c], sk.offset(sk.index(upper)))
        most, at = (lim.length[upper] + lim.length[lower]) * 0.995, target
    else:
        chain = lim.legs[s]
        h = sk.index('hips')
        root = wp[h] + qrot(wq[h], sk.offset(sk.index(chain[0])))
        most = (lim.length[chain[0]] + lim.length[chain[1]]) * 0.995
        lean = np.radians(float(ch.v('meta' + s, (40.0,))[0]))
        at = target + lim.length[chain[2]] * np.array([0.0, np.cos(lean), -np.sin(lean)])
    gap = at - root
    d = float(np.linalg.norm(gap))
    return target if d <= most else target + (root + gap * most / d - at)


def reachable(mod, sk):
    """A clip's layer: each paw kept within its leg's reach on every frame."""
    def layer(f, ch):
        wq, wp = _joints(mod, sk, ch)
        for limb in CONTACTS:
            ch[limb] = _reach(mod, sk, ch, limb, wq, wp)
    return layer


def _channels(mod, sk, keys):
    return Channels({**mod.base(sk), **{k: np.asarray(v, float) for k, v in keys.items()}})


def held(mod, sk, keys, limb):
    """Where `limb` (a paw's channel) may be in the pose `keys` make."""
    ch = _channels(mod, sk, keys)
    return _reach(mod, sk, ch, limb, *_joints(mod, sk, ch))


def shoulder(mod, sk, keys, s):
    """Where the `s` foreleg's shoulder is in the pose `keys` make."""
    return np.asarray(_joints(mod, sk, _channels(mod, sk, keys))[1][sk.index('arm' + s)], float)


def paw(mod, sk, keys, s, target, turn=None, anchor='claw', limb='hand'):
    """`keys` with the `s` paw moved so that its claws (or `anchor`) are at `target`, turned `turn` in the model, kept within the leg's reach."""
    out = dict(keys)
    if turn is not None:
        out[limb + s + '_rot'] = np.asarray(turn, float)
    for _ in range(6):
        gap = np.asarray(target, float) - point(mod, sk, out, anchor + s)
        if np.linalg.norm(gap) < 0.003:
            break
        out[limb + s] = np.asarray(out[limb + s], float) + gap
        out[limb + s] = held(mod, sk, out, limb + s)
    return out


def bite(mod, sk, keys, target, head=0.5):
    """`keys` with the neck and the head turned so that his mouth is at `target`, or as near as they go: the neck takes the most of it."""
    out = dict(keys)
    nk, hd = (np.asarray(out.get(k, (0, 0, 0)), float).copy() for k in ('neck', 'head'))

    def miss(n):
        return float(np.linalg.norm(point(mod, sk, dict(out, neck=n, head=hd + (n - nk) * head * [1, 1, 0]), 'mouth') - target))
    now = nk.copy()
    best = miss(now)
    for size in (12.0, 6.0, 3.0, 1.5):
        better = True
        while better:
            better = False
            for i in (0, 1):
                for d in (-size, size):
                    t = now.copy()
                    t[i] = np.clip(t[i] + d, -50.0, 50.0)
                    e = miss(t)
                    if e < best - 1e-5:
                        best, now, better = e, t, True
    return dict(out, neck=now, head=hd + (now - nk) * head * [1, 1, 0])


def laid_over(mod, r, hips, turn, limbs):
    """A pose of the body turned by `turn` (pitch, yaw, roll) about its hips, set `hips` from where they rest: each limb's target {limb: (place, its
    own turn)} given as it would lie on the body standing and carried round with it, the elbows and the knees turned with it."""
    root = np.asarray(mod.J['hips'], float)
    at, q = root + np.asarray(hips, float), euler(*turn)
    out = dict(r, hips=np.asarray(hips, float), hips_rot=np.asarray(turn, float))
    for limb, (place, own) in limbs.items():
        out[limb] = at + qrot(q, np.asarray(place, float) - root)
        out[limb + '_rot'] = mod.yxz(qmul(q, euler(*own)))
    for k in ('elbowL', 'elbowR', 'kneeL', 'kneeR'):
        out[k] = qrot(q, np.asarray(r[k], float))
    return out


def ramp(t):
    """0 to 1, eased at both ends."""
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)
