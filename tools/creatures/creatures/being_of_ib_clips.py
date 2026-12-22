"""
The being of Ib's clips that are not blows (docs/creature_models/being_of_ib.md). The tale gives a voiceless people "soft as jelly", who
dance "horribly" and bear platters of flame "in their paws"; the sheet asks for a bowed and loose carriage, flesh that trembles after
every step, lips that work without a sound, a boneless lope and a shuffled turn. So it stands and sways as a weed does under water, the
platter kept level before it and the flames licking; it walks loose from the hips with its long feet slapping down; it runs with the
platter put away and its arms trailing; it turns by shuffling round; it is thrown aside in a low hop, the platter hugged to its belly.
All of the staging is invented to fit, and listed in the sheet. Its blows are being_of_ib_blows.py and _dance.py, its hurts, its stagger
and its fall _fall.py; what they are keyed with, _kit.py.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import motion
from keykit import Clip

import being_of_ib_jelly as jelly
from being_of_ib_kit import (IN_BELLY, MOVES, alive, begin, bump, burning, ears, end, hermite, in_reach, lean, lick, put, rest,
                             rolled, smooth)


def _breath(u, beats):
    """A slow breath at phase u: in, held full a moment, out, held empty (-1..1)."""
    s = sin(tau * beats * u)
    return np.sign(s) * abs(s) ** 0.65


def _mouthing(u, n):
    """The lips working at phase u of a loop, as if it spoke: bursts of it, then none (whole beats a loop): (upper, lower, jaw, out)."""
    say = smooth(1.6 * sin(tau * 3 * u - 0.5) + 0.35)
    a, b = motion.wander(u, 26, 0.3), motion.wander(u, 34, 1.9)
    return say * 9.0 * a, say * 11.0 * b, say * (4.0 + 4.0 * motion.wander(u, 19, 0.8)), say * (0.35 + 0.35 * motion.wander(u, 22, 2.7))


def _gaze(u, seed):
    """Where an eye looks at phase u: held, then away at once, as a fish's: (pitch, yaw)."""
    stops = ((0.00, 2.0, 6.0), (0.13, -4.0, -9.0), (0.21, 5.0, 14.0), (0.39, 0.0, -3.0), (0.52, -7.0, 10.0), (0.60, 3.0, -13.0), (0.78, 8.0, 2.0), (0.90, -2.0, 7.0))
    v = (u + seed) % 1.0
    k = max(i for i, s in enumerate(stops) if s[0] <= v)
    a, b = stops[k - 1], stops[k]
    t = smooth((v - b[0]) / 0.016)
    m = 1.0 if seed == 0.0 else -1.0
    return a[1] + (b[1] - a[1]) * t, m * (a[2] + (b[2] - a[2]) * t)


def idle(sk, mod):
    """It stands bowed over its flames and sways as a weed does in slow water, each joint of its trunk after the one below; the platter kept
    level in both paws, the fingers shifting under it; its lips work as if it spoke, and nothing is heard; it swallows, and its eyes swell;
    the ears fold and stand each in its own time; the weight goes from foot to foot and the flesh trembles after it."""
    n = 300
    c = Clip('idle', n, loop=True, base=mod.base(sk))
    shifts = jelly.Jelly([(40, 0.20, 0.42), (118, 0.24, -0.30), (190, 0.18, -0.46), (262, 0.24, 0.34)], loop=n)

    def life(f, ch):
        u = (f / n) % 1.0
        a = tau * u
        br = _breath(u, 4)
        sway = lambda late: sin(a - late) + 0.35 * sin(3 * a - 1.6 * late + 0.8)  # noqa: E731
        ch.add('morph_full', (0.42 * max(0.0, br),))
        ch.add('morph_empty', (0.30 * max(0.0, -br),))
        ch.add('hips', (0.020 * sway(0.0), -0.006 * abs(cos(a)) + 0.004 * br, 0.006 * sin(2 * a + 0.6)))
        ch.add('hips_rot', (0.6 * sin(2 * a), 1.6 * sway(0.4), -2.0 * sway(0.1)))
        ch.add('spine', (-0.9 * br + 0.8 * sin(2 * a - 0.5), 1.0 * sway(0.7), 1.5 * sway(0.5)))
        ch.add('chest', (-1.3 * br + 0.9 * sin(2 * a - 0.9), 1.6 * sway(1.0), 1.7 * sway(0.9)))
        ch.add('neck', (1.4 * sin(2 * a - 1.4) + 0.6 * br, 2.2 * sway(1.4), 1.8 * sway(1.4)))
        gulp = bump(f, 206, 9, 26)
        into = smooth(1.4 * sin(a - 2.4) - 0.2)  # it looks down into the flames a while, then up at you
        ch.add('head', (2.2 * sin(2 * a - 1.9) + 9.0 * into - 5.0 * gulp, 6.5 * sway(1.9) * (1.0 - 0.6 * into) + 2.0 * sin(5 * a), 3.4 * sway(2.0) + 2.0))
        ch.add('neck_at', (0.0, 0.006 * br - 0.012 * gulp, 0.010 * gulp))
        up, low, jaw, out = _mouthing(u, n)
        shut = 1.0 - gulp
        ch.add('lipU', (shut * up, 0.0, 1.5 * sin(7 * a)))
        ch.add('lipD', (shut * low, 0.0, -1.5 * sin(6 * a + 1.0)))
        ch.add('jaw', (shut * jaw, 0.0, 0.8 * sin(9 * a)))
        ch.add('lipU_at', (0.0, 0.002 * out - 0.004 * gulp, 0.010 * out))
        ch.add('lipD_at', (0.0, -0.002 * out + 0.004 * gulp, 0.010 * out))
        ch.add('morph_pout', (0.18 + 0.6 * out + 0.3 * gulp,))
        ch.add('morph_bulge', (0.10 + 0.9 * gulp,))
        for s, seed in (('L', 0.0), ('R', 0.31)):
            p, y = _gaze(u, seed)
            ch.add('eye' + s, (p, y, 0.0))
        for s, m, tw in (('L', 1.0, ((52, 1.0), (61, 0.6), (171, 0.9), (240, 0.8))), ('R', -1.0, ((88, 0.9), (171, 0.8), (222, 1.0), (231, 0.7)))):
            slow = 5.0 * sin(2 * a + 1.1 * m) + 3.0 * sin(5 * a + m)
            flick = sum(k * bump(f, at, 3, 9) for at, k in tw)
            after = sum(k * bump(f, at + 3, 4, 13) for at, k in tw)
            ch.add('ear' + s, (3.0 * sin(3 * a + m), m * (slow + 24.0 * flick), m * (2.0 * sin(2 * a) - 5.0 * flick)))
            ch.add('ear2' + s, (0.0, m * (0.8 * slow + 30.0 * after), 0.0))
        ch.add('plate', (0.004 * sin(a - 0.5), 0.005 * sin(4 * a - 0.8) + 0.004 * br, 0.006 * sin(2 * a - 0.7)))
        ch.add('plate_rot', (1.5 * sin(2 * a - 1.0), 0.0, 1.8 * sway(0.6)))
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add('scap' + s, (0.0, 0.0, m * (1.6 * br - 1.0 * sway(0.8) * m)))
            ch.add('press' + s, (4.0 * sin(3 * a + 1.3 * m) + 5.0 * bump((f + 150 * (m < 0)) % n, 96, 10, 22),))
            for k, d in enumerate(('f1', 'f2', 'f3')):
                ch.add(d + s, (4.0 * sin(4 * a + 0.9 * k + m) - 10.0 * bump((f + 150 * (m < 0)) % n, 100 + 5 * k, 6, 12), 0.0, 0.0))
            ch.add('th' + s, (5.0 * sin(3 * a + 2.0 * m), 0.0, 0.0))
            ch.add('knee' + s, (0.10 * sway(0.2), 0.0, 0.0))
            ch.add('toe' + s, (-9.0 * bump((f + 140 * (m < 0)) % n, 30, 8, 20) + 1.0 * sin(3 * a + m), 0.0, 0.0))
        turns, flare = lick(f, n)
        for k, v in turns.items():
            ch.add(k, v)
        ch.add('morph_flare', (flare + 0.10 * sin(2 * a),))
    c.layer(life)
    c.layer(shifts.layer())
    for s in 'LR':
        c.plant('ball' + s, 0, n)
    return c


FOOT_SWING = ((0.0, 34.0), (0.22, 47.0), (0.60, 8.0), (0.84, -13.0), (1.0, -12.0))  # the foot's pitch through the air: heel first off, toes up to land


def _pitch(keys, t):
    k = max(i for i in range(len(keys) - 1) if keys[i][0] <= t or i == 0)
    a, b = keys[k], keys[k + 1]
    return a[1] + (b[1] - a[1]) * smooth((t - a[0]) / (b[0] - a[0]))


def gait(name, frames, stride, duty, lift, life, toe_off=34.0):
    """Two feet half a beat apart: each comes down heel first and slaps flat, carries the body over, rolls up onto its ball and swings;
    the ankle goes where the foot's roll takes it, so the ball stays where it was put. `life` moves the rest."""
    phases = {'L': 0.0, 'R': 0.5}

    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=mod.base(sk))
        half = stride * duty / 2
        k = toe_off / 34.0

        def legs(f, ch):
            u = (f / frames) % 1.0
            for s, ph in phases.items():
                v = (u - ph) % 1.0
                if v < duty:
                    w = v / duty
                    along, up = half - 2 * half * w, 0.0
                    pitch = -12.0 * (1 - w / 0.13) if w < 0.13 else (k * 34.0 * ((w - 0.60) / 0.40) ** 1.5 if w > 0.60 else 0.0)
                    toe = -0.92 * pitch if pitch > 0 else 6.0 * (1 - min(1.0, w / 0.13))
                else:
                    t = (v - duty) / (1 - duty)
                    speed = -2 * half / duty * (1 - duty)
                    along, up = hermite(t, -half, half, speed, speed), lift * sin(pi * t) ** 1.25
                    pitch = _pitch([(a, k * b if a < 0.5 else b) for a, b in FOOT_SWING], t)
                    toe = (-0.92 * k * 34.0) * (1 - smooth(t / 0.25)) + 14.0 * bump(t, 0.05, 0.3, 0.5) + 6.0 * smooth((t - 0.8) / 0.2)
                ch.add('foot' + s, rolled(mod, s, pitch) + [0.0, up, along])
                ch['foot' + s + '_rot'] = (pitch, 0.0, 0.0)
                ch['toe' + s] = (toe, 0.0, 0.0)
            life(f, u, ch)
        c.layer(legs)
        for s, ph in phases.items():
            a = int(np.ceil((ph + 0.15 * duty) * frames))
            c.plant('ball' + s, a, int((ph + duty) * frames) - 1)
        c.mark(footL=0, footR=frames // 2)
        return c
    return make


def _strides(u, mid, late=0.0):
    """The walk's two rhythms at phase u: (over the left foot 1, over the right -1; high over either foot 1, low between -1), `late` behind."""
    return cos(tau * (u - mid - late)), cos(2 * tau * (u - mid - late))


WALK = (44, 0.90, 0.62)
RUN = (28, 1.70, 0.38)
_WALK_JELLY = jelly.Jelly([(2, 0.62, 0.34), (24, 0.62, -0.34)], loop=WALK[0])
_RUN_JELLY = jelly.Jelly([(1, 1.05, 0.30), (15, 1.05, -0.30)], loop=RUN[0])


def _walk_life(f, u, ch):
    """The loose walk: the pelvis goes over each foot and drops away on the other side, the trunk swings back over it a joint at a time, the
    head lolls last; the lips hang and flap a little at each landing; the platter keeps its level, the flames drawn back by the going."""
    mid = WALK[2] / 2
    side = lambda late: _strides(u, mid, late)[0]  # noqa: E731
    high = lambda late: _strides(u, mid, late)[1]  # noqa: E731
    fore = cos(tau * u)
    ch.add('hips', (0.030 * side(0.0), -0.014 + 0.013 * high(0.0), 0.010 * high(0.12)))
    ch.add('hips_rot', (2.0 + 1.4 * high(0.2), -6.0 * fore, 3.6 * side(0.0)))
    ch.add('spine', (1.0 + 1.4 * high(0.3), 4.0 * cos(tau * (u - 0.05)), -4.4 * side(0.05)))
    ch.add('chest', (1.6 * high(0.38), 5.0 * cos(tau * (u - 0.10)), -3.4 * side(0.11)))
    ch.add('neck', (-1.5 + 2.4 * high(0.46), -1.5 * cos(tau * (u - 0.16)), 2.0 * side(0.18)))
    ch.add('head', (-1.5 + 3.4 * high(0.56), -2.0 * cos(tau * (u - 0.22)), 5.0 * side(0.28)))
    flap = max(0.0, high(0.55))
    ch.add('jaw', (2.0 + 3.0 * flap, 0.0, 0.0))
    ch.add('lipD', (5.0 * high(0.62), 0.0, 1.5 * side(0.3)))
    ch.add('lipU', (3.0 * high(0.68), 0.0, 0.0))
    ch.add('morph_pout', (0.25,))
    for s, m in (('L', 1.0), ('R', -1.0)):
        ch.add('ear' + s, (0.0, m * (6.0 + 6.0 * high(0.5)), m * 4.0 * side(0.3)))
        ch.add('ear2' + s, (0.0, m * (4.0 + 11.0 * high(0.62)), 0.0))
        ch.add('scap' + s, (0.0, -3.0 * m * fore * m, m * 2.0 * high(0.2)))
        ch.add('press' + s, (4.0 * high(0.3),))
        ch.add('eye' + s, (4.0 * sin(tau * u + m), 7.0 * sin(tau * u + 1.6 * m), 0.0))
    ch.add('plate', (0.006 * side(0.1), 0.010 * high(0.18), 0.012 * high(0.3)))
    ch.add('plate_rot', (2.6 * high(0.34), 0.0, -3.0 * side(0.16)))
    turns, flare = lick(f, WALK[0])
    for k, v in turns.items():
        ch.add(k, v)
    ch.add('morph_flare', (flare,))
    lean(ch, np.array([0.0, 0.0, WALK[1] / WALK[0]]))


def _run_life(f, u, ch):
    """The boneless lope: no platter; it is thrown forward from foot to foot, its trunk bent and flung open by turns like a thing in a swell,
    its long arms trailing loose behind it, the paws flapping after them, the ears laid back and the lips open."""
    mid = RUN[2] / 2
    side = lambda late: _strides(u, mid, late)[0]  # noqa: E731
    low = lambda late: _strides(u, mid, late)[1]  # noqa: E731  (1 sunk over a foot, -1 in the air between)
    fore = cos(tau * u)
    ch.add('hips', (0.026 * side(0.0), -0.050 - 0.042 * low(0.0), 0.030))
    ch.add('hips_rot', (13.0 + 4.0 * low(0.06), -10.0 * fore, 4.0 * side(0.0)))
    ch.add('spine', (5.0 + 5.5 * low(0.10), 7.0 * cos(tau * (u - 0.05)), -4.5 * side(0.05)))
    ch.add('chest', (2.0 + 5.0 * low(0.16), 8.0 * cos(tau * (u - 0.09)), -3.5 * side(0.10)))
    ch.add('neck', (-7.0 - 5.0 * low(0.20), -2.0 * cos(tau * (u - 0.14)), 2.0 * side(0.16)))
    ch.add('head', (-12.0 + 7.0 * low(0.30), -3.0 * cos(tau * (u - 0.20)), 6.0 * side(0.24)))
    ch.add('neck_at', (0.0, 0.0, 0.014 * low(0.45)))
    ch.add('jaw', (7.0 + 5.0 * low(0.36), 0.0, 0.0))
    ch.add('lipD', (9.0 * low(0.42), 0.0, 2.0 * side(0.3)))
    ch.add('lipU', (-4.0 + 6.0 * low(0.46), 0.0, 0.0))
    ch.add('morph_pout', (0.35,))
    ch.add('morph_bulge', (0.35,))
    ch['morph_stowed'], ch['morph_flare'], ch['plate'] = (1.0,), (0.0,), IN_BELLY
    for s, m in (('L', 1.0), ('R', -1.0)):
        swing = m * cos(tau * (u - 0.10))  # (each arm goes with the other side's leg, and late)
        after = m * cos(tau * (u - 0.24))
        ch['grip' + s] = (0.0,)
        ch['hand' + s] = np.array([m * (0.44 + 0.03 * low(0.2)), 0.93 + 0.05 * low(0.65) + 0.03 * swing, -0.34 + 0.15 * swing])
        ch['elbow' + s] = np.array([0.9 * m, 0.35, -0.6])
        ch['wrist' + s] = (-14.0 + 30.0 * after, -22.0 + 10.0 * swing, 8.0 * low(0.4))
        ch['curl' + s] = (14.0 - 16.0 * m * cos(tau * (u - 0.32)),)
        ch['spread' + s] = (6.0,)
        for k, d in enumerate(('f1', 'f2', 'f3')):
            ch.add(d + s, (7.0 * m * cos(tau * (u - 0.36 - 0.04 * k)), 0.0, 0.0))
        ch.add('th' + s, (10.0 * after, 0.0, 0.0))
        ch.add('scap' + s, (0.0, 6.0 * swing * m, m * 4.0 * low(0.3)))
        ch.add('ear' + s, (0.0, m * (34.0 + 8.0 * low(0.35)), m * -6.0))
        ch.add('ear2' + s, (0.0, m * (20.0 + 16.0 * low(0.50)), 0.0))
        ch.add('eye' + s, (3.0 * sin(tau * u + m), 5.0 * sin(tau * u + 1.6 * m), 0.0))


def _with(make, *layers):
    def made(sk, mod):
        c = make(sk, mod)
        for fn in layers:
            c.layer(fn)
        return c
    return made


walk = _with(gait('walk', *WALK[:2], WALK[2], 0.075, _walk_life), _WALK_JELLY.layer())
run = _with(gait('run', *RUN[:2], RUN[2], 0.15, _run_life, toe_off=46.0), _RUN_JELLY.layer())


def turn(sk, mod):
    """Round on the spot to its left in a shuffle: each foot slid round low over the ground, the pelvis going over the other, the trunk and
    the head wound round after them late, the platter carried round level; a cycle turns it 0.5 rad; the game runs it backward for a turn
    to the right."""
    frames, angle, duty = 40, 0.5, 0.60
    c = Clip('turn', frames, loop=True, stride=angle, base=mod.base(sk))
    phases = {'L': 0.0, 'R': 0.5}
    shake = jelly.Jelly([(1, 0.42, 0.40), (21, 0.42, 0.30)], loop=frames)

    def life(f, ch):
        u = (f / frames) % 1.0
        for s, ph in phases.items():
            v = (u - ph) % 1.0
            half = angle * duty / 2
            if v < duty:
                ang, t = half - 2 * half * v / duty, 0.0
            else:
                t = (v - duty) / (1 - duty)
                speed = -2 * half / duty * (1 - duty)
                ang = hermite(t, -half, half, speed, speed)
            pitch = 20.0 * bump(t, 0.0, 0.35, 0.45)
            p = ch.v('foot' + s) + rolled(mod, s, pitch)
            ch['foot' + s] = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1] + 0.045 * sin(pi * t), -p[0] * sin(ang) + p[2] * cos(ang)])
            ch['foot' + s + '_rot'] = (pitch, np.degrees(ang), 0.0)
            ch['toe' + s] = (-0.7 * pitch, 0.0, 0.0)
            ch['knee' + s] = ch.v('knee' + s) + [np.sin(ang), 0.0, 0.0]
        side = lambda late: cos(tau * (u - duty / 2 - late))  # noqa: E731
        high = lambda late: cos(2 * tau * (u - duty / 2 - late))  # noqa: E731
        ch.add('hips', (0.026 * side(0.0), -0.016 + 0.009 * high(0.0), 0.0))
        ch.add('hips_rot', (1.0, 2.5 * sin(tau * u), 3.0 * side(0.0)))
        ch.add('spine', (1.0, 3.0 + 2.0 * sin(tau * (u - 0.06)), -3.2 * side(0.06)))
        ch.add('chest', (0.8 * high(0.3), 4.0 + 2.0 * sin(tau * (u - 0.12)), -2.6 * side(0.12)))
        ch.add('neck', (1.5 * high(0.4), 4.0, 1.8 * side(0.2)))
        ch.add('head', (2.0 * high(0.5), 7.0 + 2.0 * sin(tau * (u - 0.25)), 4.0 * side(0.28)))  # (it looks where it turns)
        ch.add('jaw', (2.0 + 1.5 * high(0.5), 0.0, 0.0))
        ch.add('lipD', (4.0 * high(0.6), 0.0, 0.0))
        ch.add('morph_pout', (0.25,))
        for s, m in (('L', 1.0), ('R', -1.0)):
            ch.add('ear' + s, (0.0, 5.0 + m * 5.0 * high(0.4), m * 3.0 * side(0.3)))
            ch.add('ear2' + s, (0.0, 8.0 + m * 8.0 * high(0.52), 0.0))
            ch.add('eye' + s, (2.0 * sin(tau * u + m), 9.0 + 3.0 * sin(tau * u), 0.0))
            ch.add('press' + s, (4.0 * high(0.2),))
        ch.add('plate', (0.012, 0.007 * high(0.2), 0.0))
        ch.add('plate_rot', (1.5 * high(0.3), 0.0, -2.6 * side(0.2)))
        turns, flare = lick(f, frames)
        for k, v in turns.items():
            ch.add(k, v)
        ch.add('morph_flare', (flare,))
        lean(ch, np.array([-0.012, 0.0, 0.0]))  # (the dish swung to its left: the flames lag)
    c.layer(life)
    c.layer(shake.layer())
    c.mark(footL=0, footR=frames // 2)
    return c


def evade(sk, mod):
    """Thrown aside in one low hop, whichever way it goes: it drops into its own flesh, the platter hugged to its belly and its head bowed
    over it, is flung along just clear of the ground with its feet drawn up loose, and comes down flat-footed on the fourteenth frame, where
    all of it goes on shaking."""
    m = MOVES['evade']
    n = m['frames']
    c = Clip('evade', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, r)
    hug = np.array([0.0, 0.865, 0.420])
    low = dict(hips=(0.0, -0.17, 0.0), hips_rot=(8, 0, 0), spine=(7, 0, 0), chest=(8, 0, 0), neck=(0, 0, 0), head=(-18, 0, 0), neck_at=(0.0, -0.012, -0.02),
               scapL=(0, 0, 7), scapR=(0, 0, -7), plate=hug, plate_rot=(0, 0, 0), morph_pout=(0.6,), morph_bulge=(0.8,), jaw=(-2, 0, 0), **ears(40, -8))
    put(c, 3, 'out', 0.4, **low)
    put(c, 8, 'smooth', 0.6, **dict(low, hips=(0.0, -0.10, 0.0), hips_rot=(12, 0, 4), spine=(10, 0, 3), head=(-24, 0, -6)))
    put(c, 15, 'in', 0.5, **dict(low, hips=(0.0, -0.215, 0.0), hips_rot=(10, 0, -2), spine=(9, 0, -2), chest=(10, 0, 0), head=(-14, 0, 4), **ears(12, -14)))
    put(c, 20, 'smooth', 0.4, **dict(r, hips=(0.0, 0.004, 0.0), chest=(-2, 0, 0), head=(-3, 0, 0), morph_pout=(0.4,), **ears(-6, 3)))
    end(c, r)

    def feet(f, ch):
        for s, off, on in (('L', 2.0, 14.0), ('R', 3.0, 14.0)):
            t = min(1.0, max(0.0, (f - off) / (on - off)))
            up = sin(pi * t) ** 0.8 if 0.0 < t < 1.0 else 0.0
            pitch = 38.0 * bump(t, 0.0, 0.35, 0.60)
            ch.add('foot' + s, rolled(mod, s, pitch) * [1.0, 0.6, 1.0] + [0.0, 0.10 * up, -0.05 * up])
            ch['foot' + s + '_rot'] = (pitch, 0.0, 0.0)
            ch['toe' + s] = (0.4 * pitch, 0.0, 0.0)
    c.layer(feet)
    c.layer(alive(n, 0.8, 0.7))
    c.layer(burning(c))
    c.layer(jelly.Jelly([(2, -0.5, 0.0), (14, 1.35, 0.4)]).layer(n, 4))
    c.plant('ballL', 15, n)
    c.plant('ballR', 15, n)
    c.mark(footL=14, footR=14)
    return c


def clips(sk, mod):
    import being_of_ib_blows as blows
    import being_of_ib_dance as dance
    import being_of_ib_fall as fall
    makers = (idle, walk, run, turn, evade, *fall.made(), *blows.made(), *dance.made())
    keep = in_reach(mod, sk)
    return [make(sk, mod).layer(keep).layer(jelly.bound) for make in makers]
