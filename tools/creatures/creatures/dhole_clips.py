"""
The bhole's carried clips (docs/creature_models/dhole.md, Phase 16b). It never holds still: at rest in its coil the raised length sways
and questions the air, its end dips and nuzzles at nothing, its lip feels about, and the swelling and the pinching run along the whole of
it, "alternately convex and concave with wriggling"; the tail's end stirs. Going, the coil unwinds behind and sinks half into the
earth it ploughs, the line behind going where the line before it went, the length leaning out ahead low and weaving. Turning, the length
bends round and the coil slides after it. No feet: no footfalls (its tale gives it a rustling among bones, which is the game's sound).
Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

import dhole_rig as rig
from dhole_reach import PURSED, QUICK, flow, hump, lump_at, pose, rest, swell
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['dhole']
MOVES = GAME['moves']


def feel(ch, u, beats, deep):
    """The lip's three lobes feeling about one after another."""
    for i in range(3):
        ch.add(f'morph_lobe{i}', [deep * max(0.0, sin(tau * (beats * u - i / 3.0)))])


def idle(sk):
    n = 330
    c = Clip('idle', n, loop=True, base=rest())
    # what its end does: dips to its left and nuzzles, comes up and looks out to its right, draws back, leans in low
    for f, nose, gape, purse in ((0, (0, 0), 0.05, PURSED), (46, (16, 26), 0.0, 0.5), (62, (20, 38), 0.35, 0.1), (78, (15, 27), 0.0, 0.55), (92, (18, 36), 0.3, 0.15),
                                 (120, (4, 4), 0.1, 0.25), (168, (-26, -18), 0.45, 0.0), (205, (-20, -10), 0.15, 0.2),
                                 (240, (-4, 18), 0.0, 0.5), (262, (2, 30), 0.4, 0.1),
                                 (296, (4, 8), 0.05, 0.3)):
        c.key(f, nuzzle=nose, morph_gape=[gape], morph_purse=[purse])

    def sways(f, ch):
        u = f / n
        for k in range(rig.PLACES):  # (each place comes after the one under it)
            v = u - 0.02 * k
            grow = ((0.4 + k) / 5.4) ** 1.2
            side = 15.0 * wander(v, 2, 0.4) + 7.0 * wander(v, 3, 2.0)
            ahead = 10.0 * wander(v, 2, 2.6) + 6.0 * wander(v, 4, 0.9)
            ch.add(f't{k}', [grow * side, grow * ahead - 1.5 * k * hump(f, 130, 170, 236) + 1.8 * k * hump(f, 34, 70, 116)])
        breath = sin(tau * (3 * u + 0.1))
        ch.add('base', [0.025 * wander(u, 2, 1.0), 0.02 * breath, 0.03 * wander(u, 3, 0.2)])
        ch.add('coil', [0.012 * breath])
        ch.add('w1', [1.6 * wander(u, 2, 0.6), 0.0])
        ch.add('w3', [7.0 * wander(u - 0.05, 2, 1.9), 3.0 + 3.0 * wander(u, 3, 0.3)])
        ch.add('w4', [22.0 * wander(u - 0.09, 2, 1.9) + 9.0 * wander(u, 5, 0.7), 8.0 + 9.0 * wander(u - 0.04, 3, 0.3)])
        feel(ch, u, 5, 0.3 + 0.35 * (hump(f, 40, 70, 112) + hump(f, 236, 262, 300)))
    c.layer(sways)
    swell(c, 4, lambda f: QUICK + 0.25 * wander(f / n, 3, 0.5))
    return c


def going(name, frames, stride, lean, low, side, trail, deep, weave, press):
    """A loop over the ground: the line behind lies along one path the line before it has made, so nothing of it slides but along itself;
    the earth hides its underside. `lean` the ways the length points, `low` where its foot is carried from its rest, `side` and `trail` how
    wide the path winds (degrees), `weave` how wide the length weaves over it, `press` how far it heaves with each winding."""
    c = Clip(name, frames, loop=True, stride=stride, base=pose(t=lean, coil=0.0, trail=-180.0, belly=0.0, sink=0.2, purse=0.1, gape=0.15))
    long = stride / float(np.mean(np.cos(np.radians(trail) * np.sin(np.linspace(0, tau, 200)))))

    def winds(f, ch):
        u = f / frames
        turned = np.radians(trail) * np.sin(np.linspace(0.0, tau, 241))  # the path's own way, over one winding
        went = np.concatenate([[0.0], np.cumsum(np.sin(0.5 * (turned[1:] + turned[:-1])))]) * long / 240
        went -= went.mean()
        lift = sin(tau * (2 * u + 0.15))
        ch['snake'], ch['snake_at'], ch['snake_long'] = np.array([trail]), np.array([u]), np.array([long])
        ch['base'] = np.array([low[0] + np.interp(u % 1.0, np.linspace(0, 1, 241), went), low[1] + press * lift, low[2] + 0.06 * sin(tau * (2 * u - 0.1))])
        for k in range(rig.PLACES):  # (the end goes first: one winding runs from the mouth down the length and on through what trails)
            v = u + 0.115 * k
            ch.add(f't{k}', [side * (0.75 + 0.07 * k) * sin(tau * v) + 1.0 * k * sin(tau * (2 * v + 0.3)), weave * (0.4 + 0.12 * k) * sin(tau * (2 * v + 0.2))])
        ch.add('w3', [0.0, 1.0])
        feel(ch, u, 2, 0.35)
        ch.add('morph_gape', [0.2 * max(0.0, sin(tau * (2 * u - 0.2)))])
    c.layer(winds)
    swell(c, 2, deep)
    return c


def walk(sk):
    return going('walk', 72, 2.2, [(-8, 34), (-4, 30), (0, 36), (0, 52), (0, 78), (0, 106)], (-0.42, -0.06, 0.4), 21.0, 30.0, 0.8, 6.0, 0.05)


def run(sk):
    return going('run', 48, 2.72, [(-8, 48), (-4, 44), (0, 48), (0, 62), (0, 84), (0, 104)], (-0.42, -0.14, 0.2), 24.0, 34.0, 1.0, 8.0, 0.08)


def turn(sk):
    """On the spot: the length bends round first, and the coil slides after it, tightening and letting go."""
    n = 72
    c = Clip('turn', n, loop=True, stride=1.0, base=rest())

    def round_(f, ch):
        u = f / n
        for k in range(rig.PLACES):
            v = u - 0.045 * k
            grow = 0.4 + 0.14 * k
            ch.add(f't{k}', [20.0 * grow * sin(tau * v), 7.0 * grow * sin(tau * (2 * v + 0.1))])
        for k in range(rig.TURNS):  # (after the length, and from the foot out to the tail)
            v = u - 0.16 - 0.09 * k
            ch.add(f'w{k}', [(5.0 + 4.5 * k) * sin(tau * v), 0.0 if k < 3 else 5.0 + 5.0 * sin(tau * (v + 0.2))])
        ch.add('base', [0.07 * sin(tau * (u - 0.06)), 0.03 * sin(tau * (2 * u + 0.2)), 0.06 * sin(tau * (2 * u - 0.05))])
        ch.add('coil', [0.03 * sin(tau * (2 * u - 0.1))])
        ch.add('nuzzle', [9.0 * sin(tau * (u - 0.3)), 8.0 + 8.0 * sin(tau * (2 * u - 0.3))])
        feel(ch, u, 2, 0.35)
    c.layer(round_)
    swell(c, 2, 0.85)
    return c


def flinch(name, frames, peak, by, base, nose, w, lump):
    """A wound: the length thrown from it, the foot first and the end last, back past where it was, and still again; a swell runs off."""
    c = Clip(name, frames, base=rest())
    r = rest()
    hit = pose(by=by, base=base, nuzzle=nose, w=w, coil=1.04, purse=0.75)
    back = pose(by=[(-0.35 * s, -0.35 * a) for s, a in by], base=[-0.3 * v for v in base], nuzzle=[-0.4 * v for v in nose],
                w={k: (-0.4 * a, 0.5 * e) for k, (a, e) in w.items()},
                purse=0.1, gape=0.2)
    flow(c, 0, r)
    flow(c, peak, hit, 'out', 0.7)
    flow(c, peak + 9, back, 'smooth', 0.7)
    flow(c, frames, r, 'smooth')

    def shudders(f, ch):  # what the wound set going runs on up it and dies out at the end
        lump_at(ch, lump + (f / frames) * 3.5, 0.8 * hump(f, 0, peak, frames))
        on = hump(f, 1, peak + 5, frames)
        ch['sway'], ch['sway_at'] = np.array([13.0 * on, 11.0 * on]), np.array([f / 13.0 + 0.2])
        ch.add('w3', [0.0, 3.0 * on])
        ch.add('w4', [9.0 * on * sin(tau * f / 11.0), 5.0 * on])
    c.layer(shudders)
    swell(c, 1, lambda f: QUICK + 0.45 * hump(f, 0, peak + 2, frames))
    return c


def hurts(sk):
    n = 26
    return [
        flinch('hurt_front', n, 5, [(0, -12), (2, -20), (3, -24), (4, -20), (0, -8), (-4, 12)], (0.0, -0.05, -0.12), (0, 24), {2: (3, 0), 4: (-12, 14)}, 1.5),
        flinch('hurt_back', n, 5, [(0, 10), (-2, 16), (-3, 20), (-4, 20), (0, 14), (4, -10)], (0.0, -0.05, 0.1), (0, -26), {2: (-3, 0), 4: (12, 14)}, 1.0),
        flinch('hurt_left', n, 5, [(-10, 0), (-18, 2), (-24, 4), (-22, 4), (-10, 2), (12, 4)], (-0.12, -0.04, 0.0), (26, 10), {2: (4, 0), 4: (18, 10)}, 1.5),
        flinch('hurt_right', n, 5, [(10, 0), (18, 2), (24, 4), (22, 4), (10, 2), (-12, 4)], (0.12, -0.04, 0.0), (-26, 10), {2: (-4, 0), 4: (-18, 10)}, 1.5),
    ]


def made(sk):
    return [idle(sk), walk(sk), run(sk), turn(sk), *hurts(sk)]
