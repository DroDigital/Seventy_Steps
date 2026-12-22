"""
How the Great One stands: on the balls of its bare feet, always, as the dancer it was made from does (docs/creature_models/great_ones.md). So a
foot is keyed by the print of its ball, and never by its heel. The channels, for a side L or R:

    print<s> (3,)    where the ball of the foot is, metres (y: how far it is off the ground)
    yaw<s> (1,)      which way it points, degrees, + to its left
    tip<s> (1,)      how much further the heel is raised over the ball than it always is, degrees; the toes stay flat on the ground under it,
                     and off the ground point with it; less than nothing lets the heel down
    bow<s> (2,)      the knee's way: how far out to its side, how far up (the way ahead is 1)

    set_down(sk, mod, ch)    the ankles and the toes for these, and the hips let down where a leg on the ground could not reach
    stepped(c, s, steps)     a foot that steps: [(leaves, lands, place, yaw, how high)], the ground carried back under it (`carry`)
    borne(c, s, keys)        a foot that goes through the air, and stands only where a key puts it down
    gait(name, ...)          a walk or a run stepped by the ground it covers: each foot a Tread
    turn(name, ...)          a turn on the spot to its left, by the angle it goes round
"""

from __future__ import annotations

from dataclasses import dataclass
from math import cos, pi, radians, sin

import numpy as np

from keykit import EASE, Clip
from rig import euler, qrot

LEAST = -26.0  # past this a heel would go into the ground
MOST = 0.988  # how much of its length a leg may be stretched to
_ARMS = {}


def _arm(mod, s):
    """From the ball of a foot to its ankle, as made."""
    if s not in _ARMS:
        m = np.array([1.0 if s == 'L' else -1.0, 1.0, 1.0])
        ball, ankle = np.array(mod.ANCHORS['ballL'][1]) * m, np.array(mod.J['ankle']) * m
        _ARMS[s] = ankle - ball
    return _ARMS[s]


def set_down(sk, mod, ch):
    low, leg = 0.0, float(np.linalg.norm(np.subtract(mod.J['thigh'], mod.J['knee'])) + np.linalg.norm(np.subtract(mod.J['knee'], mod.J['ankle'])))
    hips = sk.head[sk.index('hips')] + ch.v('hips')
    turn = euler(*ch.v('hips_rot'))
    for s, m in (('L', 1.0), ('R', -1.0)):
        at, yaw = np.array(ch.v('print' + s), float), float(ch.v('yaw' + s)[0])
        tip = max(float(ch.v('tip' + s)[0]), LEAST)
        ankle = at + qrot(euler(tip, yaw, 0.0), _arm(mod, s))
        down = min(1.0, max(0.0, 1.0 - at[1] / 0.12))
        joint = hips + qrot(turn, np.array(mod.J['thigh']) * [m, 1.0, 1.0] - sk.head[sk.index('hips')])
        to = joint - ankle
        far = float(np.linalg.norm(to))
        if far > MOST * leg and down < 1.0:  # (in the air it is drawn after the body, no further off than the leg is long)
            ankle = ankle + to * (1.0 - MOST * leg / far) * (1.0 - down)
            to = joint - ankle
        ch['foot' + s], ch['foot' + s + '_rot'] = ankle, (tip, yaw, 0.0)
        ch['toe' + s] = np.array([tip * down])
        out, up = (float(v) for v in ch.v('bow' + s, (0.0, 0.0)))
        a = np.radians(yaw)
        ch['knee' + s] = np.array([np.sin(a) + m * out * np.cos(a), up, np.cos(a) - m * out * np.sin(a)])
        flat = float(np.hypot(to[0], to[2]))
        reach = np.sqrt(max((MOST * leg) ** 2 - flat ** 2, 0.01))
        low = max(low, (to[1] - reach) * down)
    if low > 0.0:
        ch.add('hips', (0.0, -low, 0.0))


def _smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def _hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def carried(carry):
    """How far ahead the simulation has carried it by frame f of a move: `carry` its (window, distance), or None."""
    if carry is None:
        return lambda f: 0.0
    (a, b), far = carry
    return lambda f: far * min(1.0, max(0.0, (f - a) / (b - a)))


@dataclass
class Step:
    leaves: float
    lands: float
    place: tuple  # (x, z) of the ground as it lies when the clip begins
    yaw: object  # degrees, or of the frame (a foot that turns on its ball with the body)
    high: float = 0.10  # how high its ball goes between, where nothing else is said
    via: tuple = ()  # or where it goes through the air: (frame, (x, y, z) as the model stands, yaw, tip, ease)
    ease: str = 'smooth'  # and how it comes down from there
    way: object = None  # where the body turns as it steps, how far round it is by frame f (great_ones_ways.turning): `via` goes round with it
    down: float = 0.0  # its heel's height as it comes down, past what it always is, degrees (less than nothing: the whole foot stamped)


def _round(place, yaw):
    """A place turned about the plumb through the middle of it, + to its left."""
    return qrot(euler(0.0, yaw, 0.0), np.asarray(place, float))


def _between(keys, f):
    """A foot's place, yaw and tip at frame f of [(frame, place, yaw, tip, ease)]."""
    for (f0, p0, y0, t0, _), (f1, p1, y1, t1, ease) in zip(keys, keys[1:]):
        if f <= f1:
            k = EASE[ease](max(0.0, f - f0) / (f1 - f0))
            return tuple(np.asarray(u, float) + (np.asarray(v, float) - np.asarray(u, float)) * k for u, v in ((p0, p1), (y0, y1), (t0, t1)))
    return tuple(np.asarray(v, float) for v in keys[-1][1:4])


def _flown(step, f, start, end, stood, lands):
    """A foot's place, yaw and tip in the air by its step's own way (`via`)."""
    way = step.way or (lambda f_: 0.0)
    a, b, now = way(step.leaves), way(step.lands), way(f)
    keys = [(step.leaves, _round(start, -a), stood - a, 0.0, 'linear'), *step.via, (step.lands, _round(end, -b), lands - b, step.down, step.ease)]
    at, yaw, tip = _between(keys, f)
    return _round(at, now), float(yaw) + now, float(tip)


def stepped(c, s, steps, carry=None, hang=34.0, plant=True):
    """The `s` foot stepping, over whatever the clip keys: by each Step (or the tuple of one) it leaves the ground, goes off its toes, hangs
    from the ankle and comes down on its ball. Between its steps it stays where it was put, the ground going back under a body that is
    carried."""
    home, stood = np.array(c.base['print' + s], float), float(c.base['yaw' + s][0])
    go = carried(carry)
    steps = [k if isinstance(k, Step) else Step(*k) for k in steps]
    told = lambda yaw, f: float(yaw(f)) if callable(yaw) else float(yaw)  # noqa: E731

    def layer(f, ch):
        at, yaw, tip, held = home.copy(), (lambda f_: stood), 0.0, go(f)
        for step in steps:
            to = np.array([step.place[0], 0.0, step.place[1]])
            if f >= step.lands:
                at, yaw, tip = to, (lambda f_, w=step.yaw: told(w, f_)), step.down * _smooth(1.0 - (f - step.lands - 6) / 16.0)
                continue
            if f > step.leaves:
                y0, y1 = yaw(step.leaves), told(step.yaw, step.lands)
                if step.via:
                    at, turn_, tip = _flown(step, f, at - [0.0, 0.0, go(step.leaves)], to - [0.0, 0.0, go(step.lands)], y0, y1)
                    yaw, tip, held = (lambda f_, v=float(turn_): v), float(tip), 0.0
                    break
                u = (f - step.leaves) / (step.lands - step.leaves)
                k = _smooth(u)
                at = at + (to - at) * k + [0.0, step.high * sin(pi * u) ** 1.2, 0.0]
                yaw = lambda f_, v=y0 + (y1 - y0) * k: v
                tip = hang * sin(pi * min(1.0, u * 1.12)) * min(1.0, step.high / 0.10)
            break
        ch.add('print' + s, at - home - [0.0, 0.0, held])
        ch.add('yaw' + s, (yaw(f) - stood,))
        ch.add('tip' + s, (tip,))
    c.layer(layer)
    if plant:
        w0, w1 = carry[0] if carry else (c.frames, c.frames)
        down = 0
        for leaves in [*(k.leaves for k in steps), c.frames]:
            for a, b in ((down, min(leaves, w0)), (max(down, w1), leaves)):  # (what it is held to while nothing carries it)
                if b > a + 2:
                    c.plant('ball' + s, a, b)
            down = next((k.lands for k in steps if k.leaves == leaves), c.frames) + 1
    return c


def borne(c, s, keys, way=None):
    """The `s` foot through the air from where it is carried and back there: [(frame, (x, y, z), yaw, tip, ease)] as the body stands, `way(f)`
    how far round it has turned. A clip that begins or ends otherwise keys its first frame or its last too."""
    b = c.base
    home = np.array(b['print' + s], float), float(b['yaw' + s][0]), float(b['tip' + s][0])
    keys = list(keys)
    if keys[0][0] > 0:
        keys.insert(0, (0, *home, 'linear'))
    if keys[-1][0] < c.frames:
        keys.append((c.frames, *home, 'smooth'))

    def layer(f, ch):
        at, yaw, tip = _between(keys, f)
        now = way(f) if way else 0.0
        ch['print' + s], ch['yaw' + s], ch['tip' + s] = _round(at, now), np.array([float(yaw) + now]), np.array([float(tip)])
    c.layer(layer)
    return c


@dataclass
class Tread:
    phase: float  # when in the cycle its ball comes down
    duty: float  # the share of the cycle it is on the ground
    lift: float  # how high its ball swings, metres
    ahead: float = 0.0  # how far ahead of the hips the middle of its stance lies
    line: float = 0.0  # 0..1: how far in toward the middle line it treads
    strike: float = 18.0  # its heel's height over the ball, past what it always is, as it comes down, degrees
    low: float = -6.0  # as the weight goes over it
    push: float = 32.0  # as it leaves
    hang: float = 44.0  # and its toes hung down in the air
    yaw: float = 0.0


def _tread(t, u, stride, home):
    """A ball's place, its foot's `tip`, and its share of its swing (or -1 on the ground), at phase u of a cycle."""
    u = (u - t.phase) % 1.0
    half = stride * t.duty / 2
    x, z = home[0] * (1.0 - t.line), t.ahead
    if u < t.duty:
        s = u / t.duty
        tip = t.strike + (t.low - t.strike) * _smooth(s / 0.40) + (t.push - t.low) * _smooth((s - 0.48) / 0.52)
        return np.array([x, 0.0, z + half - 2 * half * s]), tip, -1.0
    s = (u - t.duty) / (1 - t.duty)
    pace = -2 * half / t.duty * (1 - t.duty)
    along = _hermite(s, -half, half, pace, pace)
    tip = t.push + (t.hang - t.push) * _smooth(s / 0.35) + (t.strike - t.hang) * _smooth((s - 0.55) / 0.45)
    return np.array([x, t.lift * sin(pi * s) ** 1.15, z + along]), tip, s


def gait(name, frames, stride, treads, carriage):
    """A cycle of its feet stepped by the ground it covers (`stride` metres a cycle), `carriage(u, ch, swing)` the rest of it (`swing`: each
    foot's share of its swing, or -1 on the ground)."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=mod.base(sk))

        def layer(f, ch):
            swing = {}
            for s, t in treads.items():
                ch['print' + s], tip, swing[s] = _tread(t, f / frames, stride, c.base['print' + s])
                ch['tip' + s], ch['yaw' + s] = np.array([tip]), np.array([t.yaw])
            carriage(f / frames, ch, swing)
        c.layer(layer)
        marks = {}
        for s, t in treads.items():
            start, stance = t.phase * frames, t.duty * frames
            c.plant('ball' + s, int(np.ceil(start)) + 1, int(np.floor(start + stance)) - 1)
            marks['foot' + s] = int(round(start + 0.05 * stance)) % frames
        return c.mark(**marks)
    make.__name__ = name
    return make


def turn(name, frames, angle, treads, carriage):
    """Round on the spot to its left on the balls of its feet, `angle` radians a cycle (the game plays it backward for a turn to its right):
    each foot's print goes round with the ground and is taken up and set down again ahead of it; `treads` {side: Tread}."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=angle, base=mod.base(sk))

        def layer(f, ch):
            swing = {}
            for s, t in treads.items():
                u = (f / frames - t.phase) % 1.0
                half = angle * t.duty / 2
                if u < t.duty:
                    k, up, swing[s] = half - 2 * half * u / t.duty, 0.0, -1.0
                    tip = t.strike + (t.low - t.strike) * _smooth(u / t.duty / 0.4) + (t.push - t.low) * _smooth((u / t.duty - 0.5) / 0.5)
                else:
                    v = swing[s] = (u - t.duty) / (1 - t.duty)
                    pace = -2 * half / t.duty * (1 - t.duty)
                    k, up = _hermite(v, -half, half, pace, pace), t.lift * sin(pi * v) ** 1.1
                    tip = t.push + (t.hang - t.push) * _smooth(v / 0.35) + (t.strike - t.hang) * _smooth((v - 0.55) / 0.45)
                x, _, z = c.base['print' + s]
                ch['print' + s] = np.array([x * cos(k) + z * sin(k), up, -x * sin(k) + z * cos(k)])
                ch['yaw' + s] = c.base['yaw' + s] + np.degrees(k)
                ch['tip' + s] = np.array([tip])
            carriage(f / frames, ch, swing)
        c.layer(layer)
        return c.mark(**{'foot' + s: int(round(t.phase * frames)) % frames for s, t in treads.items()})
    make.__name__ = name
    return make


def ringed(c, s, yaw):
    """Where the `s` foot stands once the body has gone round `yaw` degrees to its left where it is: its place (x, z) and its own turn."""
    x, _, z = np.array(c.base['print' + s], float)
    a = radians(yaw)
    return (x * cos(a) + z * sin(a), -x * sin(a) + z * cos(a)), float(c.base['yaw' + s][0]) + yaw
