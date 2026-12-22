"""
How the gug goes (docs/creature_models/gug.md). The tale has "the creeping gug": it goes down on all fours, the back low and long, and
walks on the knuckles of its four paws as the great apes do, the two of a pair set side by side and lifted a little out of step; each
hind foot is followed by the paws of the same side, the rump swinging over the standing leg and the shoulders the other way, the head
held up out of it and wobbling. Hurried, it lopes: both hind feet thrown up under it, then both pairs reached out ahead, the back bending
and lengthening, the rump riding up over the paws. It turns upright, in three heavy steps, the head first and the arms swinging out
after. All of the staging is invented to fit, and listed in the sheet.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import gug_life as life
from gug_life import FIST, SIDES, bump, hermite, round_bump, smooth
from keykit import Clip

HEEL = np.array([-0.07, 0.24, -0.46])  # the ankle from the joint of the toes, as made
PEEL = 32.0  # how far the foot has turned over its toes as it leaves, degrees


def _about_toes(deg):
    """How far the ankle is carried as the foot turns over its toes."""
    a = np.radians(deg)
    y, z = HEEL[1], HEEL[2]
    return np.array([0.0, y * cos(a) - z * sin(a) - y, y * sin(a) + z * cos(a) - z])


def _step(u, start, duty):
    """Where a limb is in its cycle: (standing, how far through it), the ground's time first."""
    v = (u - start) % 1.0
    return (True, v / duty) if v < duty else (False, (v - duty) / (1.0 - duty))


def _along(on, t, half, duty):
    """How far ahead of its middle a limb is: carried back by the ground, then thrown forward."""
    if on:
        return half - 2 * half * t
    speed = -2 * half / duty * (1.0 - duty)
    return hermite(t, -half, half, speed, speed)


def foot(ch, S, home, u, start, duty, half, lift, middle):
    """A hind foot through its cycle: flat, then turned over its toes, swung with the toes trailing, set down heel first."""
    on, t = _step(u, start, duty)
    z = middle + _along(on, t, half, duty)
    if on:
        turn, up = PEEL * smooth((t - 0.70) / 0.30), 0.0
        toes = -turn
    else:
        turn = PEEL * (1.0 - smooth(t / 0.5)) - 11.0 * bump(t, 0.80, 0.22)
        up = lift * sin(pi * t) ** 1.2
        toes = -PEEL * (1.0 - smooth(t / 0.25)) + 16.0 * bump(t, 0.36, 0.34)
    ch['foot' + S] = np.asarray(home, float) + [0.0, up, z] + _about_toes(turn)
    ch['foot' + S + '_rot'] = np.array([turn, 0.0, 0.0])
    ch['toes' + S] = np.array([toes, 0.0, 0.0])


def _pointed(deg):
    """The way the fingers point and the way the palms face, the paw turned back by `deg` from how it stands."""
    a = life.gug_solve.LEAN - np.radians(deg)
    return np.array([0.0, -cos(a), sin(a)]), np.array([0.0, -sin(a), -cos(a)])


def pair(mod, sk, ch, S, s, u, start, duty, half, lift, middle, out, swung):
    """A pair of paws through its cycle: stood on its knuckles, peeled off them, swung with the fingers trailing and loosed, and closed
    again to come down; the inner paw a little behind the outer. It stands `out` from the middle line and is swung `swung` further out,
    round the knee that comes up inside it."""
    on, t = _step(u, start, duty)
    z = middle + _along(on, t, half, duty)
    up = 0.0 if on else lift * sin(pi * t) ** 1.15
    wide = 0.0 if on else swung * sin(pi * t)
    for w, late in (('A', 0.0), ('B', 0.10)):
        q = t if on else min(1.0, max(0.0, t * (1.0 + late) - late * (1.0 - t)))
        back = 0.0 if on else 32.0 * bump(q, 0.34, 0.34) - 18.0 * bump(q, 0.84, 0.16)
        ch['fing' + S + w], ch['down' + S + w] = _pointed(back)
        ch['curl' + S + w] = np.array([0.0 if on else -44.0 * bump(q, 0.55, 0.45)])
        ch['dig' + S + w] = np.array([0.0 if on else -24.0 * bump(q, 0.45, 0.45), 0.0, 0.0, 0.0])
    ch['curl' + S] = np.array([FIST])
    ch['thumb' + S] = np.array([20.0])
    life.knuckled(mod, sk, ch, S, (s * (out + wide), up, z))


def _gait(name, frames, stride, feet, hands, posture):
    """A loop on all fours. `feet`, `hands`: (where each side's comes down in the cycle, how much of it it stands, how high it is lifted,
    where its middle is ahead of the body, how far out it stands; and for the hands, how much further out they are swung)."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)

        def limbs(f, ch):
            u = (f / frames) % 1.0
            posture(u, ch)
            for S, s in SIDES:
                foot(ch, S, (s * feet[4], *b['foot' + S][1:]), u, feet[0][S], feet[1], stride * feet[1] / 2, feet[2], feet[3])
                ch['knee' + S] = np.array([0.18 * s, 0.1, 1.0])
                pair(mod, sk, ch, S, s, u, hands[0][S], hands[1], stride * hands[1] / 2, *hands[2:])
        c.layer(limbs)
        marks = {}
        for S, _ in SIDES:
            down = feet[0][S] * frames
            c.plant('foot' + S, int(np.ceil(down)) + 1, int(down + 0.68 * feet[1] * frames))
            marks['foot' + S] = int(round(down)) % frames
            down = hands[0][S] * frames
            for k, w in enumerate('AB'):
                c.plant('fist' + S + w, int(np.ceil(down)) + 1, int(down + hands[1] * frames) - 1)
                marks['hand' + S + w] = (int(round(down)) + 2 * k) % frames
        c.mark(**marks)
        return c
    return make


def _wave(u, top, beats=1):
    """A swing that is at its most at `top` of the cycle."""
    return cos(tau * beats * (u - top))


def _creeping(u, ch):
    """The walk's trunk: the rump over the standing leg and dropped on the side that swings, the shoulders turned the other way to reach,
    a blade standing up out of the back over each arm that bears, a dip at every footfall; the head a beat behind all of it."""
    ch['hips'] = np.array([0.075 * _wave(u, 0.32), -0.59 - 0.026 * _wave(u, 0.06, 2) - 0.010 * _wave(u, 0.30, 2), -0.46 + 0.03 * _wave(u, 0.42, 2)])
    ch['hips_rot'] = np.array([49.0 + 1.5 * _wave(u, 0.10, 2), -6.0 * _wave(u, 0.02), 4.5 * _wave(u, 0.33)])
    ch['spine'] = np.array([9.0 + 1.2 * _wave(u, 0.16, 2), 3.5 * _wave(u, 0.05), -2.5 * _wave(u, 0.36)])
    ch['chest'] = np.array([6.0 + 1.6 * _wave(u, 0.32, 2), -7.5 * _wave(u, 0.27), 4.5 * _wave(u, 0.10)])
    ch['belly'] = np.array([3.2 * _wave(u, 0.22, 2), 3.5 * _wave(u, 0.18), 0.0])
    ch['face'] = np.array([9.0 + 3.0 * _wave(u, 0.36, 2), 3.0 * _wave(u, 0.42), 5.0 * _wave(u, 0.20)])
    for S, s in SIDES:
        bears = round_bump(u, 0.25 + 0.31 + (0.0 if s > 0 else 0.5), 0.30)
        ch['scap' + S] = np.array([0.0, 0.0, s * (9.0 * bears - 2.0)])
    life.speech(ch, u, 0.7, 1.1)


def _loping(u, ch):
    """The run's trunk: bent double as the hind feet come up under it, drawn out long as the pairs reach, the rump riding up and over them;
    every landing jars the head and the slack belly, and the halves of the mouth knock apart."""
    ch['hips'] = np.array([0.03 * _wave(u, 0.27), -0.575 + 0.095 * _wave(u, 0.72), -0.46 + 0.07 * _wave(u, 0.38)])
    ch['hips_rot'] = np.array([50.0 + 6.5 * _wave(u, 0.66), -3.0 * _wave(u, 0.04), 3.0 * _wave(u, 0.28)])
    ch['spine'] = np.array([9.0 + 5.0 * _wave(u, 0.02), 2.0 * _wave(u, 0.06), -2.0 * _wave(u, 0.33)])
    ch['chest'] = np.array([6.0 + 3.5 * _wave(u, 0.86), -4.0 * _wave(u, 0.52), 3.0 * _wave(u, 0.60)])
    ch['belly'] = np.array([6.0 * _wave(u, 0.98), 2.0 * _wave(u, 0.45), 0.0])
    ch['scale_belly'] = np.array([1.0 + 0.02 * _wave(u, 0.62, 2)])
    ch['face'] = np.array([10.0 + 5.0 * _wave(u, 0.98), 1.5 * _wave(u, 0.62), 3.5 * _wave(u, 0.70)])
    jar = round_bump(u, 0.58, 0.12) + 0.7 * round_bump(u, 0.74, 0.12) + 0.5 * round_bump(u, 0.10, 0.12)
    life.speech(ch, u, 0.55, 2.3)
    for S, s in SIDES:
        bears = round_bump(u, 0.70 if s > 0 else 0.84, 0.26)
        ch['scap' + S] = np.array([0.0, 0.0, s * (8.0 * bears - 2.0)])
        ch.add('jaw' + S, (0.0, s * 9.0 * jar, 0.0))
        ch.add('eye_out' + S, (0.02 * jar,))


walk = _gait('walk', 92, 1.95, ({'L': 0.0, 'R': 0.5}, 0.64, 0.22, -0.58, 0.67), ({'L': 0.25, 'R': 0.75}, 0.62, 0.30, 1.52, 1.55, 0.22), _creeping)
run = _gait('run', 66, 3.00, ({'L': 0.0, 'R': 0.12}, 0.43, 0.36, -0.67, 0.53), ({'L': 0.49, 'R': 0.62}, 0.42, 0.42, 1.40, 1.70, 0.30), _loping)

ROUND = 1.3  # radians a cycle of the turn
STEPS = {'L': ((0.02, 0.20, 0.585), (0.68, 0.86, 1.235)), 'R': ((0.35, 0.55, 1.240),)}  # each foot's steps: from, to (of the cycle), how far round it is set


def turn(sk, mod):
    """Round to its left in three heavy steps: the left foot swung out, the right brought after it, the left set again; it leans over the
    foot that stands before it lifts the other and drops onto each as it lands; the head goes first, the shoulders after, and the arms
    swing out wide behind them. The game runs it backward for a turn to the right."""
    n = 108
    b = mod.base(sk)
    c = Clip('turn', n, loop=True, stride=ROUND, base=b)

    def where(S, u):
        """How far round the body's own front a foot stands, how high it is, and how far through a step."""
        steps = STEPS[S]
        for a, z, to in steps:
            for k in (-1, 0):
                if a + k <= u < z + k:
                    before = max((q for *_, q0 in steps for q in (q0 - ROUND, q0) if q < to - 1e-6), default=to - ROUND)
                    t = (u - a - k) / (z - a)
                    return before + (to - before) * smooth(t) + k * ROUND - ROUND * u, t
        last = [(z + k, to + k * ROUND) for a, z, to in steps for k in (-1, 0) if z + k <= u]
        return max(last)[1] - ROUND * u, None

    def limbs(f, ch):
        u = (f / n) % 1.0
        over = 0.0
        for S, s in SIDES:
            ang, t = where(S, u)
            home = np.asarray(b['foot' + S], float)
            at = np.array([home[0] * cos(ang) + home[2] * sin(ang), home[1], -home[0] * sin(ang) + home[2] * cos(ang)])
            lift = 0.0 if t is None else sin(pi * t) ** 1.2
            ch['foot' + S] = at + [0.0, 0.24 * lift, 0.0]
            ch['foot' + S + '_rot'] = np.array([14.0 * lift * (1.0 if (t or 0.0) < 0.5 else -0.4), np.degrees(ang), 0.0])
            ch['toes' + S] = np.array([12.0 * lift, 0.0, 0.0])
            ch['knee' + S] = np.array([0.35 * s * cos(ang) + sin(ang), 0.1, cos(ang) - 0.35 * s * sin(ang)])
            for a, z, _ in STEPS[S]:
                over += -s * round_bump(u, 0.5 * (a + z) - 0.02, 0.17)
        lands = sum(round_bump(u, z + 0.03, 0.07) for S in 'LR' for _, z, _ in STEPS[S])
        jar = sum(round_bump(u, z + 0.08, 0.09) for S in 'LR' for _, z, _ in STEPS[S])
        ch.add('hips', (0.15 * over, -0.015 - 0.050 * lands, 0.0))
        ch.add('hips_rot', (1.5 * lands, 3.0, -4.5 * over))
        ch.add('spine', (1.5 * jar, 4.0, 1.5 * over))
        ch.add('chest', (1.5 * jar, 7.0 + 2.5 * _wave(u, 0.15), 2.5 * over))
        ch.add('belly', (3.0 * jar, -4.0, 0.0))
        ch.add('face', (3.0 * jar, 20.0 + 4.0 * _wave(u, 0.05), 4.0 * _wave(u, 0.30)))
        for S, s in SIDES:
            strode = max(round_bump(u, 0.5 * (a + z), 0.17) for a, z, _ in STEPS[S])  # (its own foot is swung out under it)
            ch.add('hang' + S, (s * (0.24 + 0.06 * jar + 0.20 * strode), 0.10 + 0.06 * strode, (-0.06 if s > 0 else 0.20) + 0.10 * _wave(u, 0.30 if s > 0 else 0.62)))
        life.speech(ch, u, 0.7, 0.4)
        life.paws(ch, u, 1.2, 0.4)
        life.breath(ch, u, 2, 0.8, 0.4)
    c.layer(limbs)
    c.layer(life.within(mod, sk))
    c.mark(footL=[int(round(z * n)) % n for _, z, _ in STEPS['L']], footR=[int(round(z * n)) % n for _, z, _ in STEPS['R']])
    return c
