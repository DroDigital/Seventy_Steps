"""
The cat from Saturn's carried clips (docs/creature_models/cat_from_saturn.md). The tale gives only "very large and peculiar cats from
Saturn" in league with the moon-beasts; the sheet asks for a cat that moves as a cat: the tail alive in every clip, the shoulder blades
rolling over the planted forelegs, the head leading and held level in the run. It stands square and watches: the head turned in slow
looks and held, the ears swivelling each on its own, the breath uneven, the weight shifting from paw to paw, the tail's lower half
swaying and its tip flicking. It walks in a cat's lateral walk (each hind paw, then the fore on its side), low and sinuous, the head
level; it runs in a gallop, the back folding and throwing, the neck taking up the back's pitch so that the head goes level ahead.
Its blows are cat_from_saturn_blows.py, its stagger and fall cat_from_saturn_fall.py. All of the staging is invented to fit.

Channels are jointed.py's: `handL`/`handR` the wrists over the forepaws, `footL`/`footR` the hind paws' heels under the long cannons
(`metaL`/`metaR` the cannon's lean back from upright); the jaw, the ears and the seven bones of the tail are keyed by name. The tail
hangs from the rump down the left haunch as it was made: a pitch of its root lifts it back off the haunch, a roll of each bone swings
it to the side (each bone's own down, so the swing holds whatever the lift).
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from biped_blow import point
from keykit import Channels, Clip
from motion import wander
from rig import qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['cat_from_saturn']
CONTACTS = ('handL', 'handR', 'footL', 'footR')
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'jaw', 'earL', 'earR')
TAIL = tuple(f'tail{i}' for i in range(1, 8))


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A paw through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward: (along,
    up, how far through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.2, s


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = {k: (0.0, 0.0, 0.0) for k in TRUNK + TAIL}
    for limb in CONTACTS:
        out[limb] = b[limb]
        out[limb + '_rot'] = (0.0, 0.0, 0.0)
    for s in 'LR':
        out['clav' + s] = (0.0, 0.0, 0.0)
        out['elbow' + s] = b['elbow' + s]
        out['knee' + s] = b['knee' + s]
        out['meta' + s] = b['meta' + s]
    return {k: np.asarray(v, float) for k, v in out.items()}


def ears(back=0.0, flat=0.0, turn=(0.0, 0.0)):
    """Both ears: `back` lays them back, `flat` out to the sides (the two together: flattened in anger), `turn` swivels each opening
    out and back (left, right)."""
    return {'earL': (-back, turn[0], -flat), 'earR': (-back, -turn[1], flat)}


def tail(ch, phase, sway, lift=0.0, curl=0.0, tip=0.0):
    """The tail's own life: `lift` raises it from the root, back off the haunch; `curl` bends the rest of it up along its length; a wave
    runs down it from the root, `sway` degrees, each bone later and further than the last; `tip` flicks the last two to the side."""
    for i, name in enumerate(TAIL):
        up = lift if i == 0 else curl * (0.3 + 0.12 * i)
        side = sway * (0.25 + 0.14 * i) * sin(phase - 0.7 * i) + (tip if i >= 5 else 0.0)
        ch.add(name, (up, 0.0, side))


def _joints(mod, sk, ch):
    rot, pos, _ = mod.limbs(sk).solve(sk, ch)
    return sk.world(rot, pos)


def _reach(mod, sk, ch, limb, wq, wp):
    """Where `limb` may be: its own place, or as near as its leg reaches (the hind leg's reach is to its hock, set back up the cannon
    from the heel as the cannon leans)."""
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
        at = target + lim.length[chain[2]] * np.array([0.0, np.cos(lean), -np.sin(lean)])
    gap = at - root
    d = float(np.linalg.norm(gap))
    if d <= most:
        return target
    return target + (root + gap * most / d - at)


def reachable(mod, sk):
    """A clip's layer: each paw kept within its leg's reach on every frame (a pose that asks more is met as near as the leg goes)."""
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
    wq, wp = _joints(mod, sk, _channels(mod, sk, keys))
    return np.asarray(wp[sk.index('arm' + s)], float)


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


def bite(mod, sk, keys, target, head=0.4):
    """`keys` with the neck and the head turned so that its mouth is at `target` (as near as they go): the neck takes the most of it,
    the head `head` of what the neck does."""
    out = dict(keys)
    nk = np.asarray(out.get('neck', (0, 0, 0)), float).copy()
    hd = np.asarray(out.get('head', (0, 0, 0)), float).copy()

    def miss(n):
        trial = dict(out, neck=n, head=hd + n * head * [1, 1, 0])
        return float(np.linalg.norm(point(mod, sk, trial, 'mouth') - target))
    best = miss(nk)
    for size in (16.0, 8.0, 4.0, 2.0, 1.0):
        better = True
        while better:
            better = False
            for i in (0, 1):
                for d in (-size, size):
                    t = nk.copy()
                    t[i] = np.clip(t[i] + d, -70.0, 70.0)
                    e = miss(t)
                    if e < best - 1e-5:
                        best, nk, better = e, t, True
    out['neck'] = nk
    out['head'] = hd + nk * head * [1, 1, 0]
    return out


LOOKS = [  # where it looks as it stands: (frame, neck, head, ears' swivel), each eased to and held
    (0, (0, 0, 0), (0, 0, 0), (0, 0)),
    (26, (2, 14, 0), (2, 10, 3), (-10, 18)),
    (64, (3, 16, 0), (1, 12, 2), (-6, 22)),  # to its left, held
    (92, (-3, -2, 0), (-4, -2, -6), (8, 6)),  # back, the head a little tilted
    (124, (6, -18, 0), (4, -14, -2), (24, -8)),
    (160, (7, -20, 0), (6, -15, -2), (20, -4)),  # down to its right, held
    (186, (0, -4, 0), (-2, -2, 8), (0, 0)),
    (214, (-2, 4, 0), (-2, 2, 2), (4, 4)),
    (240, (0, 0, 0), (0, 0, 0), (0, 0)),
]


def idle(sk, mod):
    """It stands square and watches: slow looks to either side, each held, the neck leading the head; the ears swivel each on its own
    and the left flicks once; the breath uneven, the weight shifting from paw to paw; the tail's lower half sways and its tip flicks."""
    n = 240
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    for f, nk, hd, (el, er) in LOOKS:
        c.key(f, ease='smooth', neck=nk, **ears(turn=(el, er)))
        c.key(min(n, f + 5) if f else 0, ease='smooth', head=hd)  # (the head a few frames after the neck)

    def life(f, ch):
        u = f / n
        a = tau * u
        breath = wander(u, 5, seed=0.4)
        ch.add('hips', (0.006 * sin(a), 0.002 * breath, 0.0))
        ch.add('hips_rot', (0.0, 0.8 * sin(a + 0.4), 1.2 * sin(a)))
        ch.add('spine', (-0.9 * breath, 0.0, -0.6 * sin(a)))
        ch.add('chest', (-0.7 * breath, -0.8 * sin(a + 0.4), -0.8 * sin(a)))
        ch.add('jaw', (0.4 + 0.4 * breath, 0.0, 0.0))
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add('clav' + s, (1.2 * m * sin(a), 0.0, 0.0))  # the blades rise and settle as the weight shifts
        flick = sum(sin(pi * (u - s) / 0.05) for s in (0.33, 0.79) if s < u < s + 0.05)
        twitch = sin(pi * (u - 0.55) / 0.03) if 0.55 < u < 0.58 else 0.0
        ch.add('earL', (0.0, 26.0 * twitch, -8.0 * twitch))
        tail(ch, tau * u * 2.0, 7.0, lift=10.0 + 3.0 * sin(a), curl=6.0, tip=18.0 * flick)
    c.layer(life)
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, life, fold=(55.0, 45.0), wide=0.0, blades=16.0, splay=0.35):
    """Four paws through a cycle: `phases` when each lands, `lifts` how high the fore and hind swing; `life` the trunk's and the tail's.
    The shoulder blade swings with its paw (a cat's reach is its scapula's) and the paw folds under as it is carried; the stifles
    turned out by `splay`, so the hind leg comes forward beside the belly and not into it."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        duties = duty if isinstance(duty, tuple) else (duty, duty)  # (the fore's and the hind's: a hind paw down for less of the cycle swings less far)
        halves = [stride * d / 2 for d in duties]
        half = halves[0]

        def limbs(f, ch):
            u = (f / frames) % 1.0
            for s in 'LR':
                dz, dy, sw = step(u - phases['hand' + s], duties[0], halves[0], lifts[0])
                ch['hand' + s] = np.asarray(b['hand' + s], float) + [0.0, dy, dz]
                ch['hand' + s + '_rot'] = (fold[0] * sin(pi * sw) ** 1.3, 0.0, 0.0)
                ch['clav' + s] = (-blades * dz / max(half, 1e-6), 0.0, 0.0)
                dz, dy, sw = step(u - phases['foot' + s], duties[1], halves[1], lifts[1])
                ch['foot' + s] = np.asarray(b['foot' + s], float) + [wide * (1.0 if s == 'L' else -1.0), dy, dz]
                ch['foot' + s + '_rot'] = (fold[1] * sin(pi * sw) ** 1.3, 0.0, 0.0)
                ch['knee' + s] = np.asarray(b['knee' + s], float) + [splay * (1.0 if s == 'L' else -1.0), 0.0, 0.0]
            life(u, ch)
        c.layer(limbs)
        c.layer(reachable(mod, sk))
        marks = {}
        for limb in CONTACTS:
            start = phases[limb] * frames
            a, e = int(np.ceil(start)) + 1, int(np.floor(start + duties[limb.startswith('foot')] * frames)) - 1
            if e > a:
                c.plant(limb, a, e)
            marks[limb] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


def _walk_life(u, ch):
    """The prowl: the body low and sinuous, the haunches and the shoulders swinging against each other, the head held level and low
    ahead and nodding a little with each forepaw; the ears forward; the tail carried low off the haunch, its tip curled up and swaying."""
    a = tau * u
    ch.add('hips', (0.006 * sin(a), -0.02 + 0.006 * cos(2 * a + 0.5), 0.0))
    ch.add('hips_rot', (0.0, 3.0 * sin(a), 2.5 * sin(a + 0.4)))
    ch.add('spine', (0.0, -2.0 * sin(a), -1.0 * sin(a + 0.4)))
    ch.add('chest', (0.8 * cos(2 * a), -3.0 * sin(a + 0.3), -2.5 * sin(a + 0.8)))  # the shoulders roll over the planted foreleg
    ch.add('neck', (4.0 - 1.5 * cos(2 * a + 0.6), 2.5 * sin(a + 0.6), 1.5 * sin(a + 0.8)))
    ch.add('head', (-2.0 + 1.5 * cos(2 * a + 1.0), 1.5 * sin(a + 0.9), 1.0 * sin(a + 1.1)))  # held level against the roll
    for k, v in ears(back=-6.0).items():
        ch.add(k, v)
    tail(ch, a + 0.8, 9.0, lift=34.0 + 3.0 * cos(2 * a), curl=16.0)


def _run_life(u, ch):
    """The gallop: the back folds as the hind paws come up past the fore, then throws the body out long; the neck takes up the back's
    pitch so the head goes level and ahead; the ears half laid back; the tail streams out behind, rising and falling with the back."""
    a = tau * u
    fold = cos(a - tau * 0.95)  # (+1 gathered, the hind paws reaching under the chest; -1 stretched, the forepaws reaching to land)
    ch.add('hips', (0.0, -0.045 + 0.02 * sin(a + 0.9), 0.0))
    ch.add('hips_rot', (-6.0 * fold, 0.0, 0.0))
    ch.add('spine', (8.0 * fold, 0.0, 0.0))
    ch.add('chest', (6.0 * fold, 0.0, 0.0))
    ch.add('neck', (-6.0 * fold + 2.0, 0.0, 0.0))  # (the back's pitch taken up: the head level)
    ch.add('head', (-0.5 * fold - 2.0, 0.0, 0.0))
    ch.add('jaw', (3.0, 0.0, 0.0))
    for k, v in ears(back=24.0, flat=8.0).items():
        ch.add(k, v)
    tail(ch, a, 5.0, lift=62.0 - 10.0 * fold, curl=8.0 + 6.0 * fold)


walk = gait('walk', 40, 0.62, 0.62, {'footL': 0.0, 'handL': 0.22, 'footR': 0.5, 'handR': 0.72}, (0.06, 0.07), _walk_life, wide=0.025)
run = gait('run', 18, 1.5, (0.3, 0.22), {'footL': 0.0, 'footR': 0.08, 'handL': 0.42, 'handR': 0.5}, (0.13, 0.11), _run_life,
           fold=(75.0, 60.0), wide=0.06, blades=22.0)


def turn(sk, mod):
    """Round on the spot to its left, the diagonal pairs stepping in turn and the head looking ahead of the body where it goes, the
    tail swung wide behind: a cycle turns it 0.7 rad; the game runs it backward for a turn to the right."""
    frames, stride, duty = 36, 0.7, 0.62
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=stride, base=b)
    half = stride * duty / 2
    phases = {'handL': 0.0, 'footR': 0.06, 'handR': 0.5, 'footL': 0.56}

    def limbs(f, ch):
        u = f / frames
        for s in 'LR':
            for limb, lift in (('hand', 0.06), ('foot', 0.06)):
                ang, dy, sw = step(u - phases[limb + s], duty, half, lift)
                p = np.asarray(b[limb + s], float) * [1.7 if limb == 'hand' else 1.4, 1.0, 1.0]  # (planted wider as it turns: a forepaw swung round does not cross the other's ground)
                ch[limb + s] = np.array([p[0] * np.cos(ang) + p[2] * np.sin(ang), p[1] + dy, -p[0] * np.sin(ang) + p[2] * np.cos(ang)])
                ch[limb + s + '_rot'] = (40.0 * sin(pi * sw), np.degrees(ang), 0.0)
            ch['knee' + s] = np.asarray(b['knee' + s], float) + [0.35 * (1.0 if s == 'L' else -1.0), 0.0, 0.0]
        a = tau * u
        ch.add('hips', (0.0, -0.015, 0.0))
        ch.add('chest', (0.0, 3.0, 2.0 * sin(a)))
        ch.add('neck', (3.0, 12.0, 0.0))
        ch.add('head', (-1.0, 9.0, 3.0))  # it looks where it turns
        tail(ch, a, 8.0, lift=26.0, curl=10.0)
        ch.add('tail2', (0.0, 0.0, -10.0))  # swung out wide behind
    c.layer(limbs)
    c.layer(reachable(mod, sk))
    marks = {limb: int(round(phases[limb] * frames)) % frames for limb in CONTACTS}
    c.mark(**marks)
    return c


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak`, an overshoot back, and settled, the paws
    where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        r = rest(mod.base(sk))
        nil = {k: r[k] for k in at_peak}
        c.key(0, **nil)
        c.key(peak, ease='out', **at_peak)
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: r[k] + (np.asarray(v, float) - r[k]) * -0.2 for k, v in at_peak.items()})
        c.key(frames, ease='smooth', **nil)
        for limb in CONTACTS:
            c.plant(limb, 0, frames)
        return c.layer(reachable(mod, sk))
    return make


hurt_front = _flinch('hurt_front', 20, 4, hips=(0.0, -0.01, -0.025), hips_rot=(-3, 0, 0), chest=(-4, 0, 0), neck=(-10, 0, 0), head=(-10, 0, 3),
                     jaw=(22, 0, 0), **ears(back=30, flat=20), tail1=(26, 0, 0), tail3=(10, 0, 8))
hurt_back = _flinch('hurt_back', 20, 4, hips=(0.0, -0.01, 0.03), hips_rot=(5, 0, 0), spine=(-5, 0, 0), neck=(-8, 0, 0), head=(-6, 0, 0),
                    jaw=(14, 0, 0), **ears(back=24, flat=10), tail1=(40, 0, 0), tail2=(14, 0, 0))
hurt_left = _flinch('hurt_left', 20, 4, hips=(-0.02, 0.0, 0.0), hips_rot=(0, -5, -4), chest=(0, -7, -5), neck=(0, -14, 0), head=(-6, -14, -8),
                    jaw=(18, 0, 0), **ears(back=20, flat=14, turn=(20, 0)), tail1=(18, 0, -10), tail3=(0, 0, -14))
hurt_right = _flinch('hurt_right', 20, 4, hips=(0.02, 0.0, 0.0), hips_rot=(0, 5, 4), chest=(0, 7, 5), neck=(0, 14, 0), head=(-6, 14, 8),
                     jaw=(18, 0, 0), **ears(back=20, flat=14, turn=(0, 20)), tail1=(18, 0, 10), tail3=(0, 0, 14))


def clips(sk, mod):
    import cat_from_saturn_blows as blows
    import cat_from_saturn_fall as fall
    carried = [make(sk, mod) for make in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [make(sk, mod).layer(reachable(mod, sk)) for make in (*fall.made(), *blows.made())]
