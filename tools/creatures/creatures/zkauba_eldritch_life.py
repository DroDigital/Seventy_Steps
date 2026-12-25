"""
How Zkauba goes when he wears nothing (docs/creature_models/zkauba.md, Phase 19a): bent low at a waist of three, his upper elbows high and out like
a mantis's, the lower arms folded, the Silver Key held out before him. He is still as an insect is, and moves as suddenly: the head is put at
another angle in a tick and left there; only the snout is never still, and feels the air toward you. He goes in the tale's "shuffle", short quick
steps, the feet picked up high and set down on their points, the body level. Channels are zkauba_solve.py's. Invented to fit, and on the sheet.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import zkauba_eldritch_rig as rig_
from motion import wander
from zkauba_kit import GAME, Sized, away, bump, smooth

MOVES = GAME['zkauba_eldritch']['moves']
FEET = {s: rig_.sided(s, *rig_.FOOT) for s in 'LR'}
BALLS = {s: rig_.sided(s, *rig_.TOE) for s in 'LR'}
POINT = 24.0  # degrees his heels are carried off the ground
META = 16.0  # how far the bone over the ankle leans, its foot ahead of its head
DROOP = (4.0, 7.0, 10.0, 10.0, 3.0, -9.0)  # the snout as it hangs, joint by joint


class Bare(Sized):
    groups = rig_.GROUPS
    seen = rig_.SEEN


def sided(s, x, y, z):
    return rig_.sided(s, x, y, z)


def on_ball(s, pitch, x=0.0, z=0.0, yaw=0.0):
    """Where an ankle is with the foot pitched `pitch` on its ball, the ball `x` further out and `z` ahead of where it was made."""
    r, y = np.radians(pitch), np.radians(yaw)
    arm = FEET[s] - BALLS[s]
    arm = np.array([arm[0], arm[1] * cos(r) - arm[2] * sin(r), arm[1] * sin(r) + arm[2] * cos(r)])
    arm = np.array([arm[0] * cos(y) + arm[2] * sin(y), arm[1], arm[2] * cos(y) - arm[0] * sin(y)])
    return BALLS[s] + sided(s, x, 0.0, 0.0) + [0.0, 0.0, z] + arm


HANDS = {  # where each wrist is, the way the claw points, the way its palm faces, the way the elbow points, how sharply the joint after it bends
    'R': ((-0.225, 1.040, 0.470), (0.20, 0.34, 0.92), (0.92, 0.10, -0.24), (-0.80, 0.42, -0.42), 0.55),
    'L': ((0.310, 0.930, 0.430), (-0.10, -0.12, 0.98), (-0.45, -0.88, -0.10), (0.80, 0.45, -0.40), 0.60),
    'LL': ((0.120, 0.845, 0.335), (-0.45, 0.62, 0.64), (-0.70, -0.62, 0.12), (0.88, -0.38, -0.28), 0.55),
    'LR': ((-0.105, 0.810, 0.320), (0.50, 0.56, 0.66), (0.70, -0.66, 0.10), (-0.88, -0.38, -0.28), 0.55),
}
FREE = ('root', 'root_rot', 'jaw', 'key', 'key_at', *(d + h for h in rig_.HANDS for d in ('th', 'f1', 'f2')))


def rest():
    """Every channel his clips key, as he is carried: a one-shot's first key and its last."""
    out = {n: (0.0, 0.0, 0.0) for n in FREE}
    out.update({n: (0.0,) for n in ('door', *('spread' + h for h in rig_.HANDS))}, hands=(0.0, 95.0, 205.0, 310.0), clock_rot=(0.0, 0.0, 0.0))
    out.update(hips=(0.0, -0.115, -0.050), hips_rot=(8.0, 0.0, 0.0), spine=(7.0, 0.0, 0.0), waist=(8.0, 0.0, 0.0), chest=(7.0, 0.0, 0.0), neck=(-3.0, 0.0, 0.0), head=(-19.0, 0.0, 0.0), jaw=(-4.0, 0.0, 0.0))
    out.update({f'snout{k}': (d, 0.0, 0.0) for k, d in enumerate(DROOP)}, size_key=(1.0,), size_body=(1.0, 1.0, 1.0), size_low=(1.0, 1.0, 1.0))
    for h, (hand, point, palm, elbow, crook) in HANDS.items():
        shut = {'R': (-9.0, -10.0), 'L': (4.0, -6.0), 'LL': (-12.0, -16.0), 'LR': (-10.0, -18.0)}[h]
        out.update({'hand' + h: hand, 'point' + h: point, 'palm' + h: palm, 'elbow' + h: elbow, 'crook' + h: (crook,), 'clav' + h: (0.0, 0.0, 0.0), 'tie' + h: (1.0,), 'open' + h: shut})
    for s in 'LR':
        yaw = 12.0 if s == 'L' else -14.0
        out.update({'foot' + s: on_ball(s, POINT, 0.045, 0.060 if s == 'L' else -0.045, yaw), f'foot{s}_rot': (POINT, yaw, 0.0), 'toe' + s: (-POINT, 0.0, 0.0), 'knee' + s: sided(s, 0.42, 0.0, 1.0), 'meta' + s: (META,)})
    none = {}
    away(none)
    out.update(none)
    return out


# -- what never rests in him -----------------------------------------------------------------------------------------------------------------------


def feels(ch, u, beats=5, much=1.0, seed=0.0):
    """The snout: it lifts and turns to feel the air, each joint a little after the one before it, the tip most."""
    for k in range(6):
        v = u - 0.018 * k
        a, b = wander(v, beats, seed), wander(v + 0.37, beats, seed + 1.0)
        ch.add(f'snout{k}', ((1.6 + 1.5 * k) * much * a - (1.0 + 0.5 * k) * much, (1.4 + 1.7 * k) * much * b, 0.0))


def sniffs(ch, f, at, much=1.0):
    """A quick double draw of the air at a frame."""
    for k in range(6):
        a = bump(f, at + 1.2 * k, at + 7 + 1.2 * k) + 0.8 * bump(f, at + 9 + 1.2 * k, at + 16 + 1.2 * k)
        ch.add(f'snout{k}', (-(2.0 + 1.3 * k) * much * a, 0.0, 0.0))
    ch.add('jaw', (1.6 * much * bump(f, at + 3, at + 14), 0.0, 0.0))


def rattles(ch, u, beats=5, much=1.0, seed=0.0):
    """Under every breath: the waist gives and takes, the shoulders lift, and the whole of him has a fine shiver in it."""
    a, b = wander(u, beats, seed), wander(u + 0.06, beats, seed)
    ch.add('waist', (1.3 * much * a, 0.0, 0.0)).add('chest', (-1.6 * much * b, 0.0, 0.0)).add('neck', (0.7 * much * b, 0.0, 0.0))
    for h in rig_.HANDS:
        ch.add('clav' + h, (0.0, 0.0, rig_.side(h) * 1.6 * much * b))
        ch.add('hand' + h, (0.0, 0.006 * much * a, 0.003 * much * b))
    ch.add('jaw', (0.9 * much * abs(b), 0.0, 0.0))


def ticks(ch, u, beats=3, much=1.0, seed=0.0):
    """The lower claws, folded, that open and shut by themselves; and the two upper, less."""
    for k, h in enumerate(('LL', 'LR', 'L', 'R')):
        a = wander(u + 0.21 * k, beats, seed + k)
        snap = max(0.0, a) ** 2
        k_ = much * (1.0 if len(h) == 2 else 0.5 if h == 'L' else 0.18)
        ch.add('open' + h, (15.0 * k_ * snap, 11.0 * k_ * wander(u + 0.21 * k - 0.02, beats, seed + k)))
        if len(h) == 2:
            ch.add('hand' + h, (0.0, 0.010 * much * a, 0.014 * much * snap)).add('point' + h, (0.10 * much * a, -0.12 * much * snap, 0.0))


def stands(turns):
    """A head put at one angle after another, in a tick each: `turns` is [(when (0..1), (pitch, yaw, roll))], round a loop."""
    def at(u):
        u %= 1.0
        now = np.asarray(turns[-1][1], float)
        for when, to in turns:
            now = now + (np.asarray(to, float) - now) * smooth(when, when + 0.022, u)
        return now
    return at


# -- standing --------------------------------------------------------------------------------------------------------------------------------------


def idle():
    n = 300
    c = Bare('idle', n, loop=True, base=rest())
    looks = stands([(0.09, (1.0, 13.0, 9.0)), (0.27, (-3.0, 5.0, -7.0)), (0.33, (2.0, -9.0, -12.0)), (0.57, (-5.0, -16.0, 3.0)), (0.80, (4.0, 7.0, 10.0)), (0.93, (0.0, 0.0, 0.0))])
    leans = stands([(0.08, (0.6, 1.0, 0.0)), (0.32, (-0.8, 0.4, 0.0)), (0.56, (-0.5, -0.8, 0.0)), (0.79, (0.9, 0.3, 0.0)), (0.92, (0.0, 0.0, 0.0))])

    def lives(f, ch):
        u = f / n
        t, then = looks(u), looks(u - 0.010)
        ch.add('head', 0.60 * t).add('neck', 0.40 * then).add('waist', (0.0, 0.16 * looks(u - 0.022)[1], 0.0))
        s, d = leans(u), leans(u - 0.014)
        ch.add('hips', (0.020 * s[0], -0.010 * abs(s[1]), 0.012 * s[1])).add('hips_rot', (0.0, -2.4 * d[0], -1.8 * s[0])).add('chest', (0.0, 2.0 * d[0], 2.2 * d[0]))
        ch.add('handL', (0.018 * d[0], 0.020 * d[1], 0.016 * d[0])).add('handR', (0.012 * d[1], 0.012 * d[0], -0.010 * d[1]))
        turn = wander(u, 2, 1.7)
        ch.add('pointR', (0.05 * turn, 0.05 * wander(u + 0.2, 3, 1.1), 0.0)).add('palmR', (0.0, 0.22 * turn, 0.0))
        feels(ch, u, 6)
        rattles(ch, u, 6)
        ticks(ch, u, 4)
        for at in (34, 176, 246):
            sniffs(ch, f, at)
    return c.layer(lives)


# -- going -----------------------------------------------------------------------------------------------------------------------------------------


def pointed(s, u, stride, duty, lift, x):
    """One foot at `u` of its cycle: borne on its ball, the heel never down, then snatched up high and set down on its points ahead."""
    u %= 1.0
    span = stride * duty

    def borne(t):
        pitch = POINT + 16.0 * (1.0 - smooth(0.0, 0.22, t)) + 20.0 * smooth(0.60, 1.0, t)
        return pitch, on_ball(s, pitch, x, span * (0.5 - t))
    if u < duty:
        pitch, at = borne(u / duty)
        return at, pitch, -pitch, 0.0
    t = (u - duty) / (1.0 - duty)
    (pa, a), (pb, b) = borne(1.0), borne(0.0)
    go = 0.65 * smooth(0.10, 0.86, t) + 0.35 * t
    up = smooth(0.0, 0.34, t) * (1.0 - smooth(0.58, 1.0, t))
    pitch = pa + (pb - pa) * smooth(0.3, 1.0, t) + 14.0 * bump(t, 0.0, 0.8)
    return a + (b - a) * go + [0.0, lift * up, 0.0], pitch, -pa * (1.0 - smooth(0.0, 0.3, t)) - pb * smooth(0.75, 1.0, t) + 16.0 * bump(t, 0.1, 0.9), t


def _goes(name, frames, stride, duty, lift, lean, drop, much):
    """The shuffle. The body keeps level over legs that hurry, and goes forward in little stops: at each step it hangs back a moment and is there."""
    c = Bare(name, frames, loop=True, stride=stride, base=rest())

    def shuffles(f, ch):
        u = f / frames
        for s, late in (('L', 0.0), ('R', 0.5)):
            v = (u + late) % 1.0
            at, pitch, toe, t = pointed(s, v, stride, duty, lift, 0.020)
            ch['foot' + s], ch[f'foot{s}_rot'], ch['toe' + s] = at, np.array([pitch, 7.0 * rig_.SIDES[s], 0.0]), np.array([toe, 0.0, 0.0])
            ch['meta' + s] = np.array([META + 6.0 - 34.0 * bump(t, 0.02, 0.80) - 12.0 * smooth(0.55, 1.0, v / duty if v < duty else 1.0 - t)])
            ch['knee' + s] = sided(s, 0.34, 0.0, 1.0)
        a, b = sin(tau * u), sin(tau * 2.0 * u)
        stops = sin(tau * (2.0 * u - 0.12)) + 0.35 * sin(tau * (4.0 * u - 0.2))  # (sharp there, slow away)
        ch.add('hips', (0.016 * sin(tau * (u - 0.05)), drop + 0.007 * sin(tau * (2 * u - 0.1)), 0.020 * much * stops + 0.03 * lean))
        ch.add('hips_rot', (2.0 * lean, 7.0 * much * cos(tau * u), 2.2 * sin(tau * (u + 0.03))))
        ch.add('spine', (1.5 * lean + 0.8 * stops, -4.0 * much * cos(tau * (u - 0.03)), -1.6 * a)).add('waist', (1.0 * lean, -4.5 * much * cos(tau * (u - 0.05)), -1.4 * sin(tau * (u - 0.05))))
        ch.add('chest', (0.5 * lean - 0.8 * sin(tau * (2 * u - 0.25)), -3.0 * much * cos(tau * (u - 0.08)), -1.2 * sin(tau * (u - 0.08))))
        ch.add('neck', (-2.5 * lean, 1.8 * cos(tau * (u - 0.10)), 0.0)).add('head', (-2.5 * lean + 1.1 * sin(tau * (2 * u - 0.32)), 2.4 * cos(tau * (u - 0.13)), 2.0 * sin(tau * (u - 0.15))))
        for h, late, reach in (('R', 0.50, 0.45), ('L', 0.0, 1.0), ('LL', 0.07, 0.30), ('LR', 0.57, 0.30)):
            swing = cos(tau * (u - late - 0.16))
            ch.add('hand' + h, (0.010 * rig_.side(h) * swing, 0.016 * reach * sin(tau * (2 * u - late - 0.2)), -0.070 * much * reach * swing))
            ch.add('clav' + h, (0.0, -3.0 * reach * swing, rig_.side(h) * 1.8 * sin(tau * (2 * u - 0.1 - late))))
            ch.add('open' + h, (5.0 * reach * swing, 4.0 * reach * sin(tau * (u - late - 0.35))))
        rattles(ch, 2.0 * u, 1, 0.7)
        ticks(ch, u, 2, 0.6, 0.5)
        feels(ch, u, 2, 0.8, 0.3)
        for k in range(6):
            ch.add(f'snout{k}', ((0.5 + 0.35 * k) * sin(tau * (2 * u - 0.30 - 0.05 * k)), (0.6 + 0.5 * k) * sin(tau * (u - 0.2 - 0.04 * k)), 0.0))
    c.layer(shuffles)
    return c.mark(footL=[0], footR=[frames // 2], snd_joint=[int(0.30 * frames), int(0.80 * frames)])


def turn():
    """Round on the spot: each foot plucked up and put down further round, the snout first."""
    n = 44
    c = Bare('turn', n, loop=True, stride=0.9, base=rest())

    def goes(f, ch):
        u = f / n
        for s, late in (('L', 0.0), ('R', 0.5)):
            v = (u + late) % 1.0
            t = min(1.0, v / 0.34)
            up = sin(pi * smooth(0.0, 1.0, t)) if v < 0.34 else 0.0
            around = 17.0 * (smooth(0.0, 1.0, t) - 0.5) if v < 0.34 else 17.0 * (0.5 - (v - 0.34) / 0.66)
            r = np.radians(around)
            pitch = POINT + 16.0 * up
            p = on_ball(s, pitch, 0.040, 0.0)
            ch['foot' + s] = np.array([p[0] * cos(r) + p[2] * sin(r), p[1] + 0.130 * up, p[2] * cos(r) - p[0] * sin(r)])
            ch[f'foot{s}_rot'], ch['toe' + s] = np.array([pitch, around + 8.0 * rig_.SIDES[s], 0.0]), np.array([-pitch + 22.0 * up, 0.0, 0.0])
            ch['meta' + s] = np.array([META - 26.0 * bump(v, 0.02, 0.33)])
        w = tau * u
        ch.add('hips', (0.018 * cos(w - 1.1), 0.006 * sin(2 * w), 0.0)).add('hips_rot', (0.0, 4.0 * sin(w - 0.6), 1.8 * cos(w - 1.1)))
        ch.add('waist', (0.0, 3.0 * sin(w - 1.0), -1.2 * cos(w - 1.2))).add('chest', (0.0, 3.0 * sin(w - 1.3), 0.0)).add('head', (0.0, 3.5 * sin(w + 0.3), 2.5 * cos(w)))
        ch.add('handL', (0.014 * sin(w - 1.4), 0.008 * sin(2 * w), 0.018 * sin(w - 1.7))).add('handR', (0.014 * sin(w - 1.4), 0.006 * sin(2 * w + 1), -0.012 * sin(w - 1.7)))
        rattles(ch, u, 2, 0.7)
        ticks(ch, u, 1, 0.8)
        feels(ch, u, 2, 0.9)
    c.layer(goes)
    return c.mark(footL=[int(0.34 * n)], footR=[int(0.84 * n)])


def clips(sk, mod):
    return [idle(), _goes('walk', 40, 0.86, 0.60, 0.115, 0.6, -0.010, 0.75), _goes('run', 30, 1.44, 0.50, 0.150, 1.8, -0.045, 1.15), turn()]
