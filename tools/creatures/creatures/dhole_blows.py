"""
The bhole's blows (docs/creature_models/dhole.md, Phase 16b). Its mouth darts, wide, and shuts on what it draws in, and what it has drawn
runs down it (`dhole_maw`); the whole length rears, hangs, falls along the ground on you and drags itself up again (`dhole_length`); it
writhes, bowed out one way across its front and then the other, and the end comes down soft and heavy and nuzzles what is under it
(`dhole_writhe`, `_2`, `_3`: the "unendurable nuzzling"); the end is levelled at you, a swelling is wrung up it from the foot, and the
slime is slung (`dhole_slime`); and it plunges its end into the earth in the middle of its own coil while the tail beats the ground ahead
and a wave of earth runs out from under it (`dhole_tunnel`). Each is wound up through the coil and the foot first, the end last, and dies
out the same way. The spheres are met where the game has them (build/game.json); poses are found by dhole_reach.py.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import dhole_rig as rig
from dhole_clips import MOVES, feel
from dhole_reach import QUICK, flow, held, hump, lump_at, pose, reach, rest, swell
from keykit import Clip

WHOLE = 3.75  # metres of raised length, from the parting to the mouth


def begun(name, first=None):
    m = MOVES[name]
    c = Clip(name, m['frames'], base=rest())
    if 'hit' in m:
        c.mark(hit0=m['hit']['window'][0], hit1=m['hit']['window'][1])
    flow(c, 0, first or rest())
    return c


def tremble(c, start, end, deep, beats=0.16):
    """A pose held is never still: a shiver up the length between two frames, the end the most."""
    def shiver(f, ch):
        on = hump(f, start, 0.5 * (start + end), end)
        if on > 0.0:
            for k in range(1, 6):
                a = tau * beats * (f - 1.4 * k)
                ch.add(f't{k}', [deep * on * k * 0.2 * sin(a), 0.7 * deep * on * k * 0.2 * sin(1.31 * a + 0.8)])
    c.layer(shiver)
    return c


def maw(sk):
    """The end drawn back wide open, the whole length shortening behind it; it darts, and shuts."""
    r = rest()
    c = begun('dhole_maw')
    gather = pose(t=[(-36, -34), (-24, -14), (-12, 16), (6, 62), (14, 100), (4, 112)], base=(0.0, -0.06, -0.1), coil=1.05, gape=0.9, purse=0.0,
                  w={1: (4, 0), 3: (6, 4), 4: (18, 18)}, lobes=(0.3, 0.3, 0.3))
    drawn = pose(gather, by=[(3, -6), (5, -8), (4, -8), (-2, -4), (-6, 2), (-4, 4)], base=(0.0, -0.08, -0.16), coil=1.07, gape=1.15)
    out = reach(pose(r, gape=1.1, purse=0.0), [(WHOLE, (0.0, 1.32, 1.95), 1.0), (1.9, (0.12, 2.1, 0.35), 0.35)], ((0, 100), 0.5), foot=0.5)
    out.update(coil=np.array([0.97]), w3=out['w3'] + [10, 0], w4=out['w4'] + [26, 8])
    far = reach(pose(out, gape=0.5, purse=0.4), [(WHOLE, (0.0, 1.24, 2.2), 1.0)], ((0, 96), 0.4), foot=0.4)
    shut = reach(pose(out, gape=0.0, purse=1.0), [(WHOLE, (0.0, 1.38, 2.0), 1.0)], ((0, 92), 0.4), foot=0.3)
    tug = reach(pose(out, gape=0.0, purse=1.0, coil=1.05), [(WHOLE, (0.24, 1.85, 1.42), 1.0), (1.8, (0.02, 2.35, -0.3), 0.4)], ((18, 104), 0.4), foot=0.4)
    back = pose(r, by=[(4, -8), (8, -10), (9, -8), (4, -2), (-6, 6), (-12, 10)], purse=0.75, coil=1.02, w={4: (8, 12)})
    flow(c, 9, gather, 'smooth', 0.7)
    flow(c, 14, drawn, 'cr', 0.5)
    flow(c, 20, out, 'in', 0.15, 20.5)
    flow(c, 22.5, far, 'out')
    flow(c, 25, shut, 'cr')
    flow(c, 30, tug, 'cr', 0.4)
    flow(c, 37, back, 'cr', 0.7)
    flow(c, 47, r, 'smooth')
    c.layer(lambda f, ch: lump_at(ch, 5.2 - 5.6 * np.clip((f - 25) / 20.0, 0, 1) ** 0.85, 1.0 * hump(f, 24, 29, 47)))
    c.layer(lambda f, ch: ch.add('nuzzle', [7.0 * hump(f, 24, 28, 36) * sin(0.95 * f), 9.0 * hump(f, 24, 29, 38) * sin(0.8 * f + 1.0)]))
    swell(c, 2, lambda f: QUICK + 0.4 * hump(f, 4, 16, 40))
    return c


REARED = [(-16, -16), (-6, -15), (0, -12), (0, -2), (0, 22), (0, 52)]
LAID = [(WHOLE, (0.0, 0.36, 3.0), 0.8), (2.8, (0.0, 0.45, 2.1), 0.8), (1.6, (0.1, 1.05, 1.05), 0.6)]


def length(sk):
    """It rears the whole of itself, hangs, and falls along the ground; lies; and drags itself up, the end last."""
    r = rest()
    c = begun('dhole_length')
    dip = pose(r, by=[(0, 6), (0, 10), (0, 12), (0, 10), (0, 10), (0, 16)], base=(0.0, -0.1, 0.05), coil=1.03, purse=0.6, w={3: (3, 2), 4: (8, 6)})
    rears = pose(t=REARED, base=(0.0, 0.12, 0.0), coil=1.02, purse=0.0, gape=0.5, w={1: (3, 0), 3: (10, 8), 4: (26, 26)})
    hangs = pose(rears, by=[(0, -6), (0, -9), (0, -12), (0, -14), (0, -14), (0, -10)], base=(0.0, 0.16, -0.08), gape=0.8, w={1: (4, 0), 3: (14, 12), 4: (34, 34)})
    falls = reach(pose(r, gape=0.6, purse=0.0),
                  [(1.4, (0.2, 1.95, 0.35), 0.6), (2.6, (0.0, 1.5, 1.45), 0.9), (WHOLE, (0.0, 1.5, 2.6), 0.6)],
                  ((0, 72), 0.4), foot=0.6, slides=0.6)
    tips = held(pose(hangs, by=[(4, 26), (3, 20), (0, 10), (0, 0), (0, -8), (0, -4)], base=0.35 * falls['base'] + [0.0, 0.1, 0.0]), slides=0.6)
    half = reach(pose(r, gape=0.8, purse=0.0),
                 [(1.4, (0.25, 2.25, -0.1), 0.6), (2.6, (0.05, 2.75, 0.85), 0.9), (WHOLE, (0.0, 2.95, 1.85), 0.6)],
                 ((0, 66), 0.4), foot=0.4, slides=0.6)
    laid = reach(pose(falls, slump=0.8, gape=0.2, purse=0.2), LAID, ((0, 90), 0.5), foot=0.7, slides=0.6)
    for p, w in ((falls, {1: (0, 0), 3: (4, 4), 4: (10, 16)}), (laid, {1: (-3, 0), 3: (-6, 0), 4: (-12, 0)})):
        for k, by in w.items():
            p[f'w{k}'] = p[f'w{k}'] + by
    slack = reach(pose(laid, slump=1.0, purse=0.5, gape=0.0),
                  [(WHOLE, (0.22, 0.34, 2.95), 0.8), (2.8, (0.08, 0.4, 2.1), 0.7), (1.6, (0.2, 0.95, 1.05), 0.5)],
                  ((26, 86), 0.5), foot=0.5, slides=0.6)
    hauls = reach(pose(r, slump=0.35, purse=0.5),
                  [(WHOLE, (-0.1, 0.45, 2.15), 0.8), (2.5, (0.0, 1.7, 1.3), 0.7), (1.2, (0.25, 1.95, -0.15), 0.5)],
                  ((-10, 132), 0.5), foot=0.4, slides=0.6)
    lifts = pose(r, by=[(0, -6), (0, -6), (0, 2), (0, 16), (0, 30), (0, 40)], purse=0.35, coil=1.03, w={4: (8, 10)})
    flow(c, 8, dip, 'smooth', 0.5)
    flow(c, 21, rears, 'smooth', 0.9)
    flow(c, 28, hangs, 'cr', 0.7)
    flow(c, 34, tips, 'smooth')
    flow(c, 39.5, half, 'cr')
    flow(c, 42, falls, 'cr')
    flow(c, 45, laid, 'cr', 0.2)
    flow(c, 52, slack, 'cr', 0.4)
    flow(c, 60, pose(slack, by=[(0, -3), (0, -2), (0, 0), (3, 0), (5, 0), (8, 0)]), 'cr', 0.4)
    flow(c, 69, hauls, 'cr', 0.5)
    flow(c, 76, lifts, 'cr', 0.5)
    flow(c, 84, r, 'smooth')
    tremble(c, 20, 37, 3.4, 0.2)

    def lands(f, ch):  # the blow runs back down it into the coil, and a slow heave goes along it where it lies
        jolt = hump(f, 43, 46, 56)
        ch.add('base', [0.0, -0.07 * jolt + 0.05 * hump(f, 47, 50, 58), 0.0])
        ch.add('coil', [-0.05 * jolt])
        ch.add('w4', [0.0, 20.0 * hump(f, 45, 49, 57)])
        lump_at(ch, 5.0 - 0.36 * (f - 45), 0.7 * hump(f, 44, 49, 60))
        lump_at(ch, 0.27 * (f - 54), 0.8 * hump(f, 54, 64, 78))
    c.layer(lands)
    swell(c, 3, lambda f: QUICK + 0.45 * hump(f, 6, 30, 46) + 0.2 * hump(f, 48, 60, 80))
    return c


# A writhe's bow at each moment of its sweep, for one from its right round to the front and one from its left: how far up the length the
# place is that leads, where that place is, and where the end is, which always trails, so that it comes across you side on and "convex".
# (The foot of the length stands behind it to its left, so the two are not each other's mirror.)
BOWS = {
    'right': {'wound': (2.0, (-0.72, 1.6, -1.0), (-1.75, 2.35, -1.85)), 'first': (2.2, (-1.25, 1.0, -0.2), (-2.35, 1.0, -0.95)),
              'mid': (2.4, (-0.8, 0.96, 0.85), (-1.95, 0.92, 1.15)), 'last': (2.4, (0.22, 0.98, 1.2), (-0.6, 0.92, 2.15)),
              'over': (2.1, (1.15, 1.06, 0.55), (1.2, 1.1, 1.95)), 'past': (1.9, (1.5, 1.2, -0.2), (2.6, 1.45, 0.75))},
    'left': {'wound': (1.8, (1.25, 1.62, -0.85), (2.3, 2.35, -1.75)), 'first': (1.75, (1.38, 1.02, -0.1), (2.75, 1.0, -0.85)),
             'mid': (2.1, (0.98, 0.98, 0.72), (2.25, 0.92, 1.35)), 'last': (2.4, (-0.32, 0.98, 1.1), (0.62, 0.92, 2.05)),
             'over': (2.3, (-1.15, 1.08, 0.4), (-1.35, 1.2, 1.75))},
}


def sweeps(side):
    r = pose(rest(), gape=0.35, purse=0.1)
    return {name: reach(r, [(metres, place, 1.0), (WHOLE, end, 0.7)], foot=0.22, near=0.06) for name, (metres, place, end) in BOWS[side].items()}


def coiling(sign, turn, lift):
    """The coil's outer turn and the tail against the length's sweep."""
    return {'w2': np.array([sign * turn * 0.4, 0.0]), 'w3': np.array([sign * turn * 0.8, 0.4 * lift]), 'w4': np.array([sign * turn * 1.6, lift])}


RIGHT, LEFT = {}, {}


def swept():
    if not RIGHT:
        RIGHT.update(sweeps('right'))
        LEFT.update(sweeps('left'))
        against = {'wound': (-9, 16), 'first': (-4, 10), 'mid': (5, 4), 'last': (9, 6), 'over': (7, 12), 'past': (2, 16)}
        for side, sign in ((RIGHT, 1), (LEFT, -1)):
            for name, p in side.items():
                for k, by in coiling(sign, *against[name]).items():
                    p[k] = p[k] + by
    return RIGHT, LEFT


def writhe(sk):
    right, left = swept()
    c = begun('dhole_writhe')
    dip = pose(rest(), by=[(-4, 4), (-8, 2), (-12, 2), (-14, 4), (-10, 8), (6, 14)], base=(0.0, -0.08, 0.0), coil=1.04, purse=0.5)
    flow(c, 7, dip, 'smooth', 0.5)
    flow(c, 17, right['wound'], 'smooth', 0.5)
    flow(c, 24, right['first'], 'in')
    flow(c, 28, right['mid'], 'cr')
    flow(c, 32, right['last'], 'cr')
    flow(c, 36, right['over'], 'cr')
    flow(c, 40, right['past'], 'cr')
    swell(c, 2, lambda f: QUICK + 0.45 * hump(f, 4, 26, 40))
    return c


def writhe2(sk):
    right, left = swept()
    c = begun('dhole_writhe_2', right['past'])
    flow(c, 10, left['wound'], 'cr', 0.3)
    flow(c, 18, left['first'], 'in')
    flow(c, 22, left['mid'], 'cr')
    flow(c, 26, left['last'], 'cr')
    flow(c, 30, left['over'], 'cr')
    flow(c, 36, nuzzle_start(), 'cr')
    swell(c, 2, lambda f: QUICK + 0.45 * hump(f, 0, 20, 36))
    return c


def nuzzle_start():
    """Swept past to its right, the end lifting out of it: where the third writhe takes it up."""
    p = pose(rest(), t=[(-34, 4), (-44, 26), (-42, 44), (-34, 48), (-24, 44), (-20, 60)], base=(-0.05, 0.02, 0.05), gape=0.35, purse=0.1)
    p = held(p)
    for k, by in coiling(-1, -4, 12).items():
        p[k] = p[k] + by
    return p


def writhe3(sk):
    """The end lifted wide-lipped over you, let down, and pressed there: it nuzzles, side to side, and is drawn off."""
    r = rest()
    c = begun('dhole_writhe_3', nuzzle_start())
    lifts = pose(r, t=[(-30, -14), (-16, 2), (-6, 10), (0, 20), (0, 56), (0, 98)], base=(0.0, 0.06, -0.02), gape=0.9, purse=0.0, lobes=(0.4, 0.2, 0.2),
                 w={3: (8, 6), 4: (18, 20)})
    over = pose(r, t=[(-28, -12), (-14, 2), (-5, 14), (0, 30), (0, 76), (0, 122)], base=(0.0, 0.1, 0.02), gape=1.1, purse=0.0, lobes=(0.6, 0.4, 0.4),
                w={3: (10, 8), 4: (24, 28)})
    comes = reach(pose(over, gape=1.0), [(WHOLE, (0.0, 1.35, 1.95), 1.0), (2.2, (0.05, 2.35, 0.55), 0.5)], ((0, 142), 0.5), foot=0.4)
    down = reach(pose(over, gape=0.7, slump=0.3, purse=0.0),
                 [(WHOLE, (0.0, 0.42, 2.15), 1.0), (2.9, (0.0, 0.95, 1.55), 0.6), (1.6, (0.1, 1.85, 0.4), 0.4)],
                 ((0, 122), 0.5), foot=0.5)
    press = reach(pose(over, gape=0.2, slump=0.6, purse=0.5),
                  [(WHOLE, (0.0, 0.34, 2.3), 1.0), (2.9, (0.0, 0.62, 1.55), 0.7), (1.6, (0.1, 1.55, 0.45), 0.4)],
                  ((0, 98), 0.5), foot=0.5)

    def rubs(x, turn, purse, gape):
        p = reach(pose(over, gape=gape, slump=0.6, purse=purse),
                  [(WHOLE, (x, 0.36, 2.2), 1.0), (2.9, (0.35 * x, 0.66, 1.5), 0.7), (1.6, (0.1, 1.6, 0.4), 0.4)],
                  ((turn, 96), 0.5), foot=0.5)
        return p

    off = reach(pose(r, purse=0.6), [(WHOLE, (-0.1, 1.2, 1.75), 1.0), (2.2, (0.05, 2.35, 0.35), 0.5)], ((0, 135), 0.5), foot=0.3)
    up = pose(r, by=[(0, -5), (0, -6), (0, -4), (0, 4), (0, 14), (0, 18)], purse=0.35, coil=1.02)
    flow(c, 13, lifts, 'cr', 0.7)
    flow(c, 25, over, 'cr', 0.7, 29)
    flow(c, 34, comes, 'in')
    flow(c, 37.5, down, 'cr')
    flow(c, 41, press, 'out', 0.1)
    flow(c, 46, rubs(0.42, 34, 0.0, 0.6), 'smooth', 0.3)
    flow(c, 52, rubs(-0.4, -34, 0.7, 0.0), 'smooth', 0.3)
    flow(c, 57, rubs(0.14, 16, 0.1, 0.4), 'smooth', 0.3)
    flow(c, 65, off, 'cr', 0.5)
    flow(c, 72, up, 'cr', 0.7)
    flow(c, 80, r, 'smooth')
    tremble(c, 16, 34, 3.0, 0.17)

    def on_you(f, ch):  # its weight comes on after it, and it feels about with the whole of its lip
        ch.add('base', [0.0, -0.06 * hump(f, 36, 41, 50), 0.0])
        ch.add('w4', [10.0 * sin(0.33 * f) * hump(f, 38, 48, 66), 10.0 * hump(f, 38, 43, 52)])
        feel(ch, f / 80.0, 7, 0.6 * hump(f, 38, 46, 62))
        lump_at(ch, 0.19 * (f - 40), 0.55 * hump(f, 40, 50, 66))
    c.layer(on_you)
    swell(c, 3, lambda f: QUICK + 0.4 * hump(f, 2, 26, 40) + 0.3 * hump(f, 40, 50, 66))
    return c


def slime(sk):
    """The end is levelled at you and shut; a swelling is wrung up from the foot, once and again; it is slung."""
    r = rest()
    c = begun('dhole_slime')
    level = pose(r, t=[(-26, -18), (-2, 8), (8, 30), (4, 52), (-6, 76), (-3, 96)], base=(0.0, -0.05, -0.04), purse=0.8, coil=1.03, w={3: (3, 2), 4: (8, 10)})
    back = pose(r, t=[(-26, -36), (-6, -18), (6, 16), (6, 62), (-4, 96), (-2, 100)], base=(0.0, -0.08, -0.14), purse=1.1, coil=1.05,
                w={1: (4, 0), 3: (6, 4), 4: (18, 16)})
    slings = reach(pose(r, gape=0.9, purse=0.0), [(WHOLE, (0.0, 2.35, 1.75), 1.0), (1.9, (0.08, 2.65, 0.0), 0.4)], ((0, 84), 0.7), foot=0.4)
    after = reach(pose(r, gape=0.5, purse=0.0), [(WHOLE, (0.0, 1.75, 1.95), 1.0), (1.9, (0.08, 2.45, 0.2), 0.4)], ((0, 112), 0.5), foot=0.4)
    for p, w in ((slings, {3: (6, 4), 4: (16, 16)}), (after, {3: (8, 2), 4: (18, 4)})):
        for k, by in w.items():
            p[f'w{k}'] = p[f'w{k}'] + by
    hung = pose(r, by=[(-4, 2), (-8, 4), (-12, 8), (-12, 14), (-10, 28), (-14, 46)], purse=0.1, gape=0.35)
    gulp = pose(r, by=[(3, -4), (6, -6), (9, -4), (10, 2), (8, 8), (10, 10)], purse=0.7)
    flow(c, 14, level, 'smooth', 0.7)
    flow(c, 26, pose(level, by=[(-10, -6), (-22, -8), (-24, -6), (-10, 0), (8, 4), (8, 2)], purse=1.0), 'cr', 0.7)
    flow(c, 37, back, 'cr', 0.5, 39)
    flow(c, 44, slings, 'in')
    flow(c, 48, after, 'out', 0.3)
    flow(c, 58, hung, 'cr', 0.6)
    flow(c, 69, gulp, 'cr', 0.6)
    flow(c, 83, r, 'smooth')
    tremble(c, 24, 42, 2.4, 0.21)

    def wrung(f, ch):
        lump_at(ch, -0.6 + 0.15 * (f - 6), 0.75 * hump(f, 6, 20, 40))  # the first of it
        lump_at(ch, -0.8 + 6.4 * np.clip((f - 20) / 23.5, 0, 1) ** 1.5, (0.8 + 0.5 * hump(f, 28, 42, 50)) * hump(f, 18, 34, 47))  # and the whole
        ch.add('nuzzle', [6.0 * hump(f, 46, 54, 72) * sin(0.7 * f), 10.0 * hump(f, 46, 52, 70) * sin(0.62 * f)])
        ch.add('coil', [0.04 * hump(f, 20, 30, 42) * sin(0.7 * f)])
        feel(ch, f / 83.0, 5, 0.4 * hump(f, 48, 58, 80))
    c.layer(wrung)
    c.mark(loose=MOVES['dhole_slime']['volley']['frame'])
    swell(c, 3, lambda f: QUICK + 0.4 * hump(f, 8, 34, 50))
    return c


def middle(p):
    """The place on the ground within the coil's ring in a pose that is farthest from every part of it."""
    ring = rig.shape(p)[1][:12, [0, 2]]
    x, z = np.meshgrid(np.linspace(-0.7, 0.7, 57), np.linspace(-0.7, 0.7, 57))
    at = np.stack([x.ravel(), z.ravel()], 1)
    clear = np.linalg.norm(at[:, None] - ring[None], axis=2).min(1)
    return tuple(float(v) for v in at[clear.argmax()].round(3))


def tunnel(sk):
    """The end arched over and driven into the earth in the middle of its own coil; the tail thrown up, and beaten down ahead."""
    r = rest()
    c = begun('dhole_tunnel')
    draws = pose(r, t=[(-30, -14), (-16, 0), (-6, 6), (0, 18), (0, 62), (0, 120)], base=(0.0, 0.08, 0.0), gape=0.6, purse=0.0, w={3: (6, 4), 4: (16, 14)})
    opened = pose(draws, base=(0.0, 0.0, 0.0), coil=0.93, w={3: (0, 2), 4: (6, 8)})  # (the coil let out wide enough to go down through)
    x, z = middle(opened)
    ins = reach(pose(opened, gape=0.2, purse=0.7, plunge=2.4),
                [(1.3, (0.3, 2.0, -0.62), 0.5), (2.5, (x, 1.2, z - 0.03), 0.8), (WHOLE, (x, -0.05, z), 1.0)],
                ((0, 178), 0.6), near=0.08)
    tails = {'high': {2: (22, 12), 3: (66, 62), 4: (128, 84)}, 'over': {2: (30, 14), 3: (92, 66), 4: (196, 52)}, 'beat': {2: (34, 0), 3: (92, 4), 4: (214, -14)},
             'stirL': {2: (36, 0), 3: (104, 1), 4: (238, 0)}, 'stirR': {2: (30, 0), 3: (84, 1), 4: (186, 0)},
             'homeward': {2: (18, 0), 3: (58, 2), 4: (128, 4)}, 'home': {2: (7, 0), 3: (22, 2), 4: (50, 6)}}
    over = [(1.4, (0.34, 2.15, -0.62), 0.5), (2.6, (x, 2.2, z), 0.8), (WHOLE, (x, 1.2, z), 1.0)]
    poised = reach(pose(opened, gape=0.7, purse=0.0), over, ((0, 178), 0.6), near=0.08)
    clears = reach(pose(opened, gape=0.0, purse=0.7, w=tails['home']), over, ((0, 174), 0.5), near=0.08)
    drives = reach(pose(ins, purse=0.4), [(1.2, (0.28, 1.55, -0.5), 0.6), (2.3, (x, 0.6, z), 0.8), (WHOLE, (x, -0.8, z + 0.04), 0.6)], ((0, 176), 0.6), near=0.08)

    def with_tail(p, name, **more):
        return pose(p, w=tails[name], **more)

    outs = reach(pose(opened, purse=0.6, plunge=2.4),
                 [(1.3, (0.3, 2.05, -0.6), 0.5), (2.5, (x, 1.75, z), 0.8), (WHOLE, (x, 0.45, z), 1.0)],
                 ((0, 176), 0.5), near=0.08)
    shakes = pose(r, by=[(0, -4), (3, -6), (6, -4), (10, 8), (14, 24), (16, 34)], purse=0.5, w=tails['home'])
    flow(c, 9, draws, 'smooth', 0.5)
    flow(c, 17, poised, 'cr', 0.2)
    flow(c, 22, ins, 'cr')
    flow(c, 30, with_tail(drives, 'high'), 'cr', 0.2)
    flow(c, 41, with_tail(pose(drives, base=drives['base'] + [0.0, 0.1, 0.0]), 'over'), 'cr')
    flow(c, 48, with_tail(drives, 'beat'), 'in')
    flow(c, 54, with_tail(pose(drives, base=drives['base'] + [0.02, 0.06, -0.02]), 'stirL'), 'smooth')
    flow(c, 60, with_tail(drives, 'stirR'), 'smooth')
    flow(c, 67, with_tail(outs, 'homeward'), 'cr')
    flow(c, 73, clears, 'cr')
    flow(c, 81, shakes, 'cr', 0.6)
    flow(c, 93, r, 'smooth')

    def drives_down(f, ch):  # swelling after swelling is forced down it into the ground
        for start in (20, 28, 36, 45):
            lump_at(ch, -0.5 + 0.42 * (f - start), 0.85 * hump(f, start, start + 6, start + 16))
        ch.add('base', [0.0, 0.05 * sin(0.55 * f) * hump(f, 20, 36, 60), 0.0])
        ch.add('nuzzle', [14.0 * hump(f, 66, 74, 90) * sin(0.6 * f), 0.0])
        feel(ch, f / 93.0, 5, 0.4 * hump(f, 72, 82, 93))
    c.layer(drives_down)
    swell(c, 4, lambda f: QUICK + 0.45 * hump(f, 8, 36, 66))
    return c


def made(sk):
    return [maw(sk), length(sk), writhe(sk), writhe2(sk), writhe3(sk), slime(sk), tunnel(sk)]
