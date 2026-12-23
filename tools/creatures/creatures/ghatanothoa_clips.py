"""
Ghatanothoa's clips (docs/creature_models/ghatanothoa.md, Body, contact and motion): how it is carried, how it goes and how it sags after
a blow, once for each phase of its fight (`…@1`, the trunk reared and its four front arms down through the floor). "Slither up from the
depths", "waddle horribly through the world of men": the heap rolls over its skirt from side to side, and the tentacles of the side it has
come off are peeled up, carried on and laid down ahead while those it lies on haul. At rest it breathes, its lids shut and open one at a
time, the ends of its skirt uncurl and feel about, and the trunk's end feels at the air. Its blows are ghatanothoa_blows.py; how it is
struck, falls, comes and changes is ghatanothoa_fall.py.

Channels: ghatanothoa_pose.py. A tentacle's point is where the model stands in the ground, so one that bears keeps its place whatever the
heap does; a loop's ground goes by under it at its stride.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import ghatanothoa_limbs as parts
import ghatanothoa_pose as pose
import hose
from ghatanothoa_trunk import mixed
from hose_keys import UP, heading, hermite, put, ramp, rolled, smooth
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['ghatanothoa']
MOVES = GAME['moves']
CHAIN = ('mass0', 'mass1', 'mass2', 'crown')


def begun(name, frames, stage, plain=False, **more):
    """A clip of phase `stage`, from how it is carried in it (`plain`: one that no other phase has, under its own name: ghatanothoa.py's STAGES)."""
    return Clip(name + (f'@{stage}' if stage and not plain else ''), frames, base=pose.base(stage), **more)


def home(name, stage=0):
    """A tentacle's place as it is carried."""
    return {k: np.atleast_1d(np.asarray(v, float)) for k, v in pose.carried(name, stage).items()}


def swollen(ch, bone, by):
    """A bone's swell multiplied by `by` (three, or one for every way)."""
    ch['scale_' + bone] = np.asarray(ch.get('scale_' + bone, (1.0, 1.0, 1.0)), float) * np.asarray(by, float)


# --- what never rests ---

def alive(c, seed=0.0, breath=1.0, beats=2, stir=1.0, eyes=1.0):
    """The small life laid over a clip: the breath going up through the heap mass by mass and out into its flanks, each eye on its own errand,
    the trunk's end feeling at the air. A clip that is no loop takes it up from how it is carried and gives it back."""
    n = float(c.frames)
    whole = (lambda f: 1.0) if c.loop else lambda f: ramp(f, 0, 12) * (1.0 - ramp(f, c.frames - 12, c.frames))

    def layer(f, ch):
        u, much = f / n, whole(f)
        w = lambda b, s, **k: much * wander(u, b, seed + s, **k)  # noqa: E731
        for i, (m, wide, tall, lift) in enumerate((('mass0', 0.012, 0.006, 0.0), ('mass1', 0.020, 0.012, 0.030), ('mass2', 0.024, 0.022, 0.050), ('crown', 0.020, 0.030, 0.050))):
            b = breath * w(beats, -0.45 * i, uneven=0.12)
            swollen(ch, m, (1 + wide * b, 1 + tall * b, 1 + wide * b))
            ch.add(m, (0.0, lift * b, 0.0))
        for i, s in enumerate('LR'):
            for k in range(4):
                ch.add(f'swell{s}{k}', 0.11 * breath * w(beats, -0.8 - 0.5 * k - 0.35 * i, uneven=0.12))
        for i, s in enumerate(pose.EYES):
            ch.add('gaze' + s, eyes * np.array([2.2 * w(beats + 1, 3.0 + 2.1 * i, uneven=0.5), 5.0 * w(beats, 5.0 + 1.3 * i, uneven=0.6)]))
        ch.add('trunk_end', stir * np.array([5.0 * w(beats + 1, 1.7), 8.0 * w(beats, 2.9, uneven=0.4)]))
    return c.layer(layer)


def shut(ch, i, k):
    """The lids of its eye `i` (its left, the middle, its right) brought together, `k` of the way (0..1)."""
    for name, most in (('lids', 1.0), ('lows', 1.0)):
        v = np.array(ch[name], float)
        v[i] += (most - v[i]) * k
        ch[name] = v


def blinks(c, times, down=16, held=10, up=44):
    """One eye at a time shut and opened again: `times` [(frame, eye)]; heavy lids, quick to fall and slow to lift."""
    def layer(f, ch):
        for at, i in times:
            for t in (f - at, f - at + (c.frames if c.loop else 0)):
                if 0 < t < down + held + up:
                    shut(ch, i, smooth(t / down) if t < down else 1.0 if t < down + held else 1.0 - smooth((t - down - held) / up))
    c.layer(layer)
    c.mark(snd_lid=sorted(at + down - 2 for at, _ in times))
    return c


# --- at rest ---

FEELS = {'skirtL2': (0.05, 0.36, 2.0), 'rootR1': (0.30, 0.62, 1.7), 'skirtR4': (0.46, 0.76, 2.2), 'rootL2': (0.66, 0.98, 1.8), 'skirtR1': (0.84, 1.16, 1.9), 'skirtL5': (0.20, 0.52, 2.1)}  # when in its idle each end is off the stones, and how far it rolls up (radians a metre)


def feeling(name, u, curl, to):
    """A tentacle's end at `u` of the idle: uncurled along the stones, lifted off them to the air, laid again and curled again. None when it is
    not its turn."""
    a, b, high = FEELS[name]
    w = ((u - a) % 1.0) / (b - a)
    if w >= 1.0:
        return None
    if w < 0.24 or w > 0.78:
        k = 1.0 - smooth(w / 0.24) if w < 0.24 else smooth((w - 0.78) / 0.22)
        return dict(curl=(curl[0] * k, curl[1] * k))
    r = max(0.0, sin(pi * (w - 0.24) / 0.54)) ** 1.4
    return dict(curl=(0.10 * high * r, high * r * (0.55 + 0.12 * sin(tau * 1.5 * w))), up=np.cross(np.asarray(to, float), UP))


def lies_on(c, stage, much=1.0):
    """The ends of its skirt while it stays where it is: each uncurls and curls on an errand of its own, a few lifted to feel the air; what has
    gone down through the floor works there."""
    n = float(c.frames)

    def layer(f, ch):
        u = f / n
        for i, a in enumerate(parts.NAMES):
            if stage and a in parts.ROOTS:
                b = parts.bearing(a)
                w, v = wander(u, 2, 1.9 * i), wander(u, 1, 2.7 * i + 0.8)
                ch[a + '_at'] = ch[a + '_at'] + 0.016 * much * w
                ch[a + '_bow'] = hose.unit(parts.polar(b + 16.0 * much * v, 0.40 + 0.10 * much * w, 0.92))
                continue
            k = (0.5 - 0.5 * cos(tau * ((u + 0.137 * i * (1 + i % 2)) % 1.0))) ** 2
            curl = np.asarray(ch[a + '_curl'], float)
            slack = (curl[0] * (1 - 0.30 * much * k), curl[1] * (1.0 - much * (0.50 * k - 0.10 * wander(u, 3, 1.9 * i))))
            put(ch, a, **((feeling(a, u, slack, ch[a + '_to']) if a in FEELS and much > 0.6 else None) or dict(curl=slack)))
    return c.layer(layer)


def idle(stage):
    """It broods: the weight goes slowly over and back, the lids shut and open one at a time, and the trunk's end feels at the air."""
    n = 320
    c = begun('idle', n, stage, loop=True)

    def layer(f, ch):
        u = f / n
        sway = wander(u, 1, 0.0, uneven=0.2)
        for i, m in enumerate(('body',) + CHAIN):
            w = wander(u, 1, -0.35 * i, uneven=0.2)
            ch.add(m, (0.055 * w, 0.0, 0.03 * wander(u, 2, 1.1 - 0.4 * i)))
            ch.add(m + '_rot', (0.35 * wander(u, 2, 0.4 - 0.4 * i), 0.5 * wander(u, 1, 1.3 - 0.4 * i), -0.45 * w))
        ch.add('face_rot', (0.8 * wander(u, 2, 2.0), 1.6 * wander(u, 1, 2.2), 0.8 * sway))
        ch.add('gaze', (2.0 * wander(u, 2, 0.9), 9.0 * wander(u, 1, 2.0, uneven=0.4)))
        if stage:
            ch.add('trunk_sway', (3.0 * wander(u, 2, 0.6), 7.0 * wander(u, 1, 1.1)))
            ch.add('trunk_wave', (3.0, 2.5, 2.0 * u))
            ch.add('trunk_end', (12.0 * wander(u, 2, 2.2), 16.0 * wander(u, 2, 0.3)))
        else:
            ch.add('trunk_end', (10.0 * wander(u, 2, 2.2), 11.0 * wander(u, 2, 0.3)))
        swollen(ch, 'lip', np.full(3, 1.0 + 0.09 * wander(u, 3, 0.7)))
        ch.add('lip_rot', (5.0 * wander(u, 3, 1.9), 5.0 * wander(u, 2, 0.2), 0.0))
    c.layer(layer)
    lies_on(c, stage)
    blinks(c, [(26, 0), (138, 2), (226, 1)])
    return alive(c, 0.0, beats=2)


# --- going ---

STRIDE, BEARS, LAG = 5.5, 0.56, 0.05  # metres of ground to a waddle, the share of it a tentacle bears for, and how long after the one before it on its side each lifts
WAY = {  # by its place from the front back: how far aside it bears and how far ahead at the middle of it, the share of its length to there, where its end trails (degrees out), how high it is carried
    0: (2.90, 7.00, 0.55, 42.0, 1.25), 1: (4.6, 5.10, 0.48, 51.0, 1.15), 2: (5.95, 3.50, 0.45, 74.0, 1.0), 3: (6.55, 1.40, 0.43, 95.0, 0.95),
    4: (6.55, -1.10, 0.43, 118.0, 0.95), 5: (5.65, -3.50, 0.44, 137.0, 0.95), 6: (4.1, -5.45, 0.46, 156.0, 0.85), 7: (1.75, -6.75, 0.50, 172.0, 0.6),
}
ROLL = 1.15  # radians a metre an end is rolled up at its tip while it is carried


def leant(name, p, up=0.74):
    """The way a tentacle's slack is thrown for the point it bears on: toward it, and `up`."""
    ahead = hose.unit((np.asarray(p, float) - parts.root(name)) * [1.0, 0.0, 1.0])
    way = hose.unit(0.55 * ahead + 0.45 * parts.polar(parts.bearing(name), 1.0))
    return hose.unit(0.68 * way + up * UP)


def lying(name, x, z, at, tail, curl=None):
    """A tentacle bearing on the ground `x` metres out on its own side and `z` ahead, by `at` of its length, its end lying on toward `tail`
    (degrees out from ahead) and curled."""
    s = parts.side(name)
    c = pose.TAILS if parts.number(name) == 7 else pose.STAND[2]
    p = np.array([s * x, float(parts.girth(name, at)), z])
    return dict(p=p, to=heading(s * tail), at=at, curl=c if curl is None else curl, up=UP * s, lie=1.0, roll=0.0, loose=pose.LOOSE, bow=leant(name, p))


def over(name, p):
    """The same for one that goes down through the floor there: over the top."""
    return hose.unit(0.4 * leant(name, p) * [1.0, 0.0, 1.0] + 0.92 * UP)


def in_floor(name, x, z, at=None):
    """One of the front four gone down through the floor there."""
    s, h = parts.side(name), home(name, 1)
    p = np.array([s * x, 0.0, z])
    b = float(np.degrees(np.arctan2(p[0], p[2])))
    return {**h, 'p': p, 'to': hose.unit(parts.polar(b, pose.SUNK[2], -1.0)), 'at': np.ravel(h['at'] if at is None else at), 'bow': over(name, p)}


def laid(name, v, at, rolls=1.0):
    """A tentacle just set down, `v` of the way (0..1) to lying as `at` has it: its end (rolled up by `rolls`) unrolls along the ground, then
    takes hold."""
    s = parts.side(name)
    unrolling = 1.0 - min(1.0, v / 0.42)
    if unrolling > 0.0:
        return dict(at, curl=(0.05, 0.05 + ROLL * rolls * unrolling ** 1.5), up=np.cross(np.asarray(at['to'], float), UP))
    k = smooth((v - 0.42) / 0.58)
    c = np.asarray(at['curl'], float)
    return dict(at, curl=(c[0] * k, c[1] * k), up=UP * s)


def carry(name, v, a, b, lift, m0=(0.0, 0.0, 0.0), m1=(0.0, 0.0, 0.0), drag=24.0, rolls=1.0):
    """A tentacle on its way from where it lay (`a`) to where it will lie (`b`), `v` of the way: peeled up from its root with its end left
    trailing on the stones, half rolled as it comes over (`lift` metres high) and unrolling as it comes down. `m0`, `m1`: how it was going
    when it left and goes when it lands, a whole way's worth."""
    s = parts.side(name)
    pa, pb = np.asarray(a['p'], float), np.asarray(b['p'], float)
    p = np.array([hermite(v, pa[i], pb[i], m0[i], m1[i]) for i in range(3)]) + [0.0, lift * sin(pi * v ** 0.86) ** 1.2, 0.0]
    at = float(np.ravel(a['at'])[0] + (np.ravel(b['at'])[0] - np.ravel(a['at'])[0]) * smooth(v))
    ta, tb = (np.degrees(np.arctan2(t[0] * s, t[2])) for t in (np.asarray(a['to'], float), np.asarray(b['to'], float)))
    turn = ta + (tb - ta) * smooth(v) + drag * sin(pi * min(1.0, v / 0.75)) ** 2  # (what is not held trails)
    free = (1.0 - at) * parts.length(name)
    droop = np.degrees(np.arcsin(np.clip((p[1] - 0.12) / max(0.8 * free, 0.2), 0.0, 0.8)))  # (its end still on the stones)
    pitch = -droop * (1.0 - smooth((v - 0.30) / 0.35)) + 8.0 * sin(pi * max(0.0, (v - 0.62) / 0.38))
    off, r = 1.0 - smooth(v / 0.26), smooth((v - 0.30) / 0.45)
    if off > 0.0:
        c = np.asarray(a['curl'], float)
        curl, up = (c[0] * off, c[1] * off), a['up']
    else:
        curl, up = (0.05 + 0.25 * r * (1.0 - smooth((v - 0.8) / 0.2)), 0.05 + ROLL * rolls * r), rolled(s * turn)
    bow = leant(name, p)
    for q, k in ((a, 1.0 - smooth(v / 0.3)), (b, smooth((v - 0.7) / 0.3))):  # (it leaves the heap as it did lying, and as it will)
        bow = hose.unit((1.0 - k) * bow + k * np.asarray(q['bow'], float))
    return dict(p=p, to=heading(s * turn, pitch), at=at, curl=curl, up=up, lie=max(1.0 - v / 0.25, smooth((v - 0.72) / 0.28), 0.0), roll=0.0, bow=bow)


def stitch(name, v, a, b, lift=3.0, swing=1.0):
    """One of the front four drawn up out of the floor at `a` and put down through it at `b`: up along its own hole, its end out last (thrown
    out level by a `swing` of 1), over, and in again point first."""
    pa, pb = np.asarray(a['p'], float), np.asarray(b['p'], float)
    k = smooth((v - 0.22) / 0.56)
    p = pa + (pb - pa) * k + [0.0, lift * sin(pi * v) ** 0.9, 0.0]
    out = swing * smooth(v / 0.42) * (1.0 - smooth((v - 0.56) / 0.36))  # (how far its end has swung up from pointing down)
    b_ = float(np.degrees(np.arctan2(p[0], p[2])))
    pitch = np.degrees(np.arctan2(1.0, pose.SUNK[2])) * (1.0 - out) + 14.0 * out
    bow = hose.unit((1 - k) * np.asarray(a['bow'], float) + k * np.asarray(b['bow'], float))
    at = float(np.ravel(a['at'])[0] + (np.ravel(b['at'])[0] - np.ravel(a['at'])[0]) * k)
    return dict(p=p, to=heading(b_, -pitch), at=at, curl=(0.10 * out, 0.62 * out), up=rolled(b_), lie=0.0, roll=0.0, loose=pose.ARCHED + (pose.LOOSE - pose.ARCHED) * smooth(2.0 * out), bow=bow)


def tread(name, u, stage, stride, speed=1.0):
    """A tentacle at `u` of its own step (0 when it comes down): it bears for BEARS of it, its point going back under the heap with the
    ground, and is then carried forward again."""
    x, z, at, tail, lift = WAY[parts.number(name)]
    half = 0.5 * stride * BEARS
    there = (lambda d: in_floor(name, x, z + d)) if stage and name in parts.ROOTS else lambda d: lying(name, x, z + d, at, tail)
    if u < BEARS:
        v = u / BEARS
        pose_ = there(half - 2.0 * half * v)
        return pose_ if stage and name in parts.ROOTS else laid(name, v / 0.45, pose_)
    v = (u - BEARS) / (1.0 - BEARS)
    m = -stride * (1.0 - BEARS)
    if stage and name in parts.ROOTS:
        a, b = there(-half), there(half)
        return stitch(name, v, {**a, 'p': a['p'] + [0.0, 0.0, m * min(v, 0.22)]}, {**b, 'p': b['p'] - [0.0, 0.0, m * (1.0 - max(v, 0.78))]})
    return carry(name, v, there(-half), there(half), lift * speed, (0.0, 0.0, 0.7 * m), (0.0, 0.0, 0.6 * m))


def gait(name, stage, n, stride, amp):
    """A going loop of `n` frames, `stride` metres to a cycle; `amp`: how much the heap is thrown about by it."""
    c = begun(name, n, stage, loop=True, stride=stride)

    def layer(f, ch):
        u = f / n
        one, two = (lambda d: cos(tau * (u - d))), (lambda d: cos(tau * (2 * u - d)))
        for i, m in enumerate(('body',) + CHAIN):  # the weight goes over to its right while the left side is carried on; each mass a little after the one under it
            late, k = 0.045 * i, (1.0, 0.45, 0.45, 0.42, 0.40)[i]
            ch.add(m, amp * k * np.array([-0.34 * one(0.36 + late), 0.10 * two(0.55 + late) if i < 2 else 0.05 * two(0.55 + late), 0.16 * two(0.20 + late)]))
            ch.add(m + '_rot', amp * k * np.array([1.5 * two(0.05 + late), 4.2 * one(0.07 + late), 3.4 * one(0.32 + late)]))
        swollen(ch, 'mass0', (1 + 0.020 * amp * two(0.75), 1 - 0.030 * amp * two(0.75), 1 + 0.020 * amp * two(0.75)))
        swollen(ch, 'mass1', (1 + 0.016 * amp * two(0.85), 1 - 0.022 * amp * two(0.85), 1 + 0.016 * amp * two(0.85)))
        for s, sign in (('L', 1.0), ('R', -1.0)):
            for k in range(4):  # the flank it lies on bulges, front to back, low before high
                ch.add(f'swell{s}{k}', amp * (0.10 - 0.36 * sign * one(0.36 + 0.10 * (k // 2) + 0.05 * (k % 2))))
        ch.add('face_rot', amp * np.array([-1.6 * two(0.10), -5.2 * one(0.13), -4.6 * one(0.38)]))  # (its look kept on what it goes toward)
        ch.add('face', (0.0, 0.05 * amp * two(0.7), 0.0))
        if stage:  # the trunk rides it as a tree rides a landslip, its end last
            ch.add('trunk_sway', amp * np.array([3.0 * two(0.45), 8.0 * one(0.36 + 0.16)]))
            ch.add('trunk_end', amp * np.array([6.0 * two(0.75), 12.0 * one(0.36 + 0.30)]))
        else:
            ch.add('trunk_end', amp * np.array([4.0 * two(0.55), 7.0 * one(0.36 + 0.20)]))
        for a in parts.NAMES:
            down = (BEARS_AT[a] + LAG * parts.number(a)) % 1.0
            put(ch, a, **tread(a, (u - down) % 1.0, stage, stride, 1.0))
    c.layer(layer)
    c.mark(snd_grind=[int(n * 0.10), int(n * 0.60)], snd_suck=[int(n * 0.02), int(n * 0.52)])
    return c


BEARS_AT = {a: 0.44 if parts.side(a) > 0 else 0.94 for a in parts.NAMES}  # when in a waddle the first of each side comes down


def walk(stage):
    """At its metre and a half a second: 5.5 metres to a waddle of 222 frames, the natural time of a body its size."""
    return alive(gait('walk', stage, 222, STRIDE, 1.0), 0.3, 0.6, beats=2, stir=0.5, eyes=0.5)


def run(stage):
    """Driven on faster than it goes of itself."""
    return alive(gait('run', stage, 150, 5.2, 1.2), 0.9, 0.4, beats=1, stir=0.5, eyes=0.4)


def turned(at, angle):
    """A tentacle's place with the ground turned `angle` radians under it."""
    c, n = cos(angle), sin(angle)
    way = lambda v: np.array([v[0] * c + v[2] * n, v[1], -v[0] * n + v[2] * c])  # noqa: E731
    return {**at, 'p': way(np.asarray(at['p'], float)), 'to': way(np.asarray(at['to'], float))}


TURN = 216, 1.4, 0.42  # the turning loop: its frames, the radians it turns in them, and the share of a step a tentacle bears for
STITCH = 2.4, 0.45  # and how high one that is down through the floor is lifted in it, and how far its end is thrown out


def turn(stage):
    """Round on the spot to its left (the game runs it backward to its right): the skirt walks round under it, the lift going from one
    tentacle to the next in two waves, and the heap is dragged after, mass by mass."""
    n, angle, bears = TURN
    c = begun('turn', n, stage, loop=True, stride=angle)
    ring = sorted(parts.NAMES, key=parts.bearing)
    half = 0.25 * angle * bears  # (two steps a cycle)

    def place(a, u):
        sunk = stage and a in parts.ROOTS
        h = home(a, stage)
        if not sunk:
            h['curl'] = 0.6 * h['curl']
        v = (2.0 * u + 2.0 * ring.index(a) / len(ring)) % 1.0  # (each into the room its neighbour has just left)
        if v < bears:
            q = turned(h, half - 2 * half * v / bears)
            return {**q, 'bow': over(a, q['p'])} if sunk else {**laid(a, 1.7 * v / bears, q, 0.4), 'bow': leant(a, q['p'])}
        w = (v - bears) / (1.0 - bears)
        return stitch(a, w, turned(h, -half), turned(h, half), *STITCH) if sunk else carry(a, w, turned(h, -half), turned(h, half), 0.7, drag=5.0, rolls=0.4)

    def layer(f, ch):
        u = f / n
        a2 = tau * 2 * u
        for a in parts.NAMES:
            put(ch, a, **place(a, u))
        for i, m in enumerate(('body',) + CHAIN):
            late = 0.55 * i
            ch.add(m, (0.05 * cos(a2 - 1.2 - late), 0.02 * cos(2 * a2 - late), 0.05 * sin(a2 - 1.2 - late)))
            ch.add(m + '_rot', (0.7 * sin(a2 - 1.2 - late), 2.0 * sin(a2 - 0.4 - late), 0.7 * cos(a2 - 1.2 - late)))
        ch.add('face_rot', (0.0, -2.5 * sin(a2 - 1.2), 0.0))
        for s, o in (('L', 0.0), ('R', pi)):
            for k in range(4):
                ch.add(f'swell{s}{k}', 0.20 * cos(a2 - 1.2 - o - 0.8 * (k // 2) - 0.5 * (k % 2)))
        if stage:
            ch.add('trunk_sway', (2.0 * sin(a2), 6.0 * sin(a2 - 1.8)))
        ch.add('trunk_end', (3.0 * sin(a2 - 0.6), 7.0 * sin(a2 - 2.4)))
    c.layer(layer)
    c.mark(snd_grind=[20, 128])
    return alive(c, 0.4, 0.6, beats=2, stir=0.6, eyes=0.6)


# --- sagged ---

def sag(ch, k, stage):
    """The heap let down `k` of the way (0..1) into the slump it recovers in: the masses settle one into another and spread, the face slides down
    its front till the eyes are at a man's height, and the skirt is pushed out flat all round it; the trunk comes down with it."""
    for m, drop, wide, tall in (('body', 0.0, 0.085, 0.0), ('mass0', -0.55, 0.115, -0.16), ('mass1', -0.95, 0.105, -0.15), ('mass2', -0.75, 0.06, -0.12), ('crown', -0.45, 0.03, -0.10)):
        ch.add(m, (0.0, drop * k, 0.0))
        swollen(ch, m, (1 + wide * k, 1 + tall * k, 1 + wide * k))
    for s in 'LR':
        for i, far in enumerate((0.55, 0.30, 0.60, 0.35)):
            ch.add(f'swell{s}{i}', far * k)
    ch.add('mass1_rot', (3.5 * k, 0.0, 0.0))
    ch.add('mass2_rot', (3.0 * k, 0.0, 0.0))
    ch.add('face', (0.0, -0.85 * k, 0.62 * k))
    ch.add('face_rot', (4.0 * k, 0.0, 0.0))
    for a in parts.NAMES:
        b = parts.bearing(a)
        ch.add(a + '_root', parts.polar(b, 0.42 * k, -(0.68 if a in parts.ROOTS else 0.35) * k))  # (its face comes to rest on the four before it)
        if stage and a in parts.ROOTS:
            ch[a] = ch.v(a) + parts.polar(b, 0.25 * k)
            ch[a + '_at'] = ch[a + '_at'] - 0.13 * k  # (their loops let down into the floor, out from under its face)
            continue
        ch[a] = ch.v(a) + parts.polar(b, 0.62 * k)
        ch[a + '_curl'] = ch.v(a + '_curl') * [1.0 - 0.35 * k, 1.0 - 0.45 * k] if len(np.ravel(ch[a + '_curl'])) == 2 else ch[a + '_curl']


def stoop(stage):
    """Spent (systems/hurt.ts: the mix after each of its blows, while it recovers): the whole hill slumped and spread, heaving for breath, its
    lids half down, the trunk hung before it with its mouth within a blade's reach."""
    n = 132
    c = begun('stoop', n, stage, loop=True)

    def layer(f, ch):
        u = f / n
        sag(ch, 1.0, stage)
        b = wander(u, 1, 0.0, uneven=0.10)
        ch.add('mass1', (0.0, 0.10 * b, 0.0))
        ch.add('mass2', (0.0, 0.08 * wander(u, 1, -0.4, uneven=0.10), 0.0))
        ch.add('face', (0.0, -0.05 * b, 0.03 * b))
        ch['lids'] = np.array([0.46, 0.55, 0.44]) + 0.05 * np.array([wander(u, 1, 0.3), wander(u, 1, 1.4), wander(u, 1, 2.6)])
        ch['lows'] = np.array([0.22, 0.26, 0.20])
        ch['gaze'] = np.array([-2.0, 0.0])
        if stage:
            ch['trunk'] = mixed(('stoop', 1.0))
            ch.add('trunk_sway', (1.6 * wander(u, 1, 0.8), 3.0 * wander(u, 1, 2.0)))
        ch.add('trunk_end', (4.0 * wander(u, 1, 1.4), 6.0 * wander(u, 1, 2.7)))
        swollen(ch, 'lip', np.full(3, 1.0 + 0.08 * wander(u, 1, 0.9)))
    c.layer(layer)
    lies_on(c, stage, 0.5)
    c.mark(down=[42], up=[60])  # (frames: its face comes down 2.35 m, which falling free would take 41)
    return alive(c, 0.8, 1.7, beats=1, stir=0.4, eyes=0.5)


def ends(c, at=None):
    """A clip that starts and ends as it is carried: every channel keyed so, there."""
    for f in (0, c.frames) if at is None else at:
        c.key(f, **dict(c.base))
    return c


def clips():
    import ghatanothoa_blows as blows
    import ghatanothoa_fall as fall
    return [make(stage) for stage in (0, 1) for make in (idle, walk, run, turn, stoop)] + fall.clips() + blows.clips()
