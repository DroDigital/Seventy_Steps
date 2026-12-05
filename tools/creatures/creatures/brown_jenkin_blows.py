"""
Brown Jenkin's blows (their numbers data/bossMovesFirst.ts; its table docs/CREATURE_REVIEWS.md §5, heights a rat's): each on its move's
frames, its mouth inside the game's hit sphere on every frame the simulation opens it (check.py). All are the tale's ("The Dreams in
the Witch House"). The nip: "he felt something bite at his ankle": it darts in, rears and bites at the shin. The hands: it "ran up the
dreamer's clothing to his shoulders and then down his left arm, finally biting him sharply in the wrist": it leaps onto the leg,
clings with its four tiny hands, climbs and bites. The gnawing: three quick bites low, the head thrown across; then the heart
("something had eaten his heart out"): it leaps up the body to the chest and bites. The scurry: out of a rat-hole, "darting", pattering
across the floor at the feet, its feet running in place while the simulation carries it; the nip and the gnawing are darts.
"""

from __future__ import annotations

import numpy as np

from brown_jenkin_clips import AMBLE, DIAGONAL, GAME, WRIST, ANKLE, SIDE, base, legs, lifted, run_life, tail_wave, zero
from keykit import Clip


def body(z, hips, pitch, hands, feet, **more):
    """A pose: the trunk shifted by `hips` and pitched by `pitch` (negative: the fore end up), the hands and the feet where they are
    set in the root's frame (None: carried with the trunk from where they rest)."""
    out = dict(z, hips=hips, hips_rot=(pitch, 0, 0), **more)
    for s in 'LR':
        out['hand' + s] = np.asarray(hands[s], float) if hands else lifted(WRIST * SIDE[s], hips, pitch)
        out['foot' + s] = np.asarray(feet[s], float) if feet else lifted(ANKLE * SIDE[s], hips, pitch)
    return out


def ground(dz=0.0):
    """The four hands on the ground under it, moved `dz` ahead."""
    return {s: WRIST * SIDE[s] + [0.0, 0.0, dz] for s in 'LR'}, {s: ANKLE * SIDE[s] + [0.0, 0.0, dz] for s in 'LR'}


def bites(c, keys, w0, w1, arc, every=2):
    """The jaws snapping over the window, the head thrown along the arc (+ to its right, as the game's)."""
    for k, at in enumerate(range(w0, w1 + 1, every)):
        t = (at - w0) / max(1, w1 - w0)
        yaw = -(arc[0] + (arc[1] - arc[0]) * t) * 0.9
        c.key(at, ease='smooth', **dict(keys, neck=(np.asarray(keys['neck'])[0], yaw * 0.5, 0), head=(np.asarray(keys['head'])[0], yaw * 0.5, -yaw * 0.2),
                                        jaw=(8 if k % 2 else 40, 0, 0)))


def scamper(c, w0, w1, cycle=20):
    """Its feet run in place under it while the simulation carries it over the window, at its run's amble."""
    def layer(f, ch):
        if w0 <= f < w1:
            u = (f - w0) / cycle
            fade = min(1.0, (f - w0) / 5, (w1 - f) / 5)
            keep = {k: ch.v(k) for k in ('handL', 'handR', 'footL', 'footR', 'handL_rot', 'handR_rot', 'footL_rot', 'footR_rot')}
            legs(ch, u, DIAGONAL, AMBLE['duty'], AMBLE['stride'] * AMBLE['duty'] / 2, AMBLE['lifts'], fold=AMBLE['fold'])
            for k, v in keep.items():
                ch[k] = np.asarray(v) * (1 - fade) + np.asarray(ch.v(k)) * fade
            run_life(u, ch)
    c.layer(layer)


def jenkin_nip(sk, mod):
    m = GAME['moves']['jenkin_nip']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = base(sk, mod)
    c = Clip('jenkin_nip', f, base=b)
    z = zero(b)
    c.key(0, **z)
    hands, feet = ground()
    gather = body(z, (0.0, -0.014, -0.02), 4, hands, feet, chest=(6, 0, 0), head=(-6, 0, 0), earL=(20, 0, 0), earR=(20, 0, 0))
    c.key(w0 - 6, ease='smooth', **gather)  # gathered low
    c.key(w0, ease='smooth', **gather)
    rear = body(z, (0.0, 0.03, 0.04), -36, None, ground(0.04)[1], spine=(-6, 0, 0), chest=(-6, 0, 0), neck=(-14, 0, 0), head=(-20, 0, 0), jaw=(30, 0, 0), tail1=(30, 0, 0))
    c.key(h0, ease='out', **rear)  # reared at the shin
    bites(c, rear, h0, h1, hit['arc'], every=2)
    c.key(h1 + 8, ease='smooth', **body(z, (0.0, -0.01, 0.0), 2, hands, feet, jaw=(10, 0, 0)))
    c.key(f, ease='smooth', **z)
    for a in ('footL', 'footR', 'handL', 'handR'):
        c.plant(a, 0, w0)
        c.plant(a, h1 + 8, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c


def climbing(z, hips, pitch, **more):
    """Clinging to an upright (a leg, a body) before it, belly to it: the four hands where the trunk carries them, reached out to it."""
    hands = {s: lifted(WRIST * SIDE[s], hips, pitch) + [0.0, 0.0, 0.012] for s in 'LR'}
    feet = {s: lifted(ANKLE * SIDE[s], hips, pitch) + [0.0, 0.0, 0.02] for s in 'LR'}
    return body(z, hips, pitch, hands, feet, **more)


def leap(c, z, at, to, frames):
    """Up off the ground and onto an upright: a bound from the gathered pose at `at` to `to` over `frames`."""
    hips, pitch = np.asarray(to['hips']) * [1.0, 0.7, 0.6], np.asarray(to['hips_rot'])[0] * 0.6
    mid = dict(to, hips=hips, hips_rot=(pitch, 0, 0))
    for s in 'LR':  # (the four hands drawn in under it in the air: forward, and back)
        mid['hand' + s] = lifted(WRIST * SIDE[s], hips, pitch) + [0.0, 0.0, 0.02]
        mid['foot' + s] = lifted(ANKLE * SIDE[s], hips, pitch) + [0.0, 0.0, -0.02]
    c.key(at + frames // 2, ease='out', **mid)
    c.key(at + frames, ease='in', **to)


def jenkin_hands(sk, mod):
    m = GAME['moves']['jenkin_hands']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = base(sk, mod)
    c = Clip('jenkin_hands', f, base=b)
    z = zero(b)
    hands, feet = ground()
    c.key(0, **z)
    gather = body(z, (0.0, -0.016, -0.02), 6, hands, feet, chest=(6, 0, 0), head=(-10, 0, 0), earL=(20, 0, 0), earR=(20, 0, 0))
    c.key(h0 - 14, ease='smooth', **gather)
    cling = climbing(z, (0.0, 0.3, 0.42), -80, neck=(-10, 0, 0), head=(-20, 0, 0), jaw=(10, 0, 0), tail1=(30, 0, 0), tail2=(10, 0, 0))
    leap(c, z, h0 - 14, cling, 10)  # onto the leg
    high = climbing(z, (0.0, 0.4, 0.4), -84, neck=(-16, 0, 0), head=(-26, 0, 0), jaw=(36, 0, 0), tail1=(34, 0, 0), tail2=(12, 0, 0))
    c.key(h0, ease='smooth', **high)  # up the clothing, the head reaching for the arm
    bites(c, high, h0, h1, hit['arc'], every=2)
    c.key(h1 + 8, ease='smooth', **dict(cling, jaw=(14, 0, 0)))
    drop = body(z, (0.0, 0.08, 0.16), -24, None, None, jaw=(16, 0, 0), tail1=(20, 0, 0))
    c.key(h1 + 16, ease='out', **drop)  # off, and down
    land = body(z, (0.0, -0.012, 0.0), 4, hands, feet, jaw=(8, 0, 0))
    c.key(h1 + 24, ease='in', **land)
    c.key(f, ease='smooth', **z)
    for a in ('footL', 'footR', 'handL', 'handR'):
        c.plant(a, 0, h0 - 14)
        c.plant(a, h1 + 24, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def gnaw(name):
    def make(sk, mod):
        m = GAME['moves'][name]
        f, hit = m['frames'], m['hit']
        h0, h1 = hit['window']
        w0, w1 = m['motion']['window']
        b = base(sk, mod)
        c = Clip(name, f, base=b)
        z = zero(b)
        hands, feet = ground()
        c.key(0, **z)
        gather = body(z, (0.0, -0.012, -0.015), 3, hands, feet, head=(-6, 0, 0), jaw=(6, 0, 0))
        c.key(max(1, w0 - 5), ease='smooth', **gather)
        c.key(w0, ease='smooth', **gather)
        lunge = body(z, (0.0, 0.012, 0.035), -14, None, ground(0.02)[1], neck=(-8, 0, 0), head=(-10, 0, 0), jaw=(34, 0, 0))
        c.key(h0, ease='out', **lunge)
        bites(c, lunge, h0, h1, hit['arc'], every=2)
        c.key(f, ease='smooth', **z)
        for a in ('footL', 'footR', 'handL', 'handR'):
            c.plant(a, 0, w0)
        c.mark(hit0=h0, hit1=h1, cry=h0 - 3)
        return c
    return make


def jenkin_heart(sk, mod):
    m = GAME['moves']['jenkin_heart']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0 = m['motion']['window'][0]
    b = base(sk, mod)
    c = Clip('jenkin_heart', f, base=b)
    z = zero(b)
    hands, feet = ground()
    c.key(0, **z)
    gather = body(z, (0.0, -0.02, -0.025), 8, hands, feet, chest=(8, 0, 0), head=(-14, 0, 0), earL=(24, 0, 0), earR=(24, 0, 0))
    c.key(w0, ease='smooth', **gather)
    chest = climbing(z, (0.0, 0.84, 0.4), -82, neck=(-14, 0, 0), head=(-22, 0, 0), jaw=(40, 0, 0), tail1=(34, 0, 0), tail2=(12, 0, 0))
    leap(c, z, w0, chest, h0 - w0)  # up the body to the chest
    bites(c, chest, h0, h1, hit['arc'], every=2)
    c.key(h1 + 6, ease='smooth', **dict(chest, jaw=(20, 0, 0)))
    fall = body(z, (0.0, 0.3, 0.2), -30, None, None, jaw=(16, 0, 0), tail1=(24, 0, 0))
    c.key(h1 + 14, ease='in', **fall)  # off, and down
    land = body(z, (0.0, -0.014, 0.0), 6, hands, feet, jaw=(8, 0, 0))
    c.key(h1 + 20, ease='in', **land)
    c.key(f, ease='smooth', **z)
    for a in ('footL', 'footR', 'handL', 'handR'):
        c.plant(a, 0, w0)
        c.plant(a, h1 + 20, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def jenkin_scurry(sk, mod):
    m = GAME['moves']['jenkin_scurry']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = base(sk, mod)
    c = Clip('jenkin_scurry', f, base=b)
    z = zero(b)
    hands, feet = ground()
    c.key(0, **z)
    low = body(z, (0.0, -0.016, 0.0), 2, hands, feet, neck=(-6, 0, 0), head=(-8, 0, 0), earL=(26, 0, 0), earR=(24, 0, 0), tail1=(12, 0, 0))
    c.key(w0 - 4, ease='smooth', **low)
    c.key(h1, ease='linear', **dict(low, jaw=(30, 0, 0)))  # low and flat, the mouth opening as it comes
    c.key(h1 + 8, ease='smooth', **dict(low, jaw=(10, 0, 0)))
    c.key(f, ease='smooth', **z)
    scamper(c, w0, w1 + 1)
    c.layer(lambda fr, ch: tail_wave(ch, fr * 0.4, 6 * min(1.0, max(0.0, (fr - w0) / 6), max(0.0, (w1 + 8 - fr) / 8))))
    for a in ('footL', 'footR', 'handL', 'handR'):
        c.plant(a, 0, w0)
        c.plant(a, w1 + 8, f)
    c.mark(hit0=h0, hit1=h1, cry=w0)
    return c


def blows():
    return (jenkin_nip, jenkin_hands, gnaw('jenkin_gnaw'), gnaw('jenkin_gnaw_2'), gnaw('jenkin_gnaw_3'), jenkin_heart, jenkin_scurry)
