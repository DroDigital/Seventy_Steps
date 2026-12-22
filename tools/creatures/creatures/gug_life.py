"""
What every clip of the gug shares (docs/creature_models/gug.md): the pose it is carried in, key by key; what never rests in it (the face
that is its speech, the four paws, the breath, the arms that hang and trail behind the trunk); and the standing of a pair of paws on
their knuckles. The tale: gugs "have no voice, but talk by means of facial expression", and the sentry's head "wobbled into view": the
head wobbles on its neck, the eyes turn apart, the brows climb and the halves of the upright mouth work against each other, always.
"""

from __future__ import annotations

import json
import os

import numpy as np

import gug_solve
from keykit import Channels, _sample
from motion import wander
from rig import qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['gug']
MOVES = GAME['moves']
SIDES = (('L', 1.0), ('R', -1.0))
PAWS = ('LA', 'LB', 'RA', 'RB')
TRUNK = ('hips', 'hips_rot', 'spine', 'chest')
FIST = 84.0  # the fingers closed to stand on, degrees
NONE = (0.0, 0.0, 0.0)


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def bump(t, at, wide):
    """1 at `at`, none past `wide` from it, rounded."""
    return smooth(1.0 - abs(t - at) / wide)


def round_bump(u, at, wide):
    """`bump` round a loop."""
    return bump((u - at + 0.5) % 1.0 - 0.5, 0.0, wide)


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def hops(u, values, quick=0.18):
    """Through `values` round a loop, each held and the next gone to quickly, as an eye looks."""
    n = len(values)
    t = (u % 1.0) * n
    i = int(t)
    k = smooth((t - i - (1.0 - quick)) / quick)
    return np.asarray(values[i], float) * (1.0 - k) + np.asarray(values[(i + 1) % n], float) * k


def rest(b):
    """Every channel its clips key, as it is carried: a one-shot's first key and its last."""
    out = {k: NONE for k in ('neck', 'head', 'belly', 'stone', 'stone_off')}
    out.update({k: b[k] for k in (*TRUNK, 'face', 'jawL', 'jawR')})
    for S, _ in SIDES:
        out.update({k + S: b[k + S] for k in ('hand', 'hang', 'hung', 'stand', 'fing', 'down', 'elbow', 'palm', 'wrist', 'curl', 'thumb', 'splay', 'foot', 'knee')})
        out.update({k + S: NONE for k in ('eye', 'brow', 'scap', 'toes')})
        out.update({k + S: (0.0,) for k in ('clasp', 'set', 'fan', 'eye_out', 'brow_up')})
        out['foot' + S + '_rot'] = NONE
        out['scale_eye' + S] = (1.0,)
    out.update({'curl' + p: (0.0,) for p in PAWS})
    out['stone_held'], out['morph_stone'], out['scale_belly'] = (0.0,), b['morph_stone'], (1.0,)
    return {k: np.asarray(v, float) for k, v in out.items()}


LOOKS = {  # where each eye turns, one look after another: (up or down, out or in), degrees; the two seldom agree
    'L': ((0, 0), (-6, 24), (5, 26), (2, -6), (0, 2), (-9, 12), (8, 20), (0, -8)),
    'R': ((0, -4), (3, 8), (-8, 25), (-4, 24), (6, 4), (0, 0), (-3, 22), (9, 14)),
}


def speech(ch, u, amp=1.0, seed=0.0, eyes=1.0, mouth=1.0):
    """The face speaking without a sound, at `u` of a loop: the eyes turned apart, the brows climbing one after the other, the halves of the
    mouth ground up and down against each other and parted now at the crown, now at the chin, the head wobbling over it all."""
    for S, s in SIDES:
        off = 0.0 if s > 0 else 0.31
        up, out = hops(u + 0.05 * off, LOOKS[S])
        ch.add('eye' + S, amp * eyes * np.array([up, s * out, 0.0]))
        lift = 0.5 + 0.5 * wander(u + 0.13 * off, 5, seed + 7 * off)
        ch.add('brow_up' + S, (amp * 0.045 * lift,))
        ch.add('brow' + S, amp * np.array([4.0 - 9.0 * lift, 0.0, s * 5.0 * (lift - 0.5)]))
    work, grind = wander(u, 4, seed), wander(u + 0.09, 3, seed + 1.3)
    gape = max(0.0, wander(u, 3, seed + 2.2)) ** 1.5
    for S, s in SIDES:
        ch.add('jaw' + S, amp * mouth * np.array([s * 2.6 * grind, s * (5.0 * gape + 1.2 + 1.2 * work), -s * 2.8 * work]))
    ch.add('head', amp * np.array([1.6 * wander(u, 3, seed + 0.4), 2.5 * wander(u, 2, seed + 1.9), 5.5 * wander(u, 3, seed + 2.6)]))
    ch.add('neck', amp * np.array([0.8 * wander(u - 0.03, 3, seed + 0.4), 1.5 * wander(u - 0.03, 2, seed + 1.9), 2.5 * wander(u - 0.04, 3, seed + 2.6)]))


def paws(ch, u, amp=1.0, seed=0.0, only='LR'):
    """The four paws never quite still: each wrist and each finger its own slow beat, the two of a pair out of step."""
    for k, paw in enumerate(PAWS):
        if paw[0] not in only:
            continue
        a = seed + 1.7 * k
        ch.add('wrist' + paw, amp * np.array([5.0 * wander(u, 3, a), 3.0 * wander(u, 2, a + 0.8)]))
        ch.add('dig' + paw, amp * np.array([5.0 * wander(u, 3, a + 0.3), *[7.0 * wander(u - 0.02 * j, 4, a + 1.0) for j in range(3)]]))


def breath(ch, u, beats, amp=1.0, seed=0.0):
    """A slow breath: the chest and the belly filling, the blades lifted by it, the whole body a little up and down on it."""
    br = wander(u, beats, seed, uneven=0.15)
    late = wander(u - 0.035, beats, seed, uneven=0.15)
    ch.add('hips', (0.0, 0.010 * amp * br, 0.0))
    ch.add('spine', (-0.8 * amp * br, 0.0, 0.0))
    ch.add('chest', (-1.7 * amp * br, 0.0, 0.0))
    ch.add('belly', (-2.2 * amp * late, 0.0, 0.0))
    ch['scale_belly'] = ch.v('scale_belly', (1.0,)) + 0.022 * amp * late
    for S, s in SIDES:
        ch.add('scap' + S, (0.0, 0.0, s * 1.8 * amp * br))


def envelope(f, n, edge=9):
    """None on a one-shot's first frame and its last, where it meets the carried pose; whole `edge` frames in."""
    return smooth(f / edge) * smooth((n - f) / edge)


def alive(n, amp=1.0, rate=1.0, seed=0.0, face=1.0, only='LR'):
    """A one-shot's layer of what never rests, let in and out at its ends."""
    def layer(f, ch):
        e = envelope(f, n)
        u = rate * f / 300.0
        speech(ch, u, 0.8 * face * e, seed)
        paws(ch, u, amp * e, seed, only)
        breath(ch, u, 5, 0.8 * amp * e, seed)
    return layer


def trailing(mod, sk, c, lag=6, share=0.55, most=0.45):
    """A one-shot's layer: a pair that hangs comes behind its shoulder, by `share` of what the trunk moved it in the last `lag` frames."""
    def carried(f):
        ch = Channels({k: np.asarray(v, float) for k, v in c.base.items()})
        for name in TRUNK:
            if name in c.keys:
                ch[name] = _sample(sorted(c.keys[name], key=lambda k: k[0]), min(max(f, 0.0), c.frames), 0)
        return gug_solve.shoulders(sk, ch)
    kept = {}

    def at(f):
        if f not in kept:
            kept[f] = carried(f)
        return kept[f]

    def layer(f, ch):
        now, was = at(float(f)), at(float(f - lag))
        keep = min(1.0, max(0.0, (c.frames - f) / lag))
        for S, _ in SIDES:
            back = share * keep * (was[S] - now[S]) * [1.0, 0.35, 1.0]
            size = float(np.linalg.norm(back))
            ch.add('hang' + S, back * min(1.0, most / max(size, 1e-6)))
    return layer


def _level(shoulder, hand, long, short, out=0.0):
    """Which way the fork points for the pair above its fork to stand upright: the fork straight above and behind the paws (its x theirs)."""
    d = hand - shoulder
    far = min(float(np.linalg.norm(d)), 0.999 * (long + short))
    u = d / np.linalg.norm(d)
    along = (long * long - short * short + far * far) / (2 * far)
    r = float(np.sqrt(max(long * long - along * along, 1e-6)))
    side = np.array([1.0, 0.0, 0.0]) - u * u[0]
    k = float(np.linalg.norm(side))
    side = side / k
    c = float(np.clip((hand[0] + out - shoulder[0] - u[0] * along) / r / k, -1.0, 1.0))
    back = np.cross(u, side)
    if back[2] > 0:
        back = -back
    return c * side + np.sqrt(max(0.0, 1.0 - c * c)) * back


def knuckled(mod, sk, ch, S, spot, rounds=4):
    """`ch` with the pair `S` brought to `spot` on the ground by the middle joints of its closed fingers, both paws side by side."""
    a = gug_solve.ARMS[S]
    ch['hung' + S], ch['set' + S] = np.zeros(1), np.ones(1)
    ch['palm' + S] = np.array([0.0, 0.0, -1.0])  # (the two side by side, neither ahead of the other)
    ch['hand' + S] = np.asarray(spot, float) + [0.0, 0.72, -0.10]
    chest = gug_solve.trunk(sk, ch)
    for _ in range(rounds):
        shoulder, hand, _ = gug_solve.reaching(sk, ch, S, chest)
        ch['elbow' + S] = _level(shoulder, hand, a.long, a.short, 0.006 if S == 'L' else -0.006)
        rot, pos, _ = mod.solve(sk, ch)
        wq, wp = sk.world(rot, pos)
        mid = np.zeros(3)
        for w in 'AB':
            bone, at = mod.ANCHORS['fist' + S + w]
            b = sk.index(bone)
            mid += 0.5 * (wp[b] + qrot(wq[b], np.asarray(at) - sk.head[b]))
        ch['hand' + S] = ch['hand' + S] + (np.asarray(spot, float) - mid)
    return ch


def standing(mod, sk):
    """A one-shot's layer: a pair whose `stand<S>` (x, z, how far) is up stands on its knuckles there."""
    def layer(f, ch):
        for S, _ in SIDES:
            x, z, k = ch.v('stand' + S)
            k = min(1.0, max(0.0, float(k)))
            if k < 1e-4:
                continue
            _, free, _ = gug_solve.reaching(sk, ch, S)
            on = knuckled(mod, sk, Channels({n: np.array(v, float) for n, v in ch.items()}), S, (x, 0.0, z))
            ch['hand' + S] = free * (1.0 - k) + on['hand' + S] * k
            ch['elbow' + S] = ch['elbow' + S] * (1.0 - k) + on['elbow' + S] * k
            ch['palm' + S] = ch['palm' + S] * (1.0 - k) + on['palm' + S] * k
            ch['hung' + S] = np.zeros(1)
            ch['set' + S] = np.maximum(ch.v('set' + S, (0.0,)), k)
            ch['curl' + S] = ch.v('curl' + S, (0.0,)) * (1.0 - k) + FIST * k
    return layer


def within(mod, sk, most=0.985):
    """A clip's last layer: each pair kept within its arm's length of the shoulder that carries it."""
    def layer(f, ch):
        chest = gug_solve.trunk(sk, ch)
        for S, _ in SIDES:
            for _ in range(2):
                shoulder, hand, length = gug_solve.reaching(sk, ch, S, chest)
                far = float(np.linalg.norm(hand - shoulder))
                if far <= most * length:
                    break
                ch['hand' + S] = shoulder + (hand - shoulder) * (most * length / far)
                ch['hung' + S] = np.zeros(1)
    return layer
