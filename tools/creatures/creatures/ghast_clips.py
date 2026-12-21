"""
The ghast's clips (docs/creature_models/ghast.md). The tale gives the hopper: "leaping on long hind legs like kangaroos", and the sheet
asks for the rest: no gait on all fours, the short forelegs held up and curled; at rest the head jerks from one sound to the next and a
forehoof paws the air; the turn is a hop and a pivot. So it walks in short low hops, the hind legs together, the body riding a little
forward of them and the forelegs bobbing after each landing; hurries in long bounds, the body tipped forward and the forelegs drawn in
to the chest; and turns in a hop with the hind legs together, the ground swung round under them. Its blows are ghast_blows.py, its
stagger and its fall ghast_fall.py. All of the staging is invented to fit, and listed in the sheet.

Channels are jointed.py's: `handL` and `handR` the wrists before the belly, `footL` and `footR` the hocks behind the long hooves, which
roll on the ball of the hoof (`toe`): a heel lifted turns the hoof about that ball, so a planted ball holds still. The forelegs are
short and held up, so a clip keys each hand where it is carried by the chest (`carry` takes it round with the chest as the trunk
tips; a blow that puts a forehoof on a point in the model keys it as the chest carries it there: ghast_blows.carried). The carried pose
is the module's base.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip
from rig import euler, qmat, qmul, qrot

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['ghast']
CONTACTS = ('footL', 'footR')
TRUNK = ('hips', 'hips_rot', 'root_rot', 'spine', 'chest', 'neck', 'head', 'jaw', 'throat')
BALL = {'L': np.array([0.21, 0.008, -0.04]), 'R': np.array([-0.21, 0.008, -0.04])}  # the ball of each long hoof (ghast.ANCHORS foot*)
HOCK = {'L': np.array([0.165, 0.16, -0.17]), 'R': np.array([-0.165, 0.16, -0.17])}  # the hock over it, at rest (ghast.J)


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def toe(s, ball, heel=0.0, yaw=0.0):
    """The hock's place and the hoof's turn for the ball of the `s` hoof at `ball`, its heel lifted `heel` degrees (the hoof turned
    nose down about the ball) and the whole turned `yaw` degrees about the upright: {foot<s>: hock, foot<s>_rot: turn}."""
    q = euler(heel, yaw, 0.0)
    return {'foot' + s: np.asarray(ball, float) + qrot(q, HOCK[s] - BALL[s]), 'foot' + s + '_rot': np.array([heel, yaw, 0.0])}


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last (a blow's or a fall's hind legs keyed by the
    ball of each hoof's offset from where it stands and the heel's lift, `ball<side>` and `heel<side>`: `hooves`)."""
    out = {k: (0.0, 0.0, 0.0) for k in TRUNK}
    for s in 'LR':
        out['ball' + s] = (0.0, 0.0, 0.0)
        out['heel' + s] = (0.0,)
        out['hand' + s] = b['hand' + s]
        out['hand' + s + '_rot'] = (0.0, 0.0, 0.0)
        out['foot' + s] = b['foot' + s]
        out['foot' + s + '_rot'] = (0.0, 0.0, 0.0)
        out['clav' + s] = (0.0, 0.0, 0.0)
        out['elbow' + s] = b['elbow' + s]
        out['knee' + s] = b['knee' + s]
    return {k: np.asarray(v, float) for k, v in out.items()}


def jerks(u, stops, quick=0.014):
    """A look held and then snapped to the next: `stops` [(from u, value)], each reached over `quick` of the loop with a little
    overshoot, round the loop."""
    vals = [np.asarray(v, float) for _, v in stops]
    at = [s for s, _ in stops]
    i = max(k for k in range(len(at)) if at[k] <= u) if u >= at[0] else len(at) - 1
    prev = vals[i - 1]
    t = ((u - at[i]) % 1.0) / quick
    if t >= 1.6:
        return vals[i]
    if t < 1.0:
        e = 1 - (1 - t) ** 3
        return prev + (vals[i] - prev) * (e * 1.08)
    return vals[i] + (vals[i] - prev) * 0.08 * (1 - (t - 1.0) / 0.6)


LOOKS = [(0.0, (0, 0, 0)), (0.1, (-8, 22, 6)), (0.19, (-10, 30, 9)), (0.3, (4, -6, -2)), (0.43, (-6, -28, -8)), (0.5, (-12, -20, -4)),
         (0.64, (6, 4, 2)), (0.76, (-9, 26, 10)), (0.86, (2, 10, 0))]  # where it listens: (pitch, yaw, roll) of the head, held between


def _paw(u, at, span=0.09):
    """A forehoof pawing the air at share `at` of the loop: two short scrapes down and back, then drawn up again (0 outside)."""
    t = (u - at) / span
    if not 0.0 < t < 1.0:
        return 0.0, 0.0
    env = sin(pi * t) ** 2
    return env * (0.5 - 0.5 * cos(4 * pi * t)), env


def idle(sk, mod):
    """It stands up on its hind legs and listens: the head snapped from one sound to the next and held, the jaw working; a forehoof
    paws the air, the left and later the right; it breathes slow and deep; once a loop it settles with a short hop in place (a hopper
    shifting its weight), dropping into the knees, up off the hooves and down again, the forelegs bobbing after it."""
    n = 300
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)
    hop0, hop1 = 0.56, 0.62  # the settling hop: off at the first, down at the second

    def life(f, ch):
        u = (f / n) % 1.0
        a = tau * u
        look = jerks(u, LOOKS)
        lag = jerks((u - 3.0 / n) % 1.0, LOOKS)  # the neck leads the head by three frames
        breath = sin(tau * 5 * u)
        t = (u - (hop0 - 0.03)) / (hop1 + 0.04 - hop0 + 0.03)
        crouch = max(0.0, sin(pi * t)) if 0.0 < t < 1.0 else 0.0  # into the knees before it, and again as it lands
        air = (u - hop0) / (hop1 - hop0)
        up = sin(pi * air) if 0.0 < air < 1.0 else 0.0
        bob = sin(pi * min(1.0, max(0.0, (u - hop1) / 0.05))) if hop1 < u < hop1 + 0.05 else 0.0  # the forelegs carried down after landing
        ch.add('hips', (0.004 * sin(a), 0.004 * breath - 0.05 * crouch * (1 - up) + 0.06 * up, 0.0))
        ch.add('hips_rot', (2.0 * crouch, 1.5 * sin(a), -1.0 * sin(a)))
        ch.add('spine', (-1.0 * breath, 0.0, 0.0))
        ch.add('chest', (-1.4 * breath + 2.0 * crouch, -1.5 * sin(a), 1.0 * sin(a)))
        ch.add('neck', 0.45 * lag * np.array([1.0, 1.0, 0.5]) + np.array([-3.0 * crouch, 0.0, 0.0]))
        ch.add('head', 0.6 * look)
        ch.add('throat', (2.0 + 2.0 * breath, 0.0, 0.0))
        ch.add('jaw', (1.5 + 1.5 * max(0.0, sin(tau * 3 * u + 1.0)) ** 4, 0.0, 0.0))  # the jaw working as it listens
        for s, m, at in (('L', 1.0, 0.24), ('R', -1.0, 0.8)):
            scrape, env = _paw(u, at)
            ch.add('hand' + s, (0.0, 0.03 * env - 0.035 * scrape - 0.025 * bob + 0.012 * breath, 0.03 * env - 0.02 * scrape))
            ch.add('hand' + s + '_rot', (18.0 * scrape - 10.0 * env, 0.0, 0.0))
            ch.add('clav' + s, (0.0, 0.0, -1.2 * m * sin(a) - 2.0 * m * env))
        for s in 'LR':
            heel = 9.0 * up
            ch.update(toe(s, BALL[s] + [0.0, 0.035 * up, 0.0], heel))
    c.layer(life)
    c.plant('footL', 0, int(hop0 * n) - 1)
    c.plant('footR', 0, int(hop0 * n) - 1)
    c.plant('footL', int(hop1 * n) + 1, n)
    c.plant('footR', int(hop1 * n) + 1, n)
    return c


def hop(name, frames, stride, duty, height, lean, sink, life, fold=(30.0, 55.0)):
    """A hop on the hind legs together through one cycle: planted for `duty` of it while the ground carries the hooves back `stride *
    duty`, the heels lifting as they push; then off the ground, the body carried up `height` and the hooves swung forward again, toes
    hanging, to land flat; `lean` the trunk's forward tip, `sink` how deep it drops into the knees as it lands; `life` the rest."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)
        half = stride * duty / 2

        def legs(f, ch):
            u = (f / frames) % 1.0
            for s, lag in (('L', 0.0), ('R', 0.015)):
                v = (u - lag) % 1.0
                if v < duty:
                    t = v / duty
                    along, lift = half - 2 * half * t, 0.0
                    heel = fold[1] * max(0.0, (t - 0.55) / 0.45) ** 1.6
                else:
                    t = (v - duty) / (1 - duty)
                    speed = -2 * half / duty * (1 - duty)
                    along = hermite(t, -half, half, 0.4 * speed, speed)  # (the trailing hoof let go of the ground's speed: the leg is near its reach)
                    lift = height * sin(pi * t) + 0.5 * height * sin(pi * t) ** 1.5  # carried up with the body, and tucked a little
                    heel = fold[1] * (1 - t) ** 2 + fold[0] * sin(pi * t) * t  # the push's heel lift let go; the toes hang, then flat to land
                ch.update(toe(s, BALL[s] + [0.0, lift, along], heel))
            stance = u < duty
            t = u / duty if stance else (u - duty) / (1 - duty)
            y = -sink * sin(pi * t) ** 1.2 if stance else height * sin(pi * t)
            ch.add('hips', (0.0, y, 0.0))
            ch.add('hips_rot', (lean + (4.0 * sin(pi * t) if stance else -3.0 * sin(pi * t)), 0.0, 0.0))
            life(u, ch, stance, t)
        c.layer(legs)
        a, z = 1, int(np.floor(duty * frames)) - 1
        if z > a:
            c.plant('footL', a, z)
            c.plant('footR', a, z)
        c.mark(footL=0, footR=0)
        return c
    return make


def _walk_life(u, ch, stance, t):
    """The short hops: the head held steady against the bob (it leads with the face), the forelegs bobbing down after each landing and
    swinging up in the air; the chest breathing with each push."""
    land = sin(pi * t) if stance else 0.0
    air = sin(pi * t) if not stance else 0.0
    ch.add('spine', (2.0 * land, 0.0, 0.0))
    ch.add('chest', (3.0 * land - 2.0 * air, 0.0, 0.0))
    ch.add('neck', (-4.0 * land + 2.0 * air, 0.0, 0.0))
    ch.add('head', (-4.0 * land + 3.0 * air, 0.0, 0.0))
    ch.add('jaw', (2.0 + 2.0 * land, 0.0, 0.0))
    ch.add('throat', (2.0 * land, 0.0, 0.0))
    for s in 'LR':
        ch.add('hand' + s, (0.0, -0.03 * land + 0.025 * air, -0.01 * land))
        ch.add('hand' + s + '_rot', (12.0 * land - 6.0 * air, 0.0, 0.0))


def _run_life(u, ch, stance, t):
    """The bounds: the trunk tipped forward over the push and drawn up in the air, the forelegs held in tight to the chest with only a
    little give at each landing, the neck stretched and the head kept level ahead."""
    land = sin(pi * t) if stance else 0.0
    air = sin(pi * t) if not stance else 0.0
    ch.add('spine', (4.0 * land - 3.0 * air, 0.0, 0.0))
    ch.add('chest', (4.0 * land - 3.0 * air, 0.0, 0.0))
    ch.add('neck', (-12.0 - 4.0 * land + 3.0 * air, 0.0, 0.0))
    ch.add('head', (-8.0 - 3.0 * land + 3.0 * air, 0.0, 0.0))
    ch.add('jaw', (6.0 + 4.0 * land, 0.0, 0.0))
    ch.add('throat', (4.0 * land, 0.0, 0.0))
    for s in 'LR':
        ch.add('hand' + s, (0.0, 0.05 - 0.02 * land, -0.03 - 0.01 * land))
        ch.add('hand' + s + '_rot', (30.0 + 8.0 * land, 0.0, 0.0))


walk = hop('walk', 40, 0.7, 0.55, 0.05, 6.0, 0.035, _walk_life)
run = hop('run', 26, 1.75, 0.32, 0.11, 24.0, 0.06, _run_life, fold=(35.0, 50.0))


def turn(sk, mod):
    """Round on the spot to its left in a hop and a pivot (the sheet): it sinks into the knees, the head already turned the way it
    goes, hops with the hind legs together while the ground swings 0.5 rad round under it, lands and settles; the game runs it backward
    for a turn to the right."""
    frames, angle, duty = 34, 0.5, 0.55
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=angle, base=b)

    def legs(f, ch):
        u = (f / frames) % 1.0
        if u < duty:
            t = u / duty
            ang, lift, heel = angle / 2 - angle * t, 0.0, 30.0 * max(0.0, (t - 0.7) / 0.3) ** 1.5
        else:
            t = (u - duty) / (1 - duty)
            ang = hermite(t, -angle / 2, angle / 2, -angle / duty * (1 - duty), -angle / duty * (1 - duty))
            lift, heel = 0.05 * sin(pi * t) ** 1.2, 30.0 * (1 - t) ** 2 + 20.0 * sin(pi * t) * t
        for s in 'LR':
            p = BALL[s]
            q = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1], -p[0] * sin(ang) + p[2] * cos(ang)])  # the ground turned under it
            ch.update(toe(s, q + [0.0, lift, 0.0], heel, np.degrees(ang)))
        stance = u < duty
        y = -0.03 * sin(pi * t) if stance else 0.05 * sin(pi * t)
        ch.add('hips', (0.0, y, 0.0))
        ch.add('hips_rot', (3.0 * sin(pi * t) if stance else 0.0, 0.0, -2.0 * sin(tau * u)))
        ch.add('neck', (0.0, 8.0, 0.0))
        ch.add('head', (-2.0, 14.0 + 3.0 * sin(tau * u), 4.0))  # it looks where it turns
        for s in 'LR':
            ch.add('hand' + s, (0.0, -0.02 * sin(pi * t) if stance else 0.02 * sin(pi * t), 0.0))
    c.layer(legs)
    c.mark(footL=0, footR=0)
    return c


def hooves(mod, sk):
    """A clip's layer that sets each hind leg from its `ball<side>` and `heel<side>` channels, where the clip keys them; `yaw<side>`
    (deg,), if keyed, swings the hoof as it stands round the upright through the middle of the body (the fling turns its rump)."""
    def layer(f, ch):
        for s in 'LR':
            if 'ball' + s in ch or 'heel' + s in ch:
                yaw = float(ch.v('yaw' + s, (0.0,))[0])
                at = qrot(euler(0.0, yaw, 0.0), BALL[s] + ch.v('ball' + s))
                ch.update(toe(s, at, float(ch.v('heel' + s, (0.0,))[0]), yaw))
                if yaw:
                    ch['knee' + s] = qrot(euler(0.0, yaw, 0.0), ch.v('knee' + s))
    return layer


def yxz(q):
    """A turn as the solver's Euler angles (rig.euler: yaw, then pitch, then roll), degrees."""
    m = qmat(q)
    return np.array([np.degrees(np.arcsin(-np.clip(m[1][2], -1.0, 1.0))), np.degrees(np.arctan2(m[0][2], m[2][2])),
                     np.degrees(np.arctan2(m[1][0], m[1][1]))])


def chest_of(mod, sk, ch):
    """The chest's turn and the place of its head in the pose of channels `ch` (the hands play no part in it)."""
    from keykit import Channels
    ci = sk.index('chest')
    rot, pos, _ = mod.solve(sk, Channels({k: np.asarray(v, float) for k, v in ch.items()}))
    wq, wp = sk.world(rot, pos)
    return wq[ci], wp[ci] - qrot(wq[ci], np.asarray(sk.head[ci], float))


def carried(mod, sk, ch):
    """The channels `ch` with each hand, its turn and its elbow's way taken round with the chest from where a key puts them."""
    q, o = chest_of(mod, sk, ch)
    out = dict(ch)
    for s in 'LR':
        out['hand' + s] = o + qrot(q, np.asarray(ch['hand' + s], float))
        out['hand' + s + '_rot'] = yxz(qmul(q, euler(*np.asarray(ch.get('hand' + s + '_rot', (0.0, 0.0, 0.0)), float))))
        out['elbow' + s] = qrot(q, np.asarray(ch['elbow' + s], float))
    return out


def carry(mod, sk):
    """A clip's layer that takes each hand round with the chest: its key is where the wrist would be were the chest at rest, and its
    turn and the elbow's way are the chest's turn on top of its own."""
    def layer(f, ch):
        ch.update(carried(mod, sk, ch))
    return layer


def reachable(mod, sk):
    """A clip's layer that keeps each wrist and hock it sets within its limb's length of the shoulder or hip that carries it, on every
    frame (a body thrown at a point, a body rolled over): met as near as the limb can."""
    lim = mod.limbs(sk)

    def layer(f, ch):
        from keykit import Channels
        trial = Channels({k: np.asarray(v, float) for k, v in ch.items()})
        rot, pos, _ = mod.solve(sk, trial)
        _, wp = sk.world(rot, pos)
        for s in 'LR':
            for target, upper, lower in (('hand' + s, 'arm' + s, 'fore' + s), ('foot' + s, 'thigh' + s, 'shin' + s)):
                root = wp[sk.index(upper)]
                most = 0.985 * (lim.length[upper] + lim.length[lower])
                t = np.asarray(ch.v(target), float)
                d = t - root
                n = float(np.linalg.norm(d))
                if n > most:
                    ch[target] = root + d * (most / n)
    return layer


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak`, a little past rest on the way back, the
    hooves kept where they stand."""
    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        at = lambda k, share: np.asarray(c.base.get(k, 0.0), float) + share * np.asarray(at_peak[k], float)  # noqa: E731
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.2) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        for limb in CONTACTS:
            c.plant(limb, 0, frames)
        return c
    return make


hurt_front = _flinch('hurt_front', 24, 5, hips=(0.0, -0.02, -0.04), hips_rot=(-5, 0, 0), chest=(-6, 0, 0), neck=(-8, 0, 0),
                     head=(-12, 0, 4), jaw=(16, 0, 0), throat=(8, 0, 0), handL=(0.02, 0.05, -0.04), handR=(-0.02, 0.04, -0.05))
hurt_back = _flinch('hurt_back', 24, 5, hips=(0.0, -0.02, 0.03), hips_rot=(6, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(-6, 0, 0),
                    head=(10, 0, 0), jaw=(12, 0, 0), handL=(0.03, -0.02, 0.04), handR=(-0.03, -0.02, 0.04))
hurt_left = _flinch('hurt_left', 24, 5, hips=(-0.03, -0.015, 0.0), hips_rot=(0, -4, -6), chest=(0, -6, -4), neck=(0, -8, 0),
                    head=(-4, -14, -8), jaw=(12, 0, 0), handL=(0.03, 0.04, -0.03))
hurt_right = _flinch('hurt_right', 24, 5, hips=(0.03, -0.015, 0.0), hips_rot=(0, 4, 6), chest=(0, 6, 4), neck=(0, 8, 0),
                     head=(-4, 14, 8), jaw=(12, 0, 0), handR=(-0.03, 0.04, -0.03))


def clips(sk, mod):
    import ghast_blows as blows
    import ghast_fall as fall
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod)]
    carried += [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    carried = [c.layer(carry(mod, sk)) for c in carried]
    out = []
    for make in (*fall.made(), *blows.made()):
        out.append(make(sk, mod).layer(hooves(mod, sk)).layer(carry(mod, sk)).layer(reachable(mod, sk)))
    return carried + out
