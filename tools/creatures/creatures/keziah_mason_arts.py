"""
Keziah Mason's arts that strike nothing (their numbers data/bossMovesFirst.ts; her table docs/CREATURE_REVIEWS.md §5), each on its
move's frames ("The Dreams in the Witch House"). The arms: she "managed to cross her arms in a singular fashion", straining up, and the
investigator is drawn "along a course determined by the angle of the old woman's arms" (the pull's frames), then uncrossed as her claws
come up for the throttle. The stare: "the evil, sardonic, and seemingly unmotivated stare of the beldame", the head thrust out at the
investigator, grinning, over the gaze's frames. The croak: "intoning some croaking ritual", the bowl held up in her left hand, the jaw
working over the frames the words take the mind. The step: she draws in and is gone on the teleport's frame; "out of thin air" she
"seemed to crystallize at a point closer to the ceiling than to the floor": she forms high, the feet off the ground, and settles.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

from keziah_mason_clips import GAME


def carried(b):
    return dict(held(b))


ARMS_GRIP = (-60.0, -90.0, 0.0)  # the right wrist while her arms are up: the knife's point kept off her face and her other arm
CROSSED = ([0.14, 1.0, 0.46], [-0.12, 0.8, 0.32])  # the right hand's palm, high and in front; the left's, low and under it (before her breast:
# the Tripo body's chin hangs some 34 cm before her shoulders, and arms crossed higher crossed under it)
CROSSED_ELBOWS = ((0.6, -1.0, 0.6), (-0.8, -0.2, 0.5))  # (the left elbow down and out before her, under the right forearm)


def keziah_arms(sk, mod):
    m = GAME['moves']['keziah_arms']
    f = m['frames']
    p0, p1 = m['pull']['window']
    b = mod.base(sk, hang=False)
    c = Clip('keziah_arms', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    up = dict(rest, hips=(0.0, 0.03, -0.02), hips_rot=(-6, 0, 0), spine=(-6, 0, 0), chest=(-10, 0, 0), neck=(0, 0, 0), head=(-10, 0, 0), jaw=(4, 0, 0),
              elbowL=(0.6, -0.6, 0.3), elbowR=(-0.6, -0.6, 0.3), wristL=(0, 0, 20), wristR=ARMS_GRIP)
    half = place(mod, sk, up, 'R', 'palmR', [-0.14, 1.0, 0.46])
    half = place(mod, sk, half, 'L', 'palmL', [0.2, 0.84, 0.24])  # (the right already high and out in front, the left low against her)
    c.key(p0 - 16, ease='smooth', **half)  # strained up, the arms coming before her
    crossed = place(mod, sk, dict(up, elbowL=CROSSED_ELBOWS[0], elbowR=CROSSED_ELBOWS[1]), 'R', 'palmR', CROSSED[0])
    crossed = place(mod, sk, crossed, 'L', 'palmL', CROSSED[1])  # crossed in the singular fashion: the right over, high, the left under
    c.key(p0, ease='out', **crossed)
    c.key(p0 + 24, ease='smooth', **dict(crossed, head=(-12, 3, 0), chest=(-10, -1, 0)))
    c.key(p1 - 16, ease='smooth', **dict(crossed, head=(-12, -2, 0), chest=(-10, -2, 0), jaw=(6, 0, 0)))  # held while the investigator is drawn
    c.key(p1 - 4, ease='smooth', **dict(rest, handL=b['handL'] + [0.06, 0.12, 0.12], handR=b['handR'] + [-0.06, 0.12, 0.12]))  # uncrossed, the claws coming up
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=p0 - 4)
    return c.layer(reachable(mod, sk))


def keziah_eye(sk, mod):
    m = GAME['moves']['keziah_eye']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('keziah_eye', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    stare = dict(rest, hips=(0.0, -0.02, 0.02), chest=(4, 0, 0), neck=(10, 0, 0), head=(-16, 0, 4), jaw=(5, 0, 0))  # the head thrust out at them, cocked, grinning
    c.key(s0 - 10, ease='smooth', **stare)
    c.key(s0, ease='out', **dict(stare, neck=(12, 0, 0), head=(-18, 0, 6)))
    c.key(s1, ease='smooth', **dict(stare, neck=(12, 0, 0), head=(-18, 0, 7), jaw=(6, 0, 0)))  # held: she does not blink
    c.key(f - 14, ease='smooth', **dict(rest, head=(-4, 0, 2)))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=s0 - 2)
    return c


def keziah_croak(sk, mod):
    m = GAME['moves']['keziah_croak']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('keziah_croak', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    lift = dict(rest, hips=(0.0, 0.01, -0.02), spine=(-4, 0, 0), chest=(-8, 0, 0), neck=(4, 0, 0), head=(-12, 0, 0), elbowL=(0.8, -0.4, -0.2))
    lift = place(mod, sk, lift, 'L', 'palmL', [0.1, 1.24, 0.36])  # the bowl held up before her in the left hand
    c.key(s0 - 22, ease='smooth', **lift)
    c.key(s0 - 4, ease='smooth', **dict(lift, head=(-16, 0, 0)))
    c.key(s1 + 6, ease='smooth', **dict(lift, head=(-15, 2, 0)))
    c.key(f - 16, ease='smooth', **dict(rest, handL=b['handL'] + [0.04, 0.08, 0.1]))
    c.key(f, ease='smooth', **rest)

    def ritual(fr, ch):  # intoned: the jaw working, croaking, the head rocking with it
        if s0 - 4 <= fr <= s1 + 6:
            k = (fr - s0 + 4) / (s1 - s0 + 10)
            env = min(1.0, (fr - s0 + 4) / 6, (s1 + 6 - fr) / 6)
            ch.add('jaw', (env * (6.0 * max(0.0, sin(tau * k * 9.0)) + 3.0 * max(0.0, sin(tau * k * 14.0 + 0.6))), 0.0, 0.0))
            ch.add('head', (env * -2.0 * sin(tau * k * 3.0), env * 2.0 * sin(tau * k * 2.0), 0.0))
    c.layer(ritual)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=s0 - 2)
    return c.layer(reachable(mod, sk))


def keziah_step(sk, mod):
    m = GAME['moves']['keziah_step']
    f, at = m['frames'], m['effect']['window'][0]
    b = mod.base(sk, hang=False)
    c = Clip('keziah_step', f, base=b)
    rest = carried(b)
    fl, fr_ = np.asarray(b['footL']), np.asarray(b['footR'])
    feet = dict(footL=fl, footR=fr_)
    c.key(0, **rest, **feet)
    small = dict(rest, hips=(0.0, -0.08, -0.02), hips_rot=(6, 0, 0), spine=(6, 0, 0), chest=(10, 0, 0), head=(-6, 0, 0),
                 handL=b['handL'] + [-0.06, 0.1, 0.0], handR=b['handR'] + [-0.04, 0.06, 0.08])
    c.key(at - 2, ease='smooth', **small, **feet)  # drawn in, small: then gone
    c.key(at, ease='hold', **small, **feet)
    lift = np.array([0.0, 0.5, 0.0])
    high = dict(small, hips=np.asarray(small['hips'], float) + lift, handL=small['handL'] + lift, handR=small['handR'] + lift, footL=fl + [0.0, 0.44, 0.0],
                footR=fr_ + [0.0, 0.46, 0.0])
    c.key(at + 1, ease='hold', **high)  # out of thin air, high, nearer the ceiling than the floor
    c.key(at + 14, ease='in', **dict(rest, hips=(0.0, -0.05, 0.0), chest=(4, 0, 0), handL=b['handL'] + [0.0, 0.04, 0.0], handR=b['handR'] + [0.0, 0.04, 0.0], **feet))  # settled
    c.key(f, ease='smooth', **rest, **feet)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, at)
        c.plant(a, at + 14, f)
    c.mark(cry=at + 2)
    return c.layer(reachable(mod, sk))


def arts():
    return (keziah_arms, keziah_eye, keziah_croak, keziah_step)
