"""
The shantak's clips of the ground (docs/creature_models/shantak.md): standing, going, running and turning on its two thick legs, for a
body the game sets down (in play it is always `HOVER` up: shantak_clips.py's `fly`). It stands as the tale's carven beasts do, tall, its
wings folded up behind it like a gargoyle's with their wrists as high as its ears, breathing, cocking its long head to leer; it goes with
a great bird's high slow step, the head left behind and thrust on again; it runs with its wings half open and beating for its balance; it
turns in two heavy steps, hitching its wings. Each foot is set down flat and kept where it was set, rolls up onto its toes and is lifted
with them closed. Every pose and timing invented, fitting: the sheet.
"""

from __future__ import annotations

from math import cos, pi, radians, sin, tau

import numpy as np

import shantak_kit as kit
from keykit import Clip
from motion import wander
from shantak_rig import J, NECK, SIDES, TAIL

ANKLE, BALL = np.array(J['ankle']), np.array(J['pad']) * [1.0, 0.0, 1.0]
FOLDED = dict(arm=42.0, fore=-12.0, hand=-20.0, sweep=15.0, twist=15.0, fold=0.94, cup=6.0, curl=10.0)


def standing():
    """Set down: tall on both feet, the wings folded up behind it, the neck bowed a little and the head levelled at a man."""
    b = kit.aloft()
    b.update({'ground': np.array([1.0]), 'hips': np.array([0.0, -0.03, 0.0]), 'hips_rot': np.array([3.0, 0.0, 0.0]), 'spine': np.array([1.0, 0.0, 0.0]),
              'chest': np.array([-1.0, 0.0, 0.0]), 'neck1': np.array([-6.0, 0.0, 0.0]), 'neck2': np.array([-4.0, 0.0, 0.0]),
              'neck3': np.array([2.0, 0.0, 0.0]), 'neck4': np.array([8.0, 0.0, 0.0]), 'head': np.array([10.0, 0.0, 3.0]), 'gape': np.array([6.0])})
    b.update(kit.wings(**FOLDED))
    b.update(kit.both('toes', 0.0, 0.0) | kit.both('shank', 15.0))
    for s, m in zip(SIDES, (1.0, -1.0)):
        b['foot' + s], b[f'foot{s}_rot'] = ANKLE * [m, 1.0, 1.0], np.zeros(3)
    for k, name in enumerate(TAIL):
        b[name] = np.array([(4.0, 2.0, 0.0, -2.0, -4.0, -5.0)[k], 0.0, 0.0])
    return b


# --- the feet ---------------------------------------------------------------------------------------------------------------------------

def rolled(up):
    """The ankle over the ball of the foot, the foot tipped up onto its toes by `up` degrees, from its flat place."""
    v = ANKLE - BALL
    a = radians(up)
    return np.array([v[0], v[1] * cos(a) - v[2] * sin(a), v[1] * sin(a) + v[2] * cos(a)]) - v


def _tip(pitch, curl):
    """How far the longest toe's tip stands over the ankle (under it: less than nought), the foot tipped by `pitch` degrees, its toes closed by `curl`."""
    base, tip = np.array(J['toes'][1][0]), np.array(J['toes'][1][1])
    up = lambda v, d: v[1] * cos(radians(d)) - v[2] * sin(radians(d))  # noqa: E731
    return up(base - ANKLE, pitch) + up(tip - base, pitch + curl)


def step(u, stride, duty, lift, push=34.0, high=30.0):
    """One foot at `u` of the way round its step (0: set down): where it is from its standing place, its pitch, its shank's lean, how far
    its toes are closed and spread, and whether it is down. On the ground it goes back at the ground's own pace."""
    half = stride * duty / 2
    if u < duty:
        s = u / duty
        z = half - 2 * half * s
        k = max(0.0, (s - 0.62) / 0.38) ** 1.5  # up onto its toes at the end
        at = np.array([0.0, 0.0, z]) + rolled(push * k)
        return at, push * k, 27.0 - 40.0 * s, (-push * k, 3.0 * k), s < 0.62  # (the toes left flat on the ground as the foot tips over them)
    s = (u - duty) / (1 - duty)
    off, on = np.array([0.0, 0.0, -half]) + rolled(push), np.array([0.0, 0.0, half])
    ease = s * s * (3 - 2 * s)
    pace = 2 * half * (1 - duty) / duty  # (it leaves and lands at the ground's own pace)
    s2, s3 = s * s, s * s * s
    z = off[2] * (2 * s3 - 3 * s2 + 1) + on[2] * (3 * s2 - 2 * s3) - pace * (s3 - 2 * s2 + s) - pace * (s3 - s2)
    y = off[1] * (1 - ease) + lift * sin(pi * s) ** 1.15
    shut = sin(pi * min(1.0, s * 1.15)) ** 0.8 if s < 0.87 else 0.0
    pitch = push * (1 - s) ** 2 + high * sin(pi * min(1.0, s * 1.2)) * (1 - s)
    lean = -13.0 + 40.0 * ease + 34.0 * sin(pi * s)
    curl = 38.0 * shut - push * max(0.0, 1.0 - s / 0.3) ** 2
    y = max(y, 0.015 - ANKLE[1] - _tip(pitch, curl))  # (its toes drawn clear of the ground as they close)
    return np.array([0.0, y, z]), pitch, lean, (curl, 3.0 * (1 - s) - 5.0 * shut), False


def _tread(ch, u, stride, duty, lift, wide=0.0, **how):
    """Both feet put where a step of this length has them; how far up each is in its step (0 on the ground)."""
    air = {}
    for s, m, late in zip(SIDES, (1.0, -1.0), (0.0, 0.5)):
        v = (u - late) % 1.0
        at, pitch, lean, toes, _ = step(v, stride, duty, lift, **how)
        ch['foot' + s] = ANKLE * [m, 1.0, 1.0] + at - [m * wide, 0.0, 0.0]
        ch[f'foot{s}_rot'], ch['shank' + s], ch['toes' + s] = np.array([pitch, 0.0, 0.0]), np.array([lean]), np.array(toes)
        air[s] = max(0.0, sin(pi * (v - duty) / (1 - duty))) if v > duty else 0.0
    return air


def _plants(c, n, duty):
    for s, late in zip(SIDES, (0.0, 0.5)):
        c.plant('foot' + s, int(np.ceil(late * n)) + 1, int(np.floor((late + duty * 0.62) * n)) - 1)
        c.mark(**{'foot' + s: int(round(late * n)) % n})


# --- the clips --------------------------------------------------------------------------------------------------------------------------

def idle(sk, mod):
    """It stands and leers: the breath lifting the breast and the folded wings with it, the weight going from one foot to the other, the
    long head cocked to one side and then the other, the lip drawn up; once it hitches its wings higher and settles them."""
    n = 150
    c = Clip('idle', n, loop=True, base=standing())

    def life(f, ch):
        u = f / n
        breath, sway = wander(u, 3, seed=0.4), wander(u, 1, seed=1.1)
        ch.add('hips', (0.022 * sway, 0.007 * breath - 0.006 * abs(sway), 0.008 * wander(u, 1, seed=2.6)))
        ch.add('hips_rot', (0.6 * breath, 1.0 * wander(u, 1, seed=3.0), -1.0 * sway))
        ch.add('spine', (-0.9 * breath, 0.0, 0.5 * sway))
        ch.add('chest', (-1.1 * wander(u, 3, seed=0.1), 0.0, 0.7 * sway))
        look = wander(u, 1, seed=4.2, depth=0.1)
        for k, name in enumerate(NECK):
            ch.add(name, (0.8 * wander(u, 3, seed=-0.3 - 0.3 * k), (0.9, 1.3, 2.0, 2.6)[k] * look, 0.0))
        cock = wander(u, 2, seed=2.2)
        ch.add('head', (1.6 * wander(u, 2, seed=5.0), 3.5 * look, 9.0 * cock))
        ch.add('gape', (3.0 * max(0.0, breath) + 6.0 * max(0.0, cock) ** 2,))
        for s, m in zip(SIDES, (1.0, -1.0)):
            ch.add('leer' + s, (10.0 * max(0.0, m * cock) ** 2,))
            hitch = kit.window(u, 0.60, 0.64, 0.07, 0.11)
            ch.add('flap' + s, (1.8 * wander(u, 3, seed=0.0 if s == 'L' else 0.25) + 5.0 * hitch, 2.0 * breath, -4.0 * hitch))
            ch.add('fold' + s, (-0.03 * hitch - 0.012 * breath,))
            ch.add('lie' + s, (1.5 * hitch, 1.2 * breath, 2.0 * wander(u, 2, seed=1.0 + m)))
            ch.add('web' + s, (3.0 * hitch, 3.0 * wander(u, 2, seed=2.0 + m), 0.0))
            ch.add('scap' + s, (0.8 * breath + 2.0 * hitch, 0.0, 0.0))
            ch.add('toes' + s, (max(0.0, 2.0 * wander(u, 2, seed=3.0 - 2 * m)), 0.0))
        for k, name in enumerate(TAIL):
            ch.add(name, (0.5 * breath, (0.7 + 0.45 * k) * wander(u, 1, seed=0.6 - 0.22 * k), 0.0))
        kit.flick(ch, u, 1.0, 0.7)
    c.layer(life)
    return c


def _gait(name, n, stride, duty, lift, carriage, **how):
    def make(sk, mod):
        c = Clip(name, n, loop=True, stride=stride, base=standing())

        def life(f, ch):
            u = f / n
            carriage(u, ch, _tread(ch, u, stride, duty, lift, **how))
        c.layer(life)
        _plants(c, n, duty)
        return c
    return make


def _walking(u, ch, air):
    """The trunk let down between its steps and carried over each foot in turn; the head hung back and thrust on, twice a stride; the
    folded wings jolted, the tail swung across behind the steps."""
    a, b = tau * u, 2 * tau * u  # (a: the left foot set down at 0)
    ch.add('hips', (0.05 * sin(a + 0.35), -0.055 - 0.028 * cos(b - 0.5), 0.02 * sin(b)))
    ch.add('hips_rot', (5.0 + 1.6 * sin(b - 0.4), 5.0 * cos(a - 0.2), -3.5 * sin(a + 0.35)))
    ch.add('spine', (0.8 * sin(b - 0.8), -2.5 * cos(a - 0.4), 1.5 * sin(a + 0.2)))
    ch.add('chest', (-1.0 * sin(b - 0.6), -3.0 * cos(a - 0.6), 2.0 * sin(a)))
    nod = sin(b - 1.4)
    for k, name in enumerate(NECK):
        ch.add(name, ((3.4, 1.0, -2.6, -3.2)[k] * nod - (2.0, 1.0, 0.0, 0.0)[k], (0.6, 0.5, 0.4, 0.3)[k] * 2.0 * cos(a - 0.7 - 0.2 * k), 0.0))
    ch.add('head', (2.2 * sin(b - 2.2) - 1.0, 1.0 * cos(a - 1.4), 2.5 * sin(a - 0.8)))
    ch.add('gape', (2.5 + 2.5 * sin(b - 1.0),))
    for s, m, late in zip(SIDES, (1.0, -1.0), (0.0, pi)):
        ch.add('flap' + s, (3.0 * sin(b - 1.0) + 2.0 * m * sin(a + 0.35), 2.0 * sin(b - 1.5), 3.0 * sin(b - 2.0)))
        ch.add('fold' + s, (0.02 * sin(b - 1.2),))
        ch.add('lie' + s, (2.5 * sin(a - 0.5 + late), 1.5 * sin(b - 1.8), 2.0 * sin(b - 2.4)))
        ch.add('web' + s, (2.0 * sin(b - 1.6), 3.5 * sin(b - 2.2), 0.0))
        ch.add('scap' + s, (1.5 * sin(b - 0.8), 1.5 * sin(a + late), 0.0))
    for k, name in enumerate(TAIL):
        ch.add(name, (0.9 * sin(b - 0.8 - 0.4 * k), (1.8 + 0.7 * k) * cos(a - 0.6 - 0.45 * k), 0.0))
    kit.flick(ch, u, 0.6, 0.2)


def _running(u, ch, air):
    """Low and long, the neck stretched out before it, the wings half open and beaten down with each thrust of a leg."""
    a, b = tau * u, 2 * tau * u
    ch.add('hips', (0.03 * sin(a + 0.5), -0.09 - 0.05 * cos(b - 1.3), 0.03 * sin(b)))
    ch.add('hips_rot', (17.0 + 2.5 * sin(b - 0.6), 7.0 * cos(a - 0.2), -4.0 * sin(a + 0.4)))
    ch.add('spine', (1.5 * sin(b - 1.0), -3.0 * cos(a - 0.4), 1.5 * sin(a + 0.2)))
    ch.add('chest', (-1.5 * sin(b - 0.8), -4.0 * cos(a - 0.6), 2.0 * sin(a)))
    for k, name in enumerate(NECK):
        ch.add(name, ((8.0, 5.0, -4.0, -11.0)[k] + (3.0, 1.0, -2.5, -3.0)[k] * sin(b - 1.3 - 0.2 * k), 1.0 * cos(a - 0.8 - 0.2 * k), 0.0))
    ch.add('head', (-9.0 + 3.0 * sin(b - 2.3), 1.5 * cos(a - 1.5), 2.0 * sin(a - 0.9)))
    ch.add('gape', (13.0 + 4.0 * sin(b - 1.2),))
    turn = b + 0.4
    open_ = kit.wings(arm=28.0, fore=-4.0, hand=-10.0, sweep=4.0, twist=12.0, fold=0.62, cup=2.0, curl=4.0)
    for k, v in open_.items():
        ch[k] = v
    beat = kit.beat(turn, 0.55, 0.8)
    kit.add(ch, beat)
    for s, m in zip(SIDES, (1.0, -1.0)):
        ch.add('leer' + s, (6.0,))
        ch.add('ear' + s, (24.0, 0.0, 0.0))
        ch.add('flap' + s, (3.0 * m * sin(a), 0.0, 0.0))
    for k, name in enumerate(TAIL):
        ch.add(name, (12.0 * (k == 0) - 6.0 * (k == 2) + 1.6 * sin(b - 1.0 - 0.5 * k), (1.6 + 0.8 * k) * cos(a - 0.7 - 0.5 * k), 0.0))


walk = _gait('walk', 64, 1.7, 0.62, 0.24, _walking, wide=0.06)
run = _gait('run', 38, 3.3, 0.42, 0.34, _running, wide=0.12, push=44.0, high=44.0)


def turn(sk, mod):
    """A turn on the spot to its left in two steps, the outer foot first; the head leads it round, the wings hitched up half open as the
    weight goes over; the game runs it backward for a turn to its right. Its feet go round with the ground under it."""
    n, round_ = 72, 0.9  # (radians a cycle)
    duty = 0.66
    c = Clip('turn', n, loop=True, stride=round_, base=standing())

    def life(f, ch):
        u = f / n
        a = tau * u
        for s, m, late in zip(SIDES, (1.0, -1.0), (0.5, 0.0)):
            v = (u - late) % 1.0
            half = round_ * duty / 2
            if v < duty:
                t = v / duty
                way, up, shut = half - 2 * half * t, 0.0, 0.0
            else:
                t = (v - duty) / (1 - duty)
                way, up, shut = -half + 2 * half * t * t * (3 - 2 * t), 0.24 * sin(pi * t) ** 1.2, sin(pi * t)
            at = ANKLE * [m, 1.0, 1.0]
            up = max(up, 0.015 - ANKLE[1] - _tip(22.0 * shut, 30.0 * shut)) if shut else 0.0
            ch['foot' + s] = np.array([at[0] * cos(way) + at[2] * sin(way), at[1] + up, -at[0] * sin(way) + at[2] * cos(way)])
            ch[f'foot{s}_rot'] = np.array([22.0 * shut, m * np.degrees(way), 0.0])
            ch['shank' + s] = np.array([15.0 + 24.0 * shut])
            ch['toes' + s] = np.array([30.0 * shut, -4.0 * shut])
        ch.add('hips', (-0.05 * sin(a + 0.9), -0.05 - 0.02 * cos(2 * a), 0.0))
        ch.add('hips_rot', (3.0, 4.0 * sin(a + 0.3), 3.0 * sin(a + 0.9)))
        ch.add('spine', (0.0, 2.0 + 2.0 * sin(a), 0.0))
        ch.add('chest', (0.0, 3.0 + 2.0 * sin(a - 0.3), -1.5 * sin(a + 0.6)))
        for k, name in enumerate(NECK):
            ch.add(name, (1.2 * sin(2 * a - 0.6 - 0.3 * k), 4.0 + 2.0 * sin(a - 0.5 - 0.25 * k), 0.0))
        ch.add('head', (1.5 * sin(2 * a - 1.8), 5.0 + 3.0 * sin(a - 1.5), 5.0 + 3.0 * sin(a - 1.0)))
        for s, m in zip(SIDES, (1.0, -1.0)):
            hitch = max(0.0, sin(2 * a - 0.4 - 0.5 * m))
            ch.add('flap' + s, (-3.0 * m + 6.0 * hitch, 3.0 * hitch, 4.0 * sin(2 * a - 1.4)))
            ch.add('fold' + s, (-0.015 * hitch,))
            ch.add('lie' + s, (3.0 * hitch - 2.0 * m, 2.0 * sin(2 * a - 1.0), 0.0))
            ch.add('web' + s, (2.0 * sin(2 * a - 1.2), 4.0 * sin(2 * a - 1.8), 0.0))
            ch.add('leer' + s, (4.0 + 4.0 * sin(a + m),))
        for k, name in enumerate(TAIL):
            ch.add(name, (0.6 * sin(2 * a - 0.5 * k), -(1.5 + 0.9 * k) + (1.0 + 0.7 * k) * sin(a - 0.7 - 0.4 * k), 0.0))
        kit.flick(ch, u, 0.6, 1.4)
    c.layer(life)
    c.mark(footL=int(n * 0.5), footR=0)
    return c


def clips():
    return [idle, walk, run, turn]
