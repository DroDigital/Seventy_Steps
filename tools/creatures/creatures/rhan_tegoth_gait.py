"""
How Rhan-Tegoth goes (docs/creature_models/rhan_tegoth.md, Phase 18b): "a shambling, crouching attitude". While the central pair holds his meal the other
four carry him, one after another as a bear's do; once he has fed all six do, in a wave that runs forward from the hind pair, and he goes lower,
longer and quicker. Every claw is set down flat and at once, opened as it reaches and shut as it takes the weight. The globe swings from side
to side over them, his haunches after his breast and the fur after both. Walk and run keep one order of steps and one phase in each half, for
the game goes from one to the other as he gathers speed (modelPlayer.ts). Turning, his head goes first, the globe after it, and the limbs step
round; the game plays that one loop backward for a turn the other way, so it leans to neither. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import rhan_tegoth_life as life
from keykit import Clip
from rhan_tegoth_life import FORE, HIND, MID, bump, hermite, smooth
from rhan_tegoth_rig import LIMBS

LAND = ({'hL': 0.0, 'fL': 0.27, 'hR': 0.50, 'fR': 0.77},  # when each claw comes down, in each half
        {'hL': 0.0, 'mL': 0.17, 'fL': 0.34, 'hR': 0.50, 'mR': 0.67, 'fR': 0.84})


ROOM = {(0, 'f'): 0.10}  # how much wider yet the front pair goes than it stands, past the central pair with his meal in it


def step(u, duty, half, lift):
    """A claw through one cycle at phase `u`: on the ground for `duty` of it, carried back `2 * half`, then swung forward: (along, up, how far
    through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = -2 * half / duty * (1 - duty)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * smooth(0.0, 1.0, s) ** 0.80) ** 1.1, s


def lifted(ch, s, sw, high=1.0):
    """What a limb does with its claw while that is off the ground, `sw` of the way through its swing: it trails, opens as it reaches out, and
    shuts as it is set down."""
    if sw <= 0.0:
        return
    trail, out = bump(sw, 0.0, 0.62), bump(sw, 0.42, 1.0)
    ch.add('aim' + s, np.array([0.0, 0.10, -0.75]) * trail * high + np.array([0.0, 0.06, 0.50]) * out * high)
    ch.add('jaw' + s, (22.0 * bump(sw, 0.35, 1.0) * high,))
    ch.add('curl' + s, (0.40 * trail * high,))
    ch.add('bow' + s, (0.0, 0.0, 0.25 * trail * high))


def strode(ch, u, stage, duty, half, lift, wide=0.05):
    for s, land in LAND[stage].items():
        along, up, sw = step(u - land, duty, half, lift)
        ch.add('claw' + s, life.sided(s, wide * bump(sw, 0.0, 1.0) + ROOM.get((stage, s[0]), 0.0), up, along))
        lifted(ch, s, sw)


def swung(ch, u, side, roll, yaw, bob, pitch):
    """The globe over its limbs: to the side that carries it, up and down twice a stride, and every part of it after the one before."""
    a = tau * (u - 0.13)
    ch.add('root', (side * sin(a), bob * sin(2 * a + 0.7), 0.35 * bob * sin(2 * a + 2.2)))
    ch.add('root_rot', (pitch * sin(2 * a + 1.9), yaw * sin(a - 0.8), -roll * sin(a - 0.2)))
    ch.add('low', (0.6 * pitch * sin(2 * a + 0.9), -1.1 * yaw * sin(a - 1.5), -0.45 * roll * sin(a - 1.1)))
    ch.add('breast', (0.7 * pitch * sin(2 * a + 2.8), 0.5 * yaw * sin(a - 0.2), 0.40 * roll * sin(a + 0.4)))
    ch.add('look', (1.1 * pitch * sin(2 * a - 0.4), 0.9 * yaw * sin(a - 1.7), 0.8 * roll * sin(a - 1.0)))
    for i, n in enumerate(('breast', 'root', 'low')):  # (what the going shakes in him)
        life.swell(ch, n, 0.45 * bob * sin(2 * a - 0.9 * i) * np.array([-0.6, 1.0, -0.5]))
    ch.add('comb', (1.6 * pitch * sin(2 * a - 0.7), -1.8 * yaw * sin(a - 2.0), 1.1 * roll * sin(a - 1.4)))


def meal(ch, u, deep):
    """What the central pair holds, carried before him: it lags, swings and sags to the time of his steps."""
    a = tau * (u - 0.13)
    for i, s in enumerate(MID):
        ch.add('claw' + s, (0.022 * deep * sin(a - 0.9), 0.034 * deep * sin(2 * a - 0.8 - 0.5 * i), 0.030 * deep * sin(2 * a + 0.5 + 0.7 * i)))
        ch.add('curl' + s, (0.05 * deep * sin(a + 1.4 * i),))
    ch.add('sag', (0.022 * deep * sin(2 * a - 1.6),))
    ch.add('twist', (7.0 * deep * sin(a - 0.7),))
    ch.add('hide_up', (0.0, 0.0, 0.10 * deep * sin(a - 1.2)))


def going(name, stage, frames, stride, duty, lift, lean, side, roll, yaw, bob, pitch, blown, down=0.0):
    """A loop over the ground; `blown` how far the fur and the locks are carried back by the going."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=life.rest(stage))
        half = stride * duty / 2

        def goes(f, ch):
            u = (f / frames) % 1.0
            strode(ch, u, stage, duty, half, lift)
            swung(ch, u, side, roll, yaw, bob, pitch)
            ch.add('root', (0.0, -down, 0.0))
            ch.add('root_rot', (lean, 0.0, 0.0))
            ch.add('look', (0.4 * lean, 0.0, 0.0))
            if stage == 0:
                meal(ch, u, 1.0 + 0.4 * blown)
            life.breath(ch, u, 0.022)
            life.stirs(ch, u, 0.7)
            life.winds(ch, u, 11.0)
            life.sniffs(ch, u, 1, 0.7, 0.55)
            life.wave_down(ch, 5.0 + 2.0 * blown, 7.0, u)
            life.stares(ch, u, 1, 1.1, 0.5)
            ch.add('comb', (-5.0 * blown, 0.0, 0.0))
            ch.add('morph_ahead', (-0.10 * blown,))
            ch.add('locks', (10.0 * blown + 4.0 * sin(2 * tau * (u - 0.3)),))
            ch.add('gill', (3.0 * sin(tau * (2 * u + 0.1)),))
        c.layer(goes)
        for s, land in LAND[stage].items():
            c.mark(**{'claw' + s: round(land * frames) % frames})
            c.plant('claw' + s, round(land * frames) + 1, int((land + duty) * frames) - 1)
        return c
    return make


walk = going('walk', 0, 64, 1.70, 0.64, 0.17, 1.0, 0.060, 4.2, 4.5, 0.026, 1.6, 0.2)
run = going('run', 0, 48, 2.35, 0.47, 0.25, 4.0, 0.075, 5.4, 5.5, 0.044, 2.6, 0.7, 0.03)
walk_1 = going('walk@1', 1, 54, 1.80, 0.60, 0.19, 1.5, 0.075, 5.0, 5.5, 0.026, 1.5, 0.3, 0.02)
run_1 = going('run@1', 1, 44, 2.65, 0.42, 0.29, 5.0, 0.095, 6.8, 7.0, 0.045, 2.8, 1.0, 0.07)

ROUND, TURN_DUTY = 0.62, 0.62  # what a cycle of the turn turns him by (radians); how much of it each claw is down


def turned(name, stage, frames):
    """Round on the spot. The ground turns under him: each claw is carried back along its own circle and set forward again."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=ROUND, base=life.rest(stage))
        half = ROUND * TURN_DUTY / 2
        r = life.rest(stage)

        def rounds(f, ch):
            u = (f / frames) % 1.0
            for s, land in LAND[stage].items():
                ang, up, sw = step(u - land, TURN_DUTY, half, 0.16)
                p = r['claw' + s]
                ch['claw' + s] = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1] + up, -p[0] * sin(ang) + p[2] * cos(ang)])
                a = r['aim' + s]
                b = 0.7 * ang
                ch['aim' + s] = np.array([a[0] * cos(b) + a[2] * sin(b), a[1], -a[0] * sin(b) + a[2] * cos(b)])
                ch.add('jaw' + s, (20.0 * bump(sw, 0.3, 1.0),))
                ch.add('curl' + s, (0.35 * bump(sw, 0.0, 0.7),))
            swung(ch, u, 0.045, 3.4, 4.0, 0.022, 1.3)
            ch.add('look', (1.5 * sin(tau * (2 * u + 0.1)), 6.0 * sin(tau * (u + 0.30)), 2.5 * sin(tau * (u + 0.5))))
            if stage == 0:
                meal(ch, u, 0.8)
            life.breath(ch, u, 0.024)
            life.stirs(ch, u, 0.9)
            life.winds(ch, u, 11.0)
            life.sniffs(ch, u, 1, 2.1, 0.8)
            life.wave_down(ch, 5.0, 8.0, u)
            life.stares(ch, u, 1, 0.3, 0.8)
        c.layer(rounds)
        for s, land in LAND[stage].items():
            c.mark(**{'claw' + s: round(land * frames) % frames})
        return c
    return make


turn, turn_1 = turned('turn', 0, 56), turned('turn@1', 1, 48)


def clips(sk, mod):
    return [make(sk, mod) for make in (walk, run, turn, walk_1, run_1, turn_1)]
