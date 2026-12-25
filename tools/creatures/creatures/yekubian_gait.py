"""
How the Yekubian goes (docs/creature_models/yekubian.md, Phase 18a): "It glided on its rear pairs of legs, with its fore part raised
vertically". The six pairs step in a wave that runs forward from the tail, its two sides half a cycle apart; the hind part winds a little from
side to side as the wave passes and a swelling runs up it with it, and on up the raised half and out along its arms; and nothing above the
bend goes up or down. Walk and run keep one order of steps and one phase, for the game goes from one to the other as it gathers speed
(modelPlayer.ts). Turning on the spot, the legs ripple round while an S runs down the length of it: the game plays the one clip backward for a
turn the other way, so it leans to neither.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import yekubian_life as life
import yekubian_rig as rig_
from keykit import Clip
from yekubian_life import bump, hermite, smooth
from yekubian_rig import FANS, HIND, LEGS, UP

PAIRS = 6
STEP = 0.145  # how much of a cycle each pair sets down after the one behind it
LAND = {s: ((PAIRS - 1 - int(s[1:])) * STEP + (0.5 if s[0] == 'R' else 0.0)) % 1.0 for s in LEGS}  # when each claw comes down
HEARD = ('L5', 'R5', 'L3', 'R3', 'L1', 'R1')  # the footfalls the game hears and prints: every other pair (twelve soles would be one noise)


def step(u, duty, half, lift):
    """A claw through one cycle at phase `u`: on the ground for `duty` of it, carried back `2 * half`, then swung forward: (along, up, how far
    through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = -2 * half / duty * (1 - duty)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * smooth(0.0, 1.0, s) ** 0.85) ** 1.15, s


def strode(ch, u, duty, half, lift, wide=0.022, high=0.10):
    """Every leg at phase `u` of the cycle: the claw picked up, reached out and set down, the knee hitched as it goes."""
    for s, land in LAND.items():
        along, up, sw = step(u - land, duty, half, lift)
        o = rig_.sign(s)
        ch.add('foot' + s, (o * wide * bump(sw, 0.0, 1.0), up, along))
        ch.add('knee' + s, (0.0, high * bump(sw, 0.0, 0.8), 0.35 * bump(sw, 0.0, 0.7)))


def wound(ch, u, side, roll, lag=0.105, at=0.10):
    """The hind part winding: a bend to each side that runs up it from the tail with the wave of the legs."""
    for i, n in enumerate(HIND):
        ch.add(n, (0.0, side * sin(tau * (u - at - lag * (len(HIND) - 1 - i))), roll * sin(tau * (u - at + 0.2 - lag * (len(HIND) - 1 - i)))))


def carried(ch, u, lean, weave, roll, lag=0.055, at=0.80):
    """The raised half leaning into it and weaving a little, each stretch after the one under it, the bend's own swing taken back."""
    ch.add('bow', (lean, 0.0, 0.0))
    for i, n in enumerate(UP):
        a = tau * (u - at - lag * i)
        ch.add(n, (0.0, weave * sin(a), roll * sin(a + 0.9)))


def reaching(ch, u, near, far, bob, close):
    """The wave of the legs run on up through the arms: the pair with the box, then the front pair, each side in its turn."""
    for s, late in (('L', 0.0), ('R', 0.5)):
        a = tau * (u - PAIRS * STEP - 0.10 - late)
        o = rig_.sign(s)
        ch.add('wrist' + s, (o * near * cos(a), bob * sin(a + 0.5), far * sin(a)))
        ch.add('turn' + s, (8.0 * sin(a - 0.6),))
        ch.add('flex' + s, (9.0 * sin(a - 1.0),))
        ch.add('dig' + s, (close * (0.4 + sin(a - 1.3)),))
        ch.add('thumb' + s, (0.8 * close * (0.4 + sin(a - 1.7)),))
    a = tau * (u - PAIRS * STEP)
    ch.add('box', (0.007 * sin(a), 0.006 * sin(2 * a + 0.6), 0.010 * sin(2 * a)))
    ch.add('box_rot', (2.2 * sin(2 * a - 0.5), 3.0 * sin(a - 0.4), 2.2 * sin(a + 0.4)))


def going(name, frames, stride, duty, lift, lean, side, weave, swept, deep):
    """A loop over the ground; `swept` how far the spikes and the fringe are blown back by the going, `deep` the swelling that runs up it."""
    def make(sk, mod):
        c = Clip(name, frames, loop=True, stride=stride, base=life.rest())
        half = stride * duty / 2

        def goes(f, ch):
            u = (f / frames) % 1.0
            strode(ch, u, duty, half, lift)
            wound(ch, u, side, 0.45 * side)
            carried(ch, u, lean, weave, 0.8 * weave)
            ch.add('root', (0.011 * sin(tau * (u - 0.35)), 0.0, 0.010 * sin(tau * (2 * u + 0.1))))
            ch.add('root_rot', (0.0, 0.35 * side * sin(tau * (u - 0.25)), 0.5 * side * sin(tau * (u - 0.05))))
            ch['level'] = np.array([0.80])
            ch.add('look', (1.2 * sin(tau * (2 * u + 0.2)), 1.6 * sin(tau * (u - 0.1)), 1.4 * sin(tau * (u + 0.2))))
            reaching(ch, u, 0.012, 0.030, 0.014, 7.0)
            life.swells(ch, u, deep, lag=0.145)
            life.cilia(ch, u, 10.0, waves=1)
            life.bristle(ch, u, 4.0, waves=2)
            ch.add('flat', (swept,))
            for j in range(rig_.CILS):
                ch.add(f'cil{j}', (-9.0 * swept, 0.0))
            life.ruffle(ch, u, 0.55, lag=0.145)
            ch.add('fan_open', (-0.20 * swept,))
            ch.add('fan_flap', (4.0 * sin(tau * (2 * u - 0.1)),))
            for j, n in enumerate(FANS):
                ch.add(n, (4.0 * sin(tau * (u - 0.13 * j)), -0.8 * side * sin(tau * (u - 0.36))))
            life.mouth(ch, 0.14 * sin(tau * (u - 0.3)))
        c.layer(goes)
        for s, land in LAND.items():
            if s in HEARD:
                c.mark(**{'foot' + s: round(land * frames) % frames})
            c.plant('foot' + s, round(land * frames) + 1, int((land + duty) * frames) - 1)
        return c
    return make


walk = going('walk', 30, 0.80, 0.58, 0.075, 5.0, 4.2, 1.5, 0.22, 0.045)
run = going('run', 20, 0.96, 0.47, 0.095, 12.0, 5.2, 1.9, 0.48, 0.060)

ROUND, TURN_DUTY = 0.62, 0.55  # what a cycle of the turn turns it by (radians); how much of it each claw is down
SHORTER = 0.110  # each pair further back steps by so much less of that: the ground goes by it faster than any leg could follow
ALONG = (0.0, 0.0, 0.10, 0.20, 0.30, 0.40)  # and is so far carried round by the trunk instead


def turn(sk, mod):
    """Round on the spot. The ground turns under it: each claw is carried back along its own circle about the point the game turns it on, and
    set forward again; the S that runs down its length gathers the hind part in and lets it out, whichever way it goes."""
    frames = 30
    c = Clip('turn', frames, loop=True, stride=ROUND, base=life.rest())
    half = ROUND * TURN_DUTY / 2
    r = life.rest()

    def rounds(f, ch):
        u = (f / frames) % 1.0
        for s, land in LAND.items():
            pair = int(s[1:])
            ang, up, sw = step(u - land, TURN_DUTY, half * (1.0 - SHORTER * pair), 0.072)
            p = r['foot' + s]
            ch['foot' + s] = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1] + up, -p[0] * sin(ang) + p[2] * cos(ang)])
            ch['ride' + s] = np.array([ALONG[pair]])
            ch.add('knee' + s, (0.0, 0.10 * bump(sw, 0.0, 0.8), 0.0))
        for i, n in enumerate(HIND):
            v = u - 0.11 * i
            ch.add(n, (0.6 * sin(tau * (2 * v + 0.1)), (6.2 - 0.70 * i) * sin(tau * v), 3.0 * sin(tau * (v + 0.2))))
        for i, n in enumerate(UP):  # (the neck first, and down it)
            v = u + 0.30 - 0.07 * (len(UP) - 1 - i)
            ch.add(n, (0.0, 2.6 * sin(tau * v), 2.2 * sin(tau * (v + 0.2))))
        ch.add('look', (2.0 * sin(tau * (2 * u + 0.1)), 6.0 * sin(tau * (u + 0.42)), 3.0 * sin(tau * (u + 0.6))))
        ch.add('root', (0.012 * sin(tau * u), 0.0, 0.012 * sin(tau * (2 * u + 0.2))))
        ch.add('bow', (3.0, 0.0, 0.0))
        reaching(ch, u, 0.014, 0.024, 0.016, 8.0)
        life.swells(ch, u, 0.045, lag=0.12)
        life.cilia(ch, u, 12.0, waves=1)
        life.bristle(ch, u, 4.5, waves=2)
        life.ruffle(ch, u, 0.6, lag=0.15)
        ch.add('flat', (0.10,))
        life.fan(ch, u, 6.0)
        life.mouth(ch, 0.15 * sin(tau * (u - 0.3)))
    c.layer(rounds)
    for s in HEARD:
        c.mark(**{'foot' + s: round(LAND[s] * frames) % frames})
    return c


def clips(sk, mod):
    return [make(sk, mod) for make in (walk, run, turn)]
